import { GameError } from './errors'

export function requireLeaderParticipant(
  session: {
    leaderSeat: number
    participants: { id: string; seat: number; name: string }[]
  },
  actorId: string,
) {
  const actor = session.participants.find((participant) => participant.id === actorId)

  if (!actor) {
    throw new GameError('NOT_A_PARTICIPANT', 'Участник не найден', 404)
  }

  if (actor.seat !== session.leaderSeat) {
    throw new GameError('NOT_LEADER', 'Решает только лидер группы', 403)
  }

  return actor
}
