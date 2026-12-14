/**
 * Правила визарда — без React.
 *
 * Секрет модуля: как собирается имя игрока и тело запроса.
 * Компонент не знает правил приоритета «имя по умолчанию».
 */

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

export function playerName(slot: Slot, index: number, myName: string): string {
  if (index === 0) return myName.trim() || 'Игрок 1'
  return slot.name.trim() || `Игрок ${index + 1}`
}

export function buildPlayersPayload(slots: Slot[], myName: string): PlayersPayload {
  return {
    players: slots.map((slot, index) => ({
      name: playerName(slot, index, myName),
      heroId: slot.heroId,
    })),
  }
}
