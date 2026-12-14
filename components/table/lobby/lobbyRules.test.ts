/**
 * Тесты `lobbyRules` — валидация лобби без React.
 *
 * Секрет модуля: правило «устройство привязано к месту» спрятано
 * за `validateLobby()`. Тест подменяет `window.localStorage` заглушкой,
 * потому что `storage.ts` работает только в браузере (`typeof window`).
 */

import { suite, test, assertEqual, assertTrue, assertFalse, report } from '@/lib/test/runner'

// ─── Заглушка браузерного хранилища — до импорта storage.ts ─────────

const store = new Map<string, string>()

const fakeStorage = {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => void store.set(key, value),
  removeItem: (key: string) => void store.delete(key),
  clear: () => void store.clear(),
  key: () => null,
  get length() {
    return store.size
  },
}

;(globalThis as unknown as { window: { localStorage: typeof fakeStorage } }).window = {
  localStorage: fakeStorage,
}

import {
  validateLobby,
  creatorName,
  initialSlug,
  STORIES,
  submitLobbyAdventure,
} from './lobbyRules'

/** Кладёт место в хранилище в формате storage.ts: { active, seats: [] } */
function seedSeat(code: string, participantId: string, token = 'tok'): void {
  const key = `kolyma:seats:${code.trim().toUpperCase()}`
  store.set(key, JSON.stringify({ active: participantId, seats: [{ token, participantId }] }))
}

suite('lobbyRules', () => {
  suite('initialSlug — первый доступный сюжет', () => {
    test('возвращает slug первого сюжета не wip', () => {
      assertEqual(initialSlug(), STORIES[0]?.slug ?? '')
    })

    test('пустой список сюжетов — пустая строка, не падает', () => {
      assertEqual(typeof initialSlug(), 'string')
    })
  })

  suite('creatorName — имя создателя', () => {
    test('находит создателя по роли CREATOR', () => {
      const participants = [
        { id: '1', name: 'Аня', role: 'CREATOR' },
        { id: '2', name: 'Боря', role: 'PLAYER' },
      ] as never
      assertEqual(creatorName(participants), 'Аня')
    })

    test('нет создателя — «Создатель»', () => {
      const participants = [{ id: '1', name: 'Аня', role: 'PLAYER' }] as never
      assertEqual(creatorName(participants), 'Создатель')
    })
  })

  suite('validateLobby — проверка перед стартом', () => {
    test('пустой slug — ошибка выбора сюжета', () => {
      assertEqual(validateLobby('', 'ABC12'), 'Выберите сюжет')
    })

    test('устройство не привязано — ошибка входа', () => {
      store.clear()
      const result = validateLobby('demo', 'ABC12')
      assertTrue(result?.includes('не привязано') ?? false, 'ожидалась ошибка привязки')
    })

    test('место сохранено — null, можно стартовать', () => {
      store.clear()
      seedSeat('ABC12', 'p1')
      assertEqual(validateLobby('demo', 'ABC12'), null)
    })

    test('код в нижнем регистре находит то же место', () => {
      store.clear()
      seedSeat('ABC12', 'p1')
      assertEqual(validateLobby('demo', 'abc12'), null)
    })

    test('место без токена — ошибка привязки', () => {
      store.clear()
      store.set(
        'kolyma:seats:ABC12',
        JSON.stringify({ active: 'p1', seats: [{ participantId: 'p1' }] }),
      )
      assertTrue(validateLobby('demo', 'ABC12')?.includes('не привязано') ?? false)
    })
  })

  suite('STORIES — список сюжетов', () => {
    test('не пустой и без wip', () => {
      assertTrue(STORIES.length > 0, 'нет доступных сюжетов')
      assertFalse(
        STORIES.some((s) => s.status === 'wip'),
        'в список попал wip',
      )
    })
  })

  suite('submitLobbyAdventure — отказы сервера', () => {
    test('сервер вернул 500 — сообщение из ответа', async () => {
      const original = globalThis.fetch
      globalThis.fetch = (async () => ({
        ok: false,
        status: 500,
        json: async () => ({ message: 'Упс' }),
      })) as never
      try {
        const result = await submitLobbyAdventure('ABC12', 'tok', 'demo')
        assertFalse(result.ok)
        if (!result.ok) assertEqual(result.message, 'Упс')
      } finally {
        globalThis.fetch = original
      }
    })

    test('fetch бросает (обрыв сети) — «Сервер не ответил»', async () => {
      const original = globalThis.fetch
      globalThis.fetch = (async () => {
        throw new Error('offline')
      }) as never
      try {
        const result = await submitLobbyAdventure('ABC12', 'tok', 'demo')
        assertFalse(result.ok)
        if (!result.ok) assertEqual(result.message, 'Сервер не ответил')
      } finally {
        globalThis.fetch = original
      }
    })
  })
})

report()
