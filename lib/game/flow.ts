import { prisma } from '../prisma'
import { GameError } from './errors'
import { clampEnergy, clampHealth } from './rules'
import { resetTurnResources } from './turn'

type Phase = 'ADVENTURE' | 'HEROES' | 'PURSUERS'

const PHASE_ORDER: Phase[] = ['ADVENTURE', 'HEROES', 'PURSUERS']

async function loadSession(sessionCode: string) {
  const session = await prisma.session.findUnique({
    where: { code: sessionCode.toUpperCase() },
    include: {
      adventure: true,
      participants: {
        orderBy: { seat: 'asc' },
        include: { characters: { include: { character: true } } },
      },
    },
  })

  if (!session) {
    throw new GameError('SESSION_NOT_FOUND', 'Партия не найдена', 404)
  }

  return session
}

function requireLeader(
  session: { leaderSeat: number; participants: { id: string; seat: number }[] },
  actorId: string,
) {
  const actor = session.participants.find((participant) => participant.id === actorId)

  if (!actor) {
    throw new GameError('NOT_A_PARTICIPANT', 'Участник не найден', 404)
  }

  if (actor.seat !== session.leaderSeat) {
    throw new GameError('NOT_LEADER', 'Сейчас не ваш жетон лидера', 403)
  }

  return actor
}

/**
 * Следующая фаза. После фазы преследователей круг завершается:
 * номер круга растёт, жетон лидера переходит дальше,
 * действия персонажей обновляются.
 */
export async function advancePhase(input: { sessionCode: string; actorId: string }) {
  const session = await loadSession(input.sessionCode)
  requireLeader(session, input.actorId)

  if (session.status !== 'PLAYING') {
    throw new GameError('SESSION_NOT_STARTED', 'Партия ещё не началась', 409)
  }

  const index = PHASE_ORDER.indexOf(session.phase as Phase)
  const isLast = index === PHASE_ORDER.length - 1

  if (!isLast) {
    return prisma.session.update({
      where: { id: session.id },
      data: { phase: PHASE_ORDER[index + 1] },
    })
  }

  const nextSeat = nextLeaderSeat(session)

  await prisma.timelineEntry.create({
    data: {
      sessionId: session.id,
      round: session.round,
      phase: 'PURSUERS',
      note: `Круг ${session.round} завершён. Лидер — место ${nextSeat}`,
    },
  })

  const updated = await prisma.session.update({
    where: { id: session.id },
    data: {
      round: session.round + 1,
      phase: 'ADVENTURE',
      currentParagraphNo: null,
      leaderSeat: nextSeat,
    },
  })

  await resetTurnResources(session.id)

  return updated
}

/**
 * Следующее место по кругу.
 * Пропускаем тех, у кого все персонажи выбыли:
 * лидер без персонажей не может принимать решения.
 */
export function nextLeaderSeat(session: {
  leaderSeat: number
  participants: { seat: number; characters: { eliminated: boolean }[] }[]
}): number {
  const alive = session.participants
    .filter(
      (participant) =>
        participant.characters.length === 0 ||
        participant.characters.some((state) => !state.eliminated),
    )
    .sort((a, b) => a.seat - b.seat)

  const candidates = alive.length > 0 ? alive : session.participants
  const sorted = [...candidates].sort((a, b) => a.seat - b.seat)

  const after = sorted.find((participant) => participant.seat > session.leaderSeat)
  return after ? after.seat : sorted[0].seat
}

/**
 * Собрать жетон привала.
 * Правило: подбирается при выкладывании тайла, действий не тратит.
 * В конце фазы приключений на привале все восстанавливают
 * по 1 здоровью и по 1 энергии.
 */
export async function collectCampsite(input: { sessionCode: string; actorId: string }) {
  const session = await loadSession(input.sessionCode)
  requireLeader(session, input.actorId)

  if (session.campsitesCollected >= session.adventure.campsiteCount) {
    throw new GameError('INVALID_INPUT', 'Все жетоны привала уже собраны', 409)
  }

  await prisma.$transaction(async (tx) => {
    await tx.session.update({
      where: { id: session.id },
      data: { campsitesCollected: { increment: 1 } },
    })

    for (const participant of session.participants) {
      for (const state of participant.characters) {
        if (state.eliminated) continue

        await tx.characterState.update({
          where: { id: state.id },
          data: {
            health: clampHealth(state.health + 1, state.character.maxHealth),
            energy: clampEnergy(state.energy + 1, state.character.maxEnergy),
          },
        })
      }
    }

    await tx.timelineEntry.create({
      data: {
        sessionId: session.id,
        round: session.round,
        phase: session.phase,
        note: `Собран привал ${session.campsitesCollected + 1} из ${session.adventure.campsiteCount}. Все восстановили по 1 здоровью и энергии`,
      },
    })
  })

  return prisma.session.findUnique({ where: { id: session.id } })
}
