import { prisma } from "../prisma"
import { GameError } from "./errors"
import { isCriticalFailureRoll, isSuccessRoll, MAX_TRAUMAS } from "./rules"
import { requireActions } from "./turn"

async function loadState(input: {
  sessionCode: string
  participantId: string
  characterStateId?: string
}) {
  const participant = await prisma.participant.findUnique({
    where: { id: input.participantId },
    include: {
      session: true,
      characters: { include: { character: true } },
    },
  })

  if (!participant || participant.session.code !== input.sessionCode.toUpperCase()) {
    throw new GameError("NOT_A_PARTICIPANT", "Участник не найден", 404)
  }

  const state = input.characterStateId
    ? participant.characters.find((item) => item.id === input.characterStateId)
    : participant.characters[0]

  if (!state) {
    throw new GameError("CHARACTER_NOT_FOUND", "Сначала выберите персонажа", 409)
  }

  if (state.eliminated) {
    throw new GameError("CHARACTER_ELIMINATED", "Персонаж выбыл", 409)
  }

  if (state.energy <= 0) {
    throw new GameError(
      "NOT_ENOUGH_ENERGY",
      "Персонаж обессилен и не может действовать",
      409,
    )
  }

  return { participant, state }
}

function pickRandom<T>(items: T[]): T | null {
  if (items.length === 0) return null
  return items[Math.floor(Math.random() * items.length)]
}

async function drawRandom(kind: "RESOURCE" | "WATER" | "TREASURE") {
  if (kind === "TREASURE") {
    return pickRandom(await prisma.treasure.findMany())
  }

  if (kind === "WATER") {
    // Вода — конкретный ресурс, а не любой из колоды.
    // Если такого ресурса в базе нет, откатываемся на любую карту, кроме «Мусора».
    const water = await prisma.resource.findMany({ where: { name: "Вода" } })
    if (water.length > 0) return pickRandom(water)

    return pickRandom(await prisma.resource.findMany({ where: { isJoker: false } }))
  }

  return pickRandom(await prisma.resource.findMany())
}

async function giveResource(input: {
  sessionId: string
  participantId: string
  kind: "RESOURCE" | "WATER" | "TREASURE"
}) {
  if (input.kind === "TREASURE") {
    const treasure = await drawRandom("TREASURE")
    if (!treasure) return null

    return prisma.inventoryCard.create({
      data: {
        sessionId: input.sessionId,
        participantId: input.participantId,
        kind: "TREASURE",
        treasureId: treasure.id,
      },
    })
  }

  const resource = await drawRandom(input.kind)
  if (!resource) return null

  return prisma.inventoryCard.create({
    data: {
      sessionId: input.sessionId,
      participantId: input.participantId,
      kind: input.kind,
      resourceId: resource.id,
    },
  })
}

/**
 * Исследование. 1 действие, бросок кубика: 5–6 успех.
 * Значение 1 вне боя — сразу травма.
 */
export async function explore(input: {
  sessionCode: string
  participantId: string
  die: number
  characterStateId?: string
}) {
  const { participant, state } = await loadState(input)
  await requireActions(state.id, 1)

  if (isCriticalFailureRoll(input.die)) {
    const traumas = state.traumas + 1
    const eliminated = traumas >= MAX_TRAUMAS

    await prisma.$transaction(async (tx) => {
      await tx.characterState.update({
        where: { id: state.id },
        data: {
          actionsLeft: { decrement: 1 },
          traumas,
          eliminated,
          eliminationReason: eliminated ? "Третья травма" : null,
        },
      })

      await tx.timelineEntry.create({
        data: {
          sessionId: participant.sessionId,
          round: 0,
          phase: "HEROES",
          note: `${participant.name}: критическая неудача, травма ${traumas}`,
        },
      })
    })

    return { result: "CRITICAL_FAILURE", traumas, card: null }
  }

  if (!isSuccessRoll(input.die)) {
    await prisma.characterState.update({
      where: { id: state.id },
      data: { actionsLeft: { decrement: 1 } },
    })

    return { result: "FAILURE", traumas: state.traumas, card: null }
  }

  const card = await giveResource({
    sessionId: participant.sessionId,
    participantId: participant.id,
    kind: "RESOURCE",
  })

  await prisma.characterState.update({
    where: { id: state.id },
    data: { actionsLeft: { decrement: 1 } },
  })

  return { result: "SUCCESS", traumas: state.traumas, card }
}

/**
 * Обыскать сундук. 1 действие.
 * 5–6 — карта ценности, 1–4 — не удалось.
 */
export async function openChest(input: {
  sessionCode: string
  participantId: string
  die: number
  characterStateId?: string
}) {
  const { participant, state } = await loadState(input)
  await requireActions(state.id, 1)

  if (!isSuccessRoll(input.die)) {
    await prisma.characterState.update({
      where: { id: state.id },
      data: { actionsLeft: { decrement: 1 } },
    })

    return { result: "LOCKED", card: null }
  }

  const card = await giveResource({
    sessionId: participant.sessionId,
    participantId: participant.id,
    kind: "TREASURE",
  })

  await prisma.characterState.update({
    where: { id: state.id },
    data: { actionsLeft: { decrement: 1 } },
  })

  return { result: "OPENED", card }
}

/** Пополнить запас воды. 1 действие, карта воды из колоды ресурсов */
export async function drawWater(input: {
  sessionCode: string
  participantId: string
  characterStateId?: string
}) {
  const { participant, state } = await loadState(input)
  await requireActions(state.id, 1)

  const card = await giveResource({
    sessionId: participant.sessionId,
    participantId: participant.id,
    kind: "WATER",
  })

  await prisma.characterState.update({
    where: { id: state.id },
    data: { actionsLeft: { decrement: 1 } },
  })

  return { result: "OK", card }
}