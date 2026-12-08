import { prisma } from "../prisma"
import { GameError } from "./errors"
import { clampEnergy, clampHealth } from "./rules"
import { requireActions } from "./turn"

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
  const card = await prisma.inventoryCard.findUnique({
    where: { id: input.cardId },
    include: { item: true, treasure: true, session: true, participant: true },
  })

  if (!card || card.consumed) {
    throw new GameError("CARD_NOT_FOUND", "Карта не найдена", 404)
  }

  if (card.session.code !== input.sessionCode.toUpperCase()) {
    throw new GameError("CARD_NOT_FOUND", "Эта карта из другой партии", 404)
  }

  if (card.participantId !== input.participantId) {
    throw new GameError("NOT_A_PARTICIPANT", "Это не ваша карта", 403)
  }

  if (card.kind !== "ITEM" && card.kind !== "TREASURE") {
    throw new GameError("CARD_NOT_FOUND", "Эту карту нельзя применить", 409)
  }

  const state = input.characterStateId
    ? await prisma.characterState.findUnique({
        where: { id: input.characterStateId },
        include: { character: true },
      })
    : await prisma.characterState.findFirst({
        where: { sessionId: card.sessionId, participantId: card.participantId },
        include: { character: true },
      })

  if (!state) {
    throw new GameError("CHARACTER_NOT_FOUND", "Персонаж не найден", 404)
  }

  const freeToUse = card.item?.freeToUse ?? card.treasure?.singleUse ?? false

  if (!freeToUse) {
    await requireActions(state.id, 1)
  }

  return prisma.$transaction(async (tx) => {
    const nextDurability =
      card.durabilityLeft === null ? null : card.durabilityLeft - 1

    const isSpent =
      card.kind === "TREASURE"
        ? (card.treasure?.singleUse ?? true)
        : nextDurability !== null && nextDurability <= 0

    await tx.inventoryCard.update({
      where: { id: card.id },
      data: {
        durabilityLeft: nextDurability,
        consumed: isSpent,
      },
    })

    if (!freeToUse) {
      await tx.characterState.update({
        where: { id: state.id },
        data: { actionsLeft: { decrement: 1 } },
      })
    }

    // Рюкзак: +3 к грузоподъёмности, второй не складывается
    if (card.item?.isBackpack && !state.hasBackpack) {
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
        note: `${card.participant.name} применил: ${
          card.item?.name ?? card.treasure?.name ?? "карта"
        }`,
      },
    })

    return tx.inventoryCard.findUnique({ where: { id: card.id } })
  })
}

/** Передать карту другому игроку. Раз за ход, действий не тратит */
export async function giveCard(input: {
  sessionCode: string
  participantId: string
  cardId: string
  toParticipantId: string
}) {
  const card = await prisma.inventoryCard.findUnique({
    where: { id: input.cardId },
    include: { session: true },
  })

  if (!card || card.consumed) {
    throw new GameError("CARD_NOT_FOUND", "Карта не найдена", 404)
  }

  if (card.session.code !== input.sessionCode.toUpperCase()) {
    throw new GameError("CARD_NOT_FOUND", "Карта из другой партии", 404)
  }

  if (card.participantId !== input.participantId) {
    throw new GameError("NOT_A_PARTICIPANT", "Это не ваша карта", 403)
  }

  const state = await prisma.characterState.findFirst({
    where: { sessionId: card.sessionId, participantId: card.participantId },
  })

  if (state?.exchangeUsed) {
    throw new GameError("INVALID_INPUT", "Обмен уже был в этом ходу", 409)
  }

  const target = await prisma.participant.findUnique({
    where: { id: input.toParticipantId },
  })

  if (!target || target.sessionId !== card.sessionId) {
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
      where: { id: card.id },
      data: { participantId: target.id },
    })
  })
}

/** Сброс карты — освободить руки */
export async function discardCard(input: {
  sessionCode: string
  participantId: string
  cardId: string
}) {
  const card = await prisma.inventoryCard.findUnique({
    where: { id: input.cardId },
    include: { session: true },
  })

  if (!card || card.consumed) {
    throw new GameError("CARD_NOT_FOUND", "Карта не найдена", 404)
  }

  if (card.participantId !== input.participantId) {
    throw new GameError("NOT_A_PARTICIPANT", "Это не ваша карта", 403)
  }

  return prisma.inventoryCard.update({
    where: { id: card.id },
    data: { consumed: true },
  })
}