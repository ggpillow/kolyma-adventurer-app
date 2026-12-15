export type Screen = 'play' | 'craft' | 'character' | 'party' | 'legends' | 'combat'
export type Intro = 'prep' | 'map' | 'epigraph' | 'done'
export type Phase = 'ADVENTURE' | 'HEROES' | 'PURSUERS'

export const PHASE_LABELS: Record<Phase, string> = {
  ADVENTURE: 'Приключения',
  HEROES: 'Герои',
  PURSUERS: 'Преследователи',
}

export const SCREEN_BY_TAB: Record<string, Screen> = {
  play: 'play',
  hero: 'character',
  craft: 'craft',
  table: 'party',
  legends: 'legends',
  combat: 'combat',
}

/**
 * Запасной `'play'` недостижим, пока SCREEN_BY_TAB содержит все шесть
 * экранов. Оставлен как защита от порчи карты — тип `Record<string, Screen>`
 * не запрещает лишние ключи и не гарантирует полноту.
 */
export function tabKeyForScreen(screen: Screen): string {
  const found = Object.entries(SCREEN_BY_TAB).find(([, value]) => value === screen)
  return found ? found[0] : 'play'
}

export function shouldShowOnboarding(params: {
  lobby: boolean
  currentParagraphNo: number | null
  intro: Intro
}): boolean {
  if (params.lobby) return false
  if (params.currentParagraphNo !== null) return false
  return params.intro !== 'done'
}

/**
 * Неизвестный статус даёт «Подключаемся» намеренно: это состояние,
 * в котором интерфейс не блокируется. Добавление нового статуса
 * без строки здесь не должно ломать экран.
 */
export function statusMessage(status: string): string {
  if (status === 'offline') return 'Сервер не отвечает'
  if (status === 'polling') return 'Обновляем напрямую'
  return 'Подключаемся'
}
