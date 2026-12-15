export type Slot = { id: number; name: string; heroId: string | null }
export type PlayersPayload = { players: Array<{ name: string; heroId: string | null }> }
export type StoredSeatResult = { token: string; participantId: string; name: string; seat?: number }

export const MAX_SEATS = 5

export function findFirstEmptyIndex(slots: Slot[]): number {
  return slots.findIndex((slot) => !slot.heroId)
}

export function emptyHeroMessage(index: number): string {
  return index === 0 ? 'Сначала выберите героя себе' : `Выберите героя для игрока ${index + 1}`
}

/**
 * Первый слот всегда берёт `myName`, а не `slot.name`: создатель мог
 * не заполнить своё поле в визарде. Правило не симметрично остальным
 * слотам — это не ошибка, а контракт экрана.
 * Имена приводятся к строке: повреждённое хранилище может отдать
 * `undefined` вместо строки, и `.trim()` без проверки упадёт.
 */
export function playerName(slot: Slot, index: number, myName: string): string {
  if (index === 0) {
    const own = typeof myName === 'string' ? myName : ''
    return own.trim() || 'Игрок 1'
  }
  const slotName = typeof slot.name === 'string' ? slot.name : ''
  return slotName.trim() || `Игрок ${index + 1}`
}

export function buildPlayersPayload(slots: Slot[], myName: string): PlayersPayload {
  return {
    players: slots.map((slot, index) => ({
      name: playerName(slot, index, myName),
      heroId: slot.heroId,
    })),
  }
}
