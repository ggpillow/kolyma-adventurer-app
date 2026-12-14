/**
 * Правила лобби без React — чистые функции.
 *
 * Секрет модуля: проверка «устройство привязано к месту» и имя создателя.
 * Компонент не знает, как это устроено; тест проверяет без рендера.
 */

import { getSeat } from '@/lib/client/storage'
import { ADVENTURES } from '@/lib/content/adventures'
import type { Snapshot } from '@/lib/client/useTable'

export const STORIES = ADVENTURES.filter((item) => item.status !== 'wip')

export function initialSlug(): string {
  const first = STORIES[0]
  return first ? first.slug : ''
}

export function creatorName(participants: Snapshot['participants']): string {
  const found = participants.find((p) => p.role === 'CREATOR')
  return found ? found.name : 'Создатель'
}

export function validateLobby(slug: string, code: string): string | null {
  if (!slug) return 'Выберите сюжет'
  const seat = getSeat(code)
  if (!seat?.token) return 'Это устройство не привязано к месту — войдите по коду заново'
  return null
}

export async function submitLobbyAdventure(
  code: string,
  token: string,
  slug: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const response = await fetch(`/api/session/${code}/adventure`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, slug }),
    })
    const data = await response.json().catch(() => null)
    if (!response.ok) {
      return { ok: false, message: data?.message ?? `Сервер вернул ${response.status}` }
    }
    return { ok: true }
  } catch {
    return { ok: false, message: 'Сервер не ответил' }
  }
}
