import { prisma } from "../prisma"
import { GameError } from "./errors"
import { clampEnergy, clampHealth, MAX_TRAUMAS } from "./rules"

/**
 * Изменить здоровье персонажа.
 * Правило: выше максимума не поднимается никогда.
 */
export async function changeHealth(input: {
  characterStateId: string
  delta: number
}) {
  const state = await prisma.characterState.findUnique({
    where: { id: input.characterStateId },
    include: { character: true },
  })

  if (!state) {
    throw new GameError("CHARACTER_NOT_FOUND", "Персонаж не найден", 404)
  }

  const health = clampHealth(state.health + input.delta, state.character.maxHealth)
  const eliminated = health <= 0 || state.traumas >= MAX_TRAUMAS

  return prisma.characterState.update({
    where: { id: state.id },
    data: {
      health,
      eliminated,
      eliminationReason: health <= 0 ? "Здоровье на нуле" : state.eliminationReason,
    },
  })
}

export async function changeEnergy(input: {
  characterStateId: string
  delta: number
}) {
  const state = await prisma.characterState.findUnique({
    where: { id: input.characterStateId },
    include: { character: true },
  })

  if (!state) {
    throw new GameError("CHARACTER_NOT_FOUND", "Персонаж не найден", 404)
  }

  const energy = clampEnergy(state.energy + input.delta, state.character.maxEnergy)

  return prisma.characterState.update({
    where: { id: state.id },
    data: { energy },
  })
}

/**
 * Выдать травму. Третья травма выводит персонажа из игры.
 */
export async function addTrauma(characterStateId: string) {
  const state = await prisma.characterState.findUnique({
    where: { id: characterStateId },
  })

  if (!state) {
    throw new GameError("CHARACTER_NOT_FOUND", "Персонаж не найден", 404)
  }

  const traumas = state.traumas + 1
  const eliminated = traumas >= MAX_TRAUMAS

  return prisma.characterState.update({
    where: { id: state.id },
    data: {
      traumas,
      eliminated,
      eliminationReason: eliminated ? "Третья травма" : state.eliminationReason,
    },
  })
}

/**
 * «Оберег»: возвращает выбывшего в игру с полным здоровьем и энергией,
 * но без припасов и стартового предмета.
 */
export async function reviveWithAmulet(characterStateId: string) {
  const state = await prisma.characterState.findUnique({
    where: { id: characterStateId },
    include: { character: true },
  })

  if (!state) {
    throw new GameError("CHARACTER_NOT_FOUND", "Персонаж не найден", 404)
  }

  if (!state.eliminated) {
    throw new GameError("INVALID_INPUT", "Персонаж ещё в игре", 409)
  }

  await prisma.inventoryCard.updateMany({
    where: {
      sessionId: state.sessionId,
      participantId: state.participantId,
      consumed: false,
    },
    data: { consumed: true },
  })

  return prisma.characterState.update({
    where: { id: state.id },
    data: {
      health: state.character.maxHealth,
      energy: state.character.maxEnergy,
      traumas: 0,
      eliminated: false,
      eliminationReason: null,
      hasBackpack: false,
    },
  })
}