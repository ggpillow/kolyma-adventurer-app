import type { Snapshot } from './useTable'

type Participant = Snapshot['participants'][number]

export function leaderOf(snapshot: Snapshot): Participant | null {
  return (
    snapshot.participants.find((participant) => participant.seat === snapshot.session.leaderSeat) ??
    null
  )
}

export function isLeader(snapshot: Snapshot, participantId: string) {
  return leaderOf(snapshot)?.id === participantId
}

/** Игроки по часовой стрелке, начиная со следующего после указанного */
export function clockwiseFrom(snapshot: Snapshot, participantId: string): Participant[] {
  const ordered = [...snapshot.participants].sort((a, b) => a.seat - b.seat)
  const index = ordered.findIndex((participant) => participant.id === participantId)
  if (index === -1) return ordered
  return [...ordered.slice(index + 1), ...ordered.slice(0, index)]
}
