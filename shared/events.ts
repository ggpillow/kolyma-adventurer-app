export type CraftResult =
  | {
      ok: true
      key: string
      name: string
      effect: string
      ingredients: string[]
      discovered: boolean
    }
  | { ok: false; message: string }

export type ClientToServerEvents = {
  'session:join': (payload: { token: string }, ack?: () => void) => void
  'session:leave': () => void
  'session:sync': () => void
  'state:request': () => void

  'session:start': () => void
  'session:finish': (payload: { reason?: string }) => void

  'character:take': (payload: { characterId: string }) => void
  'character:release': (payload: { characterStateId: string }) => void

  'phase:advance': () => void
  'campsite:collect': () => void
  'campsite:mark': (payload: { delta: 1 | -1 }) => void
  'leader:pass': (payload: { toParticipantId: string }) => void

  'paragraph:open': (payload: { paragraphNo: number }) => void
  'vote:cast': (payload: { choiceId: string }) => void
  'vote:withdraw': () => void
  'decision:make': (payload: { choiceId: string }) => void

  'craft:attempt': (payload: { resources: string[] }) => void
  'craft:make': (payload: { recipeId: string; characterStateId?: string }) => void
  'item:use': (payload: { cardId: string; characterStateId?: string }) => void
  'card:give': (payload: { cardId: string; toParticipantId: string }) => void
  'card:discard': (payload: { cardId: string }) => void

  'action:explore': (payload: { die: number; characterStateId?: string }) => void
  'action:chest': (payload: { die: number; characterStateId?: string }) => void
  'action:water': (payload: { characterStateId?: string }) => void

  'encounter:start': (payload: { enemyId?: string; ancientId?: string }) => void
  'encounter:attack': (payload: {
    white: number
    black: number
    bonus?: number
    characterStateId?: string
  }) => void
  'encounter:flee': (payload: { die: number; characterStateId?: string }) => void
  'encounter:end': (payload: { status?: 'VICTORY' | 'DEFEAT' | 'FLED' }) => void

  'pursuer:spawn': (payload: { locationNote?: string }) => void
  'pursuer:step': (payload: { pursuerId: string; step: 1 | 2 }) => void
  'pursuer:catch-up': (payload: { pursuerId: string }) => void
}

export type ServerToClientEvents = {
  state: (snapshot: unknown) => void
  'game:error': (payload: { code: string; message: string }) => void
  notice: (payload: { message: string }) => void
  presence: (payload: { participantId: string; connected: boolean }) => void
  'craft:result': (payload: CraftResult) => void
  'craft:discovered': (payload: { name: string; byId: string; byName: string }) => void
}

export type InterServerEvents = Record<string, never>

export type SocketData = {
  participantId: string
  sessionId: string
  sessionCode: string
  seat: number
}
