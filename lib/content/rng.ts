export type Rng = () => number

/** FNV-1a. Стабильность хеша — часть контракта с сохранёнными партиями. */
export function hashString(input: string): number {
  let hash = 2166136261
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/**
 * mulberry32: быстрый детерминированный генератор.
 * Один seed — одна последовательность у всех игроков партии.
 */
export function createRng(seed: number): Rng {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Пустой список — исключение: возвращать undefined вместо T нельзя. */
export function pick<T>(rng: Rng, items: readonly T[]): T {
  if (items.length === 0) {
    throw new Error('pick: список пуст')
  }

  const index = Math.min(Math.floor(rng() * items.length), items.length - 1)
  return items[index] as T
}

/** Перемешивание Фишера — Йейтса без потерь и без мутации источника. */
export function shuffleWith<T>(rng: Rng, items: readonly T[]): T[] {
  const copy = [...items]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1))
    ;[copy[index], copy[swap]] = [copy[swap], copy[index]]
  }
  return copy
}
