export type ResourceKey =
  'stick' | 'rope' | 'cloth' | 'leather' | 'metal' | 'stone' | 'herbs' | 'water' | 'raw' | 'trash'

export type Resource = { key: ResourceKey; name: string; deck: number; note?: string }

/** deck — сколько карт этого ресурса в колоде (по таблице ресурсов) */
export const RESOURCES: Resource[] = [
  { key: 'stick', name: 'Палка', deck: 5 },
  { key: 'rope', name: 'Верёвка', deck: 4 },
  { key: 'cloth', name: 'Ткань', deck: 4 },
  { key: 'leather', name: 'Кожа', deck: 7 },
  { key: 'metal', name: 'Металл', deck: 3 },
  {
    key: 'stone',
    name: 'Камень',
    deck: 3,
    note: 'В рецептах не участвует — только ценности и события',
  },
  { key: 'herbs', name: 'Травы', deck: 3 },
  { key: 'water', name: 'Вода', deck: 2 },
  { key: 'raw', name: 'Сырая еда', deck: 2 },
  { key: 'trash', name: 'Мусор', deck: 0, note: 'Заменяет один недостающий ресурс' },
]

const BY_KEY = new Map(RESOURCES.map((resource) => [resource.key, resource]))

export const isResourceKey = (value: string): value is ResourceKey =>
  BY_KEY.has(value as ResourceKey)

export function resourceName(key: string) {
  return BY_KEY.get(key as ResourceKey)?.name ?? key
}

export const RESOURCE_KEYS = RESOURCES.map((resource) => resource.key)
