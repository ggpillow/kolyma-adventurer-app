export type Loose = Record<string, unknown>

type SeatInput = {
  name: string
  heroId: string | null
}

function normalizeString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function isSeatRecord(value: unknown): value is Loose {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function seatFromItem(item: Loose, index: number): SeatInput {
  const name = normalizeString(item.name)
  const heroId = normalizeString(item.heroId ?? item.characterId ?? item.hero)

  return {
    name: name || `Игрок ${index + 1}`,
    heroId: heroId || null,
  }
}

function seatsFromArray(items: unknown[]): SeatInput[] {
  return items.filter(isSeatRecord).map(seatFromItem)
}

function seatFromSingle(body: Loose): SeatInput | null {
  const heroId = normalizeString(body.heroId ?? body.characterId)

  if (!heroId) {
    return null
  }

  return {
    name: normalizeString(body.name) || 'Игрок 1',
    heroId,
  }
}

export function collectSeats(body: Loose | null): SeatInput[] {
  if (!body) {
    return []
  }

  const players = body.players ?? body.participants

  if (Array.isArray(players)) {
    return seatsFromArray(players)
  }

  const singleSeat = seatFromSingle(body)

  return singleSeat ? [singleSeat] : []
}
