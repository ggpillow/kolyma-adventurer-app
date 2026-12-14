/**
 * Кто занял героя — для подписи на карточке.
 * Секрет модуля: правило «как назвать владельца» (имя, «вы», «Игрок N»).
 */
import type { Slot } from './wizardRules'

export function takenHeroes(
  slots: Slot[],
  activeId: number,
  myName: string,
): { ids: string[]; by: Record<string, string> } {
  const others = slots.filter((slot) => slot.id !== activeId && slot.heroId)
  const ids = others.map((slot) => slot.heroId as string)

  const by = Object.fromEntries(
    others.map((slot) => {
      const index = slots.findIndex((item) => item.id === slot.id)
      const label = index === 0 ? myName.trim() || 'вы' : slot.name.trim() || `Игрок ${index + 1}`
      return [slot.heroId as string, label]
    }),
  )

  return { ids, by }
}
