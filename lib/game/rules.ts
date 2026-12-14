export type TileColor = 'GREEN' | 'YELLOW' | 'ORANGE' | 'RED'
export type EnemyType = 'WEAK' | 'DANGEROUS'

export const MAX_TRAUMAS = 3
export const ACTIONS_PER_TURN = 2
export const BACKPACK_BONUS = 3
export const MAX_PLAYERS_PER_SESSION = 5

/** Цвет тайла зависит от числа собранных привалов */
export function tileColorFor(campsitesCollected: number): TileColor {
  if (campsitesCollected <= 0) return 'GREEN'
  if (campsitesCollected === 1) return 'YELLOW'
  if (campsitesCollected === 2) return 'ORANGE'
  return 'RED'
}

/** Оранжевые и красные тайлы: только опасные враги */
export function enemyDeckFor(color: TileColor): EnemyType {
  return color === 'ORANGE' || color === 'RED' ? 'DANGEROUS' : 'WEAK'
}

export function enemyHealth(healthPerPlayer: number, playersCount: number): number {
  return healthPerPlayer * playersCount
}

export function namelessHealth(lowestHealthInGroup: number, playersCount: number): number {
  return lowestHealthInGroup * playersCount
}

export function carryingCapacity(baseCapacity: number, hasBackpack: boolean): number {
  return hasBackpack ? baseCapacity + BACKPACK_BONUS : baseCapacity
}

export function isExhausted(energy: number): boolean {
  return energy <= 0
}

export function isEliminated(health: number, traumas: number): boolean {
  return health <= 0 || traumas >= MAX_TRAUMAS
}

export function clampHealth(value: number, max: number): number {
  return Math.max(0, Math.min(value, max))
}

export function clampEnergy(value: number, max: number): number {
  return Math.max(0, Math.min(value, max))
}

/**
 * Бой: белый и чёрный кубик.
 * Больше на белом — урон врагу, больше на чёрном — урон игроку.
 * Равные значения — силы равны.
 */
export function resolveAttack(input: { white: number; black: number; bonus?: number }): {
  damageToEnemy: number
  damageToCharacter: number
} {
  const white = input.white + (input.bonus ?? 0)

  if (white > input.black) {
    return { damageToEnemy: white - input.black, damageToCharacter: 0 }
  }

  if (input.black > white) {
    return { damageToEnemy: 0, damageToCharacter: input.black - white }
  }

  return { damageToEnemy: 0, damageToCharacter: 0 }
}

/** Успех там, где по правилам нужно 5 или 6 */
export function isSuccessRoll(die: number): boolean {
  return die >= 5
}

/** Значение 1 вне боя — сразу травма */
export function isCriticalFailureRoll(die: number): boolean {
  return die === 1
}
