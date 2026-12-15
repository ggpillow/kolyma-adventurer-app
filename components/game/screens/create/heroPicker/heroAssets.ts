/**
 * Соответствие id героя → файл в public/ и глиф стартового предмета.
 * Секрет модуля: имена файлов. Компонент не знает про `policman.jpg`.
 */
import type { Hero } from '@/lib/content/characters'

/* ── Геометрия карусели ── */
export const CARD_W = 264
export const STEP = 172
export const SWIPE = 56
export const STAGE_H = 340
export const EDGE_SHRINK = 0.22

/* ── Layout карточки ── */
export const CARD_RATIO = '400 / 470'
export const STATS_BOTTOM = '24%'
export const NAME_BOTTOM = '6.5%'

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

export function hasPhoto(hero: Hero): boolean {
  return Boolean(PHOTO_BY_ID[hero.id])
}
