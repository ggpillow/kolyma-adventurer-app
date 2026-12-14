export type HandCard = { id: string; resourceId: string | null }
export type Ingredient = { resourceId: string; quantity: number }

export type CraftPlan = {
  consume: string[]
  missing: number
}

/**
 * Планирование крафта.
 * 1. Сначала берём точные совпадения ресурсов.
 * 2. Остаток покрываем картами «Мусор» — по одной на каждый недостающий.
 * 3. Всё, что осталось незакрытым, возвращаем как missing.
 */
export function planCraft(
  hand: HandCard[],
  ingredients: Ingredient[],
  jokerResourceId: string | null,
): CraftPlan {
  const pools = new Map<string, string[]>()

  for (const card of hand) {
    if (!card.resourceId) continue
    const pool = pools.get(card.resourceId) ?? []
    pool.push(card.id)
    pools.set(card.resourceId, pool)
  }

  const consume: string[] = []
  let missing = 0

  for (const ingredient of ingredients) {
    const pool = pools.get(ingredient.resourceId) ?? []
    const take = Math.min(pool.length, ingredient.quantity)

    consume.push(...pool.slice(0, take))
    if (take < ingredient.quantity) {
      missing += ingredient.quantity - take
    }

    pools.set(ingredient.resourceId, pool.slice(take))
  }

  if (missing > 0 && jokerResourceId) {
    const jokers = pools.get(jokerResourceId) ?? []
    const usable = jokers.slice(0, missing)

    consume.push(...usable)
    missing -= usable.length
    pools.set(jokerResourceId, jokers.slice(usable.length))
  }

  return { consume, missing }
}
