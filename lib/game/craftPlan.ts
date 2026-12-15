export type HandCard = { id: string; resourceId: string | null }
export type Ingredient = { resourceId: string; quantity: number }

export type CraftPlan = {
  consume: string[]
  missing: number
}

/**
 * Планирование крафта.
 *
 * Порядок шагов:
 * 1. Каждая карта с ненулевым `resourceId` попадает в пул своего ресурса.
 * 2. Ингредиенты берут карты из своих пулов в порядке перечисления.
 * 3. Остаток дыры закрывается картами «Мусора» — по одной за единицу.
 *
 * Отрицательное `quantity` у ингредиента трактуется как 0.
 *
 * Контракт `jokerResourceId`: должен обозначать ресурс, которого нет
 * среди `ingredients`. Если совпадает, карты этого ресурса могут быть
 * израсходованы сверх заявленного — проверка лежит на вызывающем коде.
 */
export function planCraft(
  hand: HandCard[],
  ingredients: Ingredient[],
  jokerResourceId: string | null,
): CraftPlan {
  const pools = new Map<string, string[]>()

  for (const card of hand) {
    if (!card.resourceId) {
      continue
    }

    const pool = pools.get(card.resourceId) ?? []
    pool.push(card.id)
    pools.set(card.resourceId, pool)
  }

  const consume: string[] = []
  let missing = 0

  for (const ingredient of ingredients) {
    const need = Math.max(0, ingredient.quantity)
    const pool = pools.get(ingredient.resourceId) ?? []
    const take = Math.min(pool.length, need)

    consume.push(...pool.slice(0, take))

    if (take < need) {
      missing += need - take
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
