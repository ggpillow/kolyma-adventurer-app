/**
 * Соответствие id героя → файл в public/ и глиф стартового предмета.
 *
 * Секрет модуля: имена файлов. Компонент не знает про `policman.jpg`,
 * он просит `PHOTO_BY_ID[hero.id]`. Переименование картинки — правка
 * одной строки здесь.
 */
import type { Hero } from '@/lib/content/characters'

export const PHOTO_BY_ID: Record<string, string> = {
  convict: 'convict.jpg',
  policeman: 'policman.jpg',
  fisher: 'fisher.jpg',
  businesswoman: 'businesswoman.jpg',
  hiker: 'hiker.jpg',
  townswoman: 'townswoman.jpg',
  photographer: 'photographer.jpg',
  miner: 'miner.jpg',
  nurse: 'nurse.jpg',
  bodybuilder: 'bodybuilder.jpg',
}

export const ITEM_GLYPH: Record<string, string> = {
  Нож: '🔪',
  Газировка: '🥤',
  Удочка: '🎣',
  'Травяной чай': '🍵',
  Факел: '🔥',
  Спальник: '🛏',
  'Готовая еда': '🥫',
  Повязка: '🩹',
  Лекарства: '💊',
}

export function glyph(item: string | null): string {
  return item ? (ITEM_GLYPH[item] ?? '◆') : '—'
}

/** Есть ли фото для героя */
export function hasPhoto(hero: Hero): boolean {
  return Boolean(PHOTO_BY_ID[hero.id])
}
