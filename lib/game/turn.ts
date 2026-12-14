import { prisma } from '../prisma'
import { GameError } from './errors'
import { ACTIONS_PER_TURN } from './rules'

export async function requireActions(characterStateId: string, cost: number) {
  const state = await prisma.characterState.findUnique({
    where: { id: characterStateId },
  })

  if (!state) {
    throw new GameError('CHARACTER_NOT_FOUND', 'Персонаж не найден', 404)
  }

  if (state.eliminated) {
    throw new GameError('CHARACTER_ELIMINATED', 'Персонаж выбыл', 409)
  }

  if (state.actionsLeft < cost) {
    throw new GameError(
      'NOT_ENOUGH_ACTIONS',
      `Осталось действий: ${state.actionsLeft}. Нужно: ${cost}`,
      409,
    )
  }

  return state
}

export async function spendActions(characterStateId: string, cost: number) {
  return prisma.characterState.update({
    where: { id: characterStateId },
    data: { actionsLeft: { decrement: cost } },
  })
}

export async function spendEnergy(characterStateId: string, amount: number) {
  const state = await prisma.characterState.findUnique({
    where: { id: characterStateId },
  })

  if (!state) {
    throw new GameError('CHARACTER_NOT_FOUND', 'Персонаж не найден', 404)
  }

  if (state.energy < amount) {
    throw new GameError('NOT_ENOUGH_ENERGY', `Энергии ${state.energy}, нужно ${amount}`, 409)
  }

  return prisma.characterState.update({
    where: { id: characterStateId },
    data: { energy: { decrement: amount } },
  })
}

/** Раздать каждому персонажу свежие действия в начале круга */
export async function resetTurnResources(sessionId: string) {
  return prisma.characterState.updateMany({
    where: { sessionId },
    data: { actionsLeft: ACTIONS_PER_TURN, exchangeUsed: false },
  })
}

/** Проверка грузоподъёмности перед выдачей карты */
export async function assertCarryLimit(characterStateId: string) {
  const state = await prisma.characterState.findUnique({
    where: { id: characterStateId },
    include: { character: true },
  })

  if (!state) {
    throw new GameError('CHARACTER_NOT_FOUND', 'Персонаж не найден', 404)
  }

  const handSize = await prisma.inventoryCard.count({
    where: { participantId: state.participantId, consumed: false },
  })

  const capacity = state.character.carryingCapacity + (state.hasBackpack ? 3 : 0)

  if (handSize >= capacity) {
    throw new GameError(
      'CARRY_LIMIT',
      `Руки заняты: ${handSize} из ${capacity}. Нужно сбросить карту`,
      409,
    )
  }

  return state
}

/**
 * Лидер отмечает, кому передал физический жетон. Передача жетона = начало нового круга.
 */
export async function passLeader(input: {
  sessionCode: string
  actorId: string
  toParticipantId: string
}) {
  const actor = await prisma.participant.findUnique({
    where: { id: input.actorId },
    include: { session: true },
  })

  if (!actor || actor.session.code !== input.sessionCode.toUpperCase()) {
    throw new GameError('NOT_A_PARTICIPANT', 'Участник не найден', 404)
  }

  if (actor.session.leaderSeat !== actor.seat) {
    throw new GameError('NOT_LEADER', 'Жетон лидера не у вас', 403)
  }

  if (input.toParticipantId === actor.id) {
    return { passed: false as const }
  }

  const target = await prisma.participant.findUnique({
    where: { id: input.toParticipantId },
  })

  if (!target || target.sessionId !== actor.sessionId) {
    throw new GameError('NOT_A_PARTICIPANT', 'Этот игрок не за этим столом', 404)
  }

  const round = actor.session.round + 1

  await prisma.$transaction([
    prisma.session.update({
      where: { id: actor.sessionId },
      data: { leaderSeat: target.seat, round },
    }),
    prisma.timelineEntry.create({
      data: {
        sessionId: actor.sessionId,
        round,
        phase: actor.session.phase,
        note: `Жетон лидера: ${actor.name} → ${target.name}. Круг ${round}`,
      },
    }),
  ])

  return { passed: true as const }
}
