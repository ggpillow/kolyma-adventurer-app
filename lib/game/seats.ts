export type SeatInput = { name: string; heroId: string | null }
export type Loose = Record<string, unknown>

export const str = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

export function seatFromItem(item: Loose, index: number): SeatInput {
  return {
    name: str(item.name) || `Игрок ${index + 1}`,
    heroId: str(item.heroId ?? item.characterId ?? item.hero) || null,
  }
}

export function seatsFromArray(raw: unknown[]): SeatInput[] {
  return raw
    .filter((item): item is Loose => Boolean(item) && typeof item === 'object')
    .map((item, index) => seatFromItem(item, index))
}

export function seatFromSingle(body: Loose): SeatInput | null {
  const heroId = str(body.heroId ?? body.characterId)
  if (!heroId) return null
  return { name: str(body.name) || 'Игрок 1', heroId }
}

export function collectSeats(body: Loose | null): SeatInput[] {
  const raw = body?.players ?? body?.participants
  if (Array.isArray(raw)) return seatsFromArray(raw)

  const single = body ? seatFromSingle(body) : null
  return single ? [single] : []
}
