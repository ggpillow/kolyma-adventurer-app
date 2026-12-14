import type { ResourceKey } from './resources'

export type CraftItem = {
  key: string
  name: string
  ingredients: ResourceKey[]
  effect: string
}

/**
 * Каноническая таблица крафта из правил.
 * «Мусор» в руках игрока заменяет один недостающий ресурс — это учтено в findRecipe.
 * Прочность на картах предметов в коде не дублируется: она напечатана на самих картах.
 */
export const CRAFT_TABLE: CraftItem[] = [
  {
    key: 'bow',
    name: 'Лук',
    ingredients: ['stick', 'rope'],
    effect: 'Влияет на здоровье игрока и на крафт',
  },
  {
    key: 'rod',
    name: 'Удочка',
    ingredients: ['metal', 'rope'],
    effect: 'Влияет на здоровье игрока, работает только на тайлах с водоёмом',
  },
  {
    key: 'torch',
    name: 'Факел',
    ingredients: ['stick', 'cloth'],
    effect: 'Влияет на врагов, призывает преследователя',
  },
  { key: 'axe', name: 'Топор', ingredients: ['metal', 'metal', 'stick'], effect: 'Влияет на бой' },
  { key: 'knife', name: 'Нож', ingredients: ['metal', 'stick'], effect: 'Влияет на бой' },
  {
    key: 'bandage',
    name: 'Повязка',
    ingredients: ['cloth', 'herbs'],
    effect: 'Восстанавливает здоровье, сбрасывается после применения',
  },
  {
    key: 'splint',
    name: 'Шина',
    ingredients: ['cloth', 'stick'],
    effect: 'Восстанавливает здоровье, сбрасывается после применения',
  },
  {
    key: 'tea',
    name: 'Травяной чай',
    ingredients: ['herbs', 'water'],
    effect: 'Восстанавливает энергию, сбрасывается после применения',
  },
  {
    key: 'backpack',
    name: 'Рюкзак',
    ingredients: ['leather', 'cloth'],
    effect: '+3 к переносимому грузу, в руке не считается',
  },
  { key: 'scarecrow', name: 'Пугало', ingredients: ['leather', 'stick'], effect: 'Влияет на бой' },
  {
    key: 'cooked',
    name: 'Готовая еда',
    ingredients: ['raw', 'water'],
    effect: 'Восстанавливает здоровье',
  },
  {
    key: 'sleeping',
    name: 'Спальник',
    ingredients: ['leather', 'cloth', 'rope'],
    effect: 'Восстанавливает энергию',
  },
  {
    key: 'trap',
    name: 'Капкан',
    ingredients: ['metal', 'metal'],
    effect: 'Влияет на врагов (в памятке — «Ловушка»)',
  },
  {
    key: 'charm',
    name: 'Оберег',
    ingredients: ['herbs', 'rope', 'leather'],
    effect: 'Влияет на игроков, возвращает погибшего',
  },
  {
    key: 'compass',
    name: 'Компас',
    ingredients: ['water', 'metal'],
    effect: 'Влияет на игру: поиск выхода',
  },
  {
    key: 'bracers',
    name: 'Нарукавники',
    ingredients: ['leather', 'leather'],
    effect: 'Влияет на бой (в памятке — «Защита»)',
  },
]

const signature = (keys: string[]) => [...keys].sort().join('+')

/** Совпадение с учётом «Мусора»: он закрывает ровно один недостающий ресурс */
function matches(recipe: ResourceKey[], input: ResourceKey[]) {
  if (recipe.length !== input.length) return false

  const left = new Map<ResourceKey, number>()
  for (const key of recipe) left.set(key, (left.get(key) ?? 0) + 1)

  let trash = 0
  for (const key of input) {
    if (key === 'trash') {
      trash += 1
      continue
    }
    const count = left.get(key) ?? 0
    if (count === 0) return false
    left.set(key, count - 1)
  }

  const missing = [...left.values()].reduce((sum, count) => sum + count, 0)
  return missing <= trash
}

export function findRecipe(input: ResourceKey[]): CraftItem | null {
  const clean = [...new Set(input)]
  if (clean.length !== input.length) {
    // одинаковые ресурсы допустимы только там, где их требует рецепт (металл, кожа)
  }
  return CRAFT_TABLE.find((item) => matches(item.ingredients, input)) ?? null
}

export function recipeByKey(key: string) {
  return CRAFT_TABLE.find((item) => item.key === key) ?? null
}

export const CRAFT_SIGNATURES = CRAFT_TABLE.map((item) => signature(item.ingredients))
