import { getSeat } from '@/lib/client/storage'
import { ADVENTURES } from '@/lib/content/adventures'
import type { Snapshot } from '@/lib/client/useTable'

/** Сюжеты, доступные для выбора при создании партии. */
export const STORIES = ADVENTURES.filter((item) => item.status !== 'wip')

/** Slug первого доступного сюжета или пустая строка, если сюжетов нет. */
export function initialSlug(): string {
  return STORIES[0]?.slug ?? ''
}

/** Имя создателя партии или запасное значение, если создатель не найден. */
export function creatorName(participants: Snapshot['participants']): string {
  return participants?.find?.((p) => p.role === 'CREATOR')?.name ?? 'Создатель'
}

/**
 * Проверка лобби перед стартом партии.
 * Возвращает текст ошибки или null, если стартовать можно.
 */
export function validateLobby(slug: string, code: string): string | null {
  if (!slug) {
    return 'Выберите сюжет'
  }

  const seat = getSeat(code)

  if (!seat?.token) {
    return 'Это устройство не привязано к месту — войдите по коду заново'
  }

  return null
}

/** Смена сюжета активной партии. */
export async function submitLobbyAdventure(
  code: string,
  token: string,
  slug: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const response = await fetch(
      `/api/session/${encodeURIComponent(code.trim().toUpperCase())}/adventure`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, slug }),
      },
    )

    const data: unknown = await response.json().catch(() => null)

    if (!response.ok) {
      const message =
        data && typeof data === 'object' && 'message' in data && typeof data.message === 'string'
          ? data.message
          : `Сервер вернул ${response.status}`

      return { ok: false, message }
    }

    return { ok: true }
  } catch {
    return { ok: false, message: 'Сервер не ответил' }
  }
}
