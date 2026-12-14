/**
 * Фильтрация и подсчёт рецептов — без React.
 *
 * Секрет модуля: что считается «известным рецептом» — наличие
 * `discoveredBy`. Компонент просит `known(rows)`, не `filter(...)`.
 */

export type CraftRow = {
  key: string
  name: string
  effect: string
  ingredients: string[]
  discoveredBy: string | null
}

export type CraftData = { recipes: CraftRow[]; total: number; open: boolean }

export const MAX_INGREDIENTS = 3
export const DEFAULT_TOTAL = 16

export function knownRecipes(rows: CraftData | null): CraftRow[] {
  if (!rows) return []
  return rows.recipes.filter((row) => row.discoveredBy)
}

export function hiddenRecipes(rows: CraftData | null): CraftRow[] {
  if (!rows) return []
  return rows.recipes.filter((row) => !row.discoveredBy)
}

export function recipeProgressLabel(rows: CraftData | null): string {
  const total = rows?.total ?? DEFAULT_TOTAL
  return `${knownRecipes(rows).length} из ${total}`
}

/** Добавить/убрать ресурс с учётом лимита MAX_INGREDIENTS */
export function toggleSelection(current: string[], key: string, max = MAX_INGREDIENTS): string[] {
  if (current.includes(key)) return current.filter((item) => item !== key)
  if (current.length >= max) return current
  return [...current, key]
}
