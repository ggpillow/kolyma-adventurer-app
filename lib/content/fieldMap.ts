import { createRng, hashString, shuffleWith, type Rng } from "./rng"

export type Hex = { q: number; r: number }
export type Cell = Hex & { tile: number; level: 0 | 1 | 2 | 3 }
export type TokenKind = "start" | "camp" | "event" | "pursuer"
export type Token = Hex & { kind: TokenKind }
export type FieldLayout = { cells: Cell[]; tokens: Token[]; route: number; tiles: number; balanced: boolean }

export const AROUND: Hex[] = [
  { q: 1, r: 0 },
  { q: 0, r: 1 },
  { q: -1, r: 1 },
  { q: -1, r: 0 },
  { q: 0, r: -1 },
  { q: 1, r: -1 },
]

const SUPER: Hex[] = [
  { q: 3, r: -1 },
  { q: 1, r: 2 },
  { q: -2, r: 3 },
  { q: -3, r: 1 },
  { q: -1, r: -2 },
  { q: 2, r: -3 },
]

export const hexKey = (hex: Hex) => `${hex.q},${hex.r}`
const add = (a: Hex, b: Hex): Hex => ({ q: a.q + b.q, r: a.r + b.r })

export function hexDistance(a: Hex, b: Hex) {
  const dq = a.q - b.q
  const dr = a.r - b.r
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2
}

function growTiles(rng: Rng, count: number): Hex[] {
  const centers: Hex[] = [{ q: 0, r: 0 }]
  const taken = new Set([hexKey(centers[0])])

  for (let guard = 0; centers.length < count && guard < 600; guard += 1) {
    const base = centers[Math.floor(rng() * centers.length)]
    const next = add(base, SUPER[Math.floor(rng() * SUPER.length)])
    if (taken.has(hexKey(next))) continue

    const touching = SUPER.filter((vector) => taken.has(hexKey(add(next, vector)))).length
    if (touching < 2 && centers.length > 2 && rng() < 0.55) continue

    centers.push(next)
    taken.add(hexKey(next))
  }

  return centers
}

function walkDistances(start: Hex, board: Set<string>) {
  const result = new Map<string, number>([[hexKey(start), 0]])
  const queue: Hex[] = [start]

  while (queue.length > 0) {
    const current = queue.shift()!
    const base = result.get(hexKey(current))!
    for (const step of AROUND) {
      const next = add(current, step)
      const key = hexKey(next)
      if (!board.has(key) || result.has(key)) continue
      result.set(key, base + 1)
      queue.push(next)
    }
  }

  return result
}

function routeLength(start: Hex, camps: Hex[], board: Set<string>) {
  let total = 0
  let current = start
  const left = [...camps]

  while (left.length > 0) {
    const distances = walkDistances(current, board)
    left.sort((a, b) => (distances.get(hexKey(a)) ?? 99) - (distances.get(hexKey(b)) ?? 99))
    const next = left.shift()!
    total += distances.get(hexKey(next)) ?? 99
    current = next
  }

  return total
}

function levelOf(distance: number, max: number): 0 | 1 | 2 | 3 {
  const share = distance / Math.max(1, max)
  if (share <= 0.25) return 0
  if (share <= 0.55) return 1
  if (share <= 0.8) return 2
  return 3
}

function tryLayout(rng: Rng, tileCount: number, campCount: number, eventCount: number): FieldLayout | null {
  const centers = growTiles(rng, tileCount)
  if (centers.length < tileCount) return null

  const raw: (Hex & { tile: number })[] = []
  centers.forEach((center, tile) => {
    raw.push({ ...center, tile })
    for (const step of AROUND) raw.push({ ...add(center, step), tile })
  })

  const board = new Set(raw.map(hexKey))
  const tokens: Token[] = []
  const free = (hex: Hex, gap: number) => tokens.every((token) => hexDistance(token, hex) >= gap)

  const start = shuffleWith(rng, raw.filter((cell) => cell.tile === 0))[0]
  tokens.push({ q: start.q, r: start.r, kind: "start" })

  const fromStart = walkDistances(start, board)
  const farthest = Math.max(...fromStart.values())
  const cells: Cell[] = raw.map((cell) => ({
    ...cell,
    level: levelOf(fromStart.get(hexKey(cell)) ?? farthest, farthest),
  }))

  const pursuer = shuffleWith(
    rng,
    cells.filter((cell) => (fromStart.get(hexKey(cell)) ?? 0) >= farthest * 0.75),
  )[0]
  if (!pursuer) return null
  tokens.push({ q: pursuer.q, r: pursuer.r, kind: "pursuer" })

  const camps: Hex[] = []
  for (const tile of shuffleWith(rng, centers.map((_, index) => index).filter((index) => index > 0))) {
    if (camps.length >= campCount) break
    const spot = shuffleWith(rng, cells.filter((cell) => cell.tile === tile)).find(
      (cell) =>
        hexDistance(cell, start) >= 4 &&
        hexDistance(cell, pursuer) >= 3 &&
        camps.every((camp) => hexDistance(camp, cell) >= 4),
    )
    if (!spot) continue
    camps.push(spot)
    tokens.push({ q: spot.q, r: spot.r, kind: "camp" })
  }
  if (camps.length < campCount) return null

  let events = 0
  for (let tile = 1; tile < centers.length; tile += 1) {
    const spot = shuffleWith(rng, cells.filter((cell) => cell.tile === tile)).find((cell) => free(cell, 2))
    if (!spot) continue
    tokens.push({ q: spot.q, r: spot.r, kind: "event" })
    events += 1
  }
  for (const cell of shuffleWith(rng, cells)) {
    if (events >= eventCount) break
    if (!free(cell, 2)) continue
    tokens.push({ q: cell.q, r: cell.r, kind: "event" })
    events += 1
  }
  if (events < eventCount - 2) return null

  const route = routeLength(start, camps, board)
  const target = tileCount * 2.4
  const balanced = route >= target * 0.75 && route <= target * 1.3

  return { cells, tokens, route, tiles: tileCount, balanced }
}

export function generateField(input: { seed: string; campsites: number; players: number }): FieldLayout {
  const rng = createRng(hashString(`field:${input.seed}`))
  const tileCount = 5 + Math.min(3, Math.max(0, input.players - 1))
  const campCount = Math.max(1, Math.min(input.campsites, tileCount - 1))
  const eventCount = Math.round(tileCount * 1.6)

  let fallback: FieldLayout | null = null

  for (let attempt = 0; attempt < 400; attempt += 1) {
    const layout = tryLayout(rng, tileCount, campCount, eventCount)
    if (!layout) continue
    if (layout.balanced) return layout
    fallback ??= layout
  }

  if (fallback) return fallback
  throw new Error("Не удалось построить схему поля")
}