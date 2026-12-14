/**
 * Правила диспетчера экранов — без React.
 *
 * Секрет модуля: когда показывать онбординг (prep → map → epigraph)
 * и как список табов зависит от встречи. Компонент не знает,
 * почему `lobby` выключает онбординг.
 */

export type Screen = 'play' | 'craft' | 'character' | 'party' | 'legends' | 'combat'
export type Intro = 'prep' | 'map' | 'epigraph' | 'done'

export const PHASE_LABELS: Record<string, string> = {
  ADVENTURE: 'Приключения',
  HEROES: 'Герои',
  PURSUERS: 'Преследователи',
}

/** Соответствие key таба → screen. */
export const SCREEN_BY_TAB: Record<string, Screen> = {
  play: 'play',
  hero: 'character',
  craft: 'craft',
  table: 'party',
  legends: 'legends',
  combat: 'combat',
}

/** Ключи таб → screen, обратный поиск по screen. */
export function tabKeyForScreen(screen: Screen): string {
  const found = Object.entries(SCREEN_BY_TAB).find(([, value]) => value === screen)
  if (!found) return 'play'
  return found[0]
}

/** Показывать ли онбординг (prep → map → epigraph). */
export function shouldShowOnboarding(params: {
  lobby: boolean
  currentParagraphNo: number | null
  intro: Intro
}): boolean {
  if (params.lobby) return false
  if (params.currentParagraphNo !== null) return false
  return params.intro !== 'done'
}

/** Человекочитаемое сообщение для статуса соединения. */
export function statusMessage(status: string): string {
  if (status === 'offline') return 'Сервер не отвечает'
  if (status === 'polling') return 'Обновляем напрямую'
  return 'Подключаемся'
}
