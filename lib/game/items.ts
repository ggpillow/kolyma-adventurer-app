import { prisma } from "../prisma"
import { GameError } from "./errors"
import { requireActions } from "./turn"

// ─── Загрузка карты ─────────────────────────────────────────────────

async function loadCard(cardId: string) {
  return prisma.inventoryCard.findUnique({
    where: { id: cardId },
    include: { item: true, treasure: true, session: true, participant: true },
  })
}

async function loadCardForGive(cardId: string) {
  return prisma.inventoryCard.findUnique({
    where: { id: cardId },
    include: { session: true },
  })
}

// ─── Типы-срезы ─────────────────────────────────────────────────────

type CardWithRelations = NonNullable<Awaited<ReturnType<typeof loadCard>>>
type CharacterStateRow = NonNullable<
  Awaited<ReturnType<typeof prisma.characterState.findFirst>>
>
type TxClient = Parameters<Parameters<typeof prisma.$transaction>[0]>[0]

// ─── Проверки ───────────────────────────────────────────────────────

/** Карта существует и ещё не израсходована. Возвращает суженный тип. */
function requireUsableCard<T extends { consumed: boolean }>(
  card: T | null,
): T & object {
  if (!card || card.consumed) {
    throw new GameError("CARD_NOT_FOUND", "Карта не найдена", 404)
  }
  return card
}

/** Карта принадлежит указанной партии (по коду из запроса). */
function assertSameSession(
  card: { session: { code: string } },
  sessionCode: string,
) {
  if (card.session.code !== sessionCode.toUpperCase()) {
    throw new GameError("CARD_NOT_FOUND", "Карта из другой партии", 404)
  }
}

/** Карта принадлежит указанному участнику. */
function assertOwnedBy(card: { participantId: string }, participantId: string) {
  if (card.participantId !== participantId) {
    throw new GameError("NOT_A_PARTICIPANT", "Это не ваша карта", 403)
  }
}

/** Применять можно только предметы и сокровища. */
function assertApplicable(card: { kind: string }) {
  if (card.kind !== "ITEM" && card.kind !== "TREASURE") {
    throw new GameError("CARD_NOT_FOUND", "Эту карту нельзя применить", 409)
  }
}

// ─── Свойства карты (полный include) ────────────────────────────────

function isFreeToUse(card: CardWithRelations): boolean {
  const free = card.item?.freeToUse ?? card.treasure?.singleUse
  if (free === undefined) return false
  return free
}

function cardDisplayName(card: CardWithRelations): string {
  const named = card.item?.name ?? card.treasure?.name
  if (!named) return "карта"
  return named
}

function nextDurability(card: CardWithRelations): number | null {
  if (card.durabilityLeft === null) return null
  return card.durabilityLeft - 1
}

function isSpent(card: CardWithRelations, next: number | null): boolean {
  if (card.kind === "TREASURE") {
    return card.treasure?.singleUse ?? true
  }
  if (next === null) return false
  return next <= 0
}

function shouldAttachBackpack(
  card: CardWithRelations,
  state: CharacterStateRow,
): boolean {
  if (!card.item?.isBackpack) return false
  return !state.hasBackpack
}

// ─── Загрузка персонажа ─────────────────────────────────────────────

async function loadCharacterState(
  card: CardWithRelations,
  characterStateId: string | undefined,
) {
  const state = characterStateId
    ? await prisma.characterState.findUnique({
        where: { id: characterStateId },
        include: { character: true },
      })
    : await prisma.characterState.findFirst({
        where: { sessionId: card.sessionId, participantId: card.participantId },
        include: { character: true },
      })

  if (!state) {
    throw new GameError("CHARACTER_NOT_FOUND", "Персонаж не найден", 404)
  }
  return state
}

// ─── Транзакция применения ──────────────────────────────────────────

async function applyItemUse(
  tx: TxClient,
  card: CardWithRelations,
  state: CharacterStateRow,
  freeToUse: boolean,
) {
  const next = nextDurability(card)
  const spent = isSpent(card, next)

  await tx.inventoryCard.update({
    where: { id: card.id },
    data: { durabilityLeft: next, consumed: spent },
  })

  if (!freeToUse) {
    await tx.characterState.update({
      where: { id: state.id },
      data: { actionsLeft: { decrement: 1 } },
    })
  }

  if (shouldAttachBackpack(card, state)) {
    await tx.characterState.update({
      where: { id: state.id },
      data: { hasBackpack: true },
    })
  }

  await tx.timelineEntry.create({
    data: {
      sessionId: card.sessionId,
      round: 0,
      phase: "HEROES",
      note: `${card.participant.name} применил: ${cardDisplayName(card)}`,
    },
  })

  return tx.inventoryCard.findUnique({ where: { id: card.id } })
}

// ─── useItem ────────────────────────────────────────────────────────

/**
 * Использовать предмет.
 * Правило: прочность уменьшается на 1, при нуле карта уходит в сброс.
 * Применение рюкзака, накидки и оберега действий не тратит.
 */
export async function useItem(input: {
  sessionCode: string
  participantId: string
  cardId: string
  characterStateId?: string
}) {
  const candidate = requireUsableCard(await loadCard(input.cardId))
  assertSameSession(candidate, input.sessionCode)
  assertOwnedBy(candidate, input.participantId)
  assertApplicable(candidate)

  const state = await loadCharacterState(candidate, input.characterStateId)
  const freeToUse = isFreeToUse(candidate)

  if (!freeToUse) {
    await requireActions(state.id, 1)
  }

  return prisma.$transaction((tx) => applyItemUse(tx, candidate, state, freeToUse))
}

// ─── giveCard ───────────────────────────────────────────────────────

/** Передать карту другому игроку. Раз за ход, действий не тратит. */
export async function giveCard(input: {
  sessionCode: string
  participantId: string
  cardId: string
  toParticipantId: string
}) {
  const candidate = requireUsableCard(await loadCardForGive(input.cardId))
  assertSameSession(candidate, input.sessionCode)
  assertOwnedBy(candidate, input.participantId)

  const state = await prisma.characterState.findFirst({
    where: { sessionId: candidate.sessionId, participantId: candidate.participantId },
  })

  if (state?.exchangeUsed) {
    throw new GameError("INVALID_INPUT", "Обмен уже был в этом ходу", 409)
  }

  const target = await prisma.participant.findUnique({
    where: { id: input.toParticipantId },
  })

  if (!target || target.sessionId !== candidate.sessionId) {
    throw new GameError("NOT_A_PARTICIPANT", "Получатель не найден", 404)
  }

  return prisma.$transaction(async (tx) => {
    if (state) {
      await tx.characterState.update({
        where: { id: state.id },
        data: { exchangeUsed: true },
      })
    }
    return tx.inventoryCard.update({
      where: { id: candidate.id },
      data: { participantId: target.id },
    })
  })
}

// ─── discardCard ────────────────────────────────────────────────────

/** Сброс карты — освободить руки. */
export async function discardCard(input: {
  sessionCode: string
  participantId: string
  cardId: string
}) {
  const candidate = requireUsableCard(await loadCardForGive(input.cardId))
  assertOwnedBy(candidate, input.participantId)

  return prisma.inventoryCard.update({
    where: { id: candidate.id },
    data: { consumed: true },
  })
}