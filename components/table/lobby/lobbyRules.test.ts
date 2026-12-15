import {
  suite,
  test,
  assertEqual,
  assertTrue,
  assertFalse,
  assertDeepEqual,
  report,
} from '@/lib/test/runner'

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

/** Подменяет fetch на время одного теста и восстанавливает исходный. */
async function withFetch<T>(replacement: unknown, body: () => Promise<T>): Promise<T> {
  const original = globalThis.fetch
  globalThis.fetch = replacement as typeof fetch
  try {
    return await body()
  } finally {
    globalThis.fetch = original
  }
}

suite('lobbyRules', () => {
  suite('initialSlug — первый доступный сюжет', () => {
    test('возвращает slug первого сюжета', () => {
      assertEqual(initialSlug(), STORIES[0]?.slug ?? '')
    })

    test('возвращает строку даже при отсутствии сюжетов', () => {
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

    test('берёт первого создателя, если их несколько', () => {
      const participants = [
        { id: '1', name: 'Аня', role: 'CREATOR' },
        { id: '2', name: 'Боря', role: 'CREATOR' },
      ] as never
      assertEqual(creatorName(participants), 'Аня')
    })

    test('нет создателя — «Создатель»', () => {
      const participants = [{ id: '1', name: 'Аня', role: 'PLAYER' }] as never
      assertEqual(creatorName(participants), 'Создатель')
    })

    test('пустой список — «Создатель»', () => {
      assertEqual(creatorName([] as never), 'Создатель')
    })

    test('участники не переданы — «Создатель», не падает', () => {
      assertEqual(creatorName(undefined as never), 'Создатель')
    })

    test('участники не массив — «Создатель», не падает', () => {
      assertEqual(creatorName({} as never), 'Создатель')
    })

    test('создатель без имени — «Создатель»', () => {
      const participants = [{ id: '1', role: 'CREATOR' }] as never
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

    test('код с пробелами по краям находит то же место', () => {
      store.clear()
      seedSeat('ABC12', 'p1')
      assertEqual(validateLobby('demo', '  ABC12  '), null)
    })

    test('место без токена — ошибка привязки', () => {
      store.clear()
      store.set(
        'kolyma:seats:ABC12',
        JSON.stringify({ active: 'p1', seats: [{ participantId: 'p1' }] }),
      )
      assertTrue(validateLobby('demo', 'ABC12')?.includes('не привязано') ?? false)
    })

    test('пустой токен — ошибка привязки', () => {
      store.clear()
      store.set(
        'kolyma:seats:ABC12',
        JSON.stringify({ active: 'p1', seats: [{ participantId: 'p1', token: '' }] }),
      )
      assertTrue(validateLobby('demo', 'ABC12')?.includes('не привязано') ?? false)
    })

    test('чужой код — ошибка привязки', () => {
      store.clear()
      seedSeat('XYZ99', 'p1')
      assertTrue(validateLobby('demo', 'ABC12')?.includes('не привязано') ?? false)
    })

    test('slug проверяется раньше места', () => {
      store.clear()
      assertEqual(validateLobby('', 'ABC12'), 'Выберите сюжет')
    })
  })

  suite('STORIES — список сюжетов', () => {
    test('не пустой', () => {
      assertTrue(STORIES.length > 0, 'нет доступных сюжетов')
    })

    test('без сюжетов в статусе wip', () => {
      assertFalse(
        STORIES.some((s) => s.status === 'wip'),
        'в список попал wip',
      )
    })

    test('у каждого сюжета есть непустой slug', () => {
      assertTrue(STORIES.every((s) => typeof s.slug === 'string' && s.slug.length > 0))
    })
  })

  suite('submitLobbyAdventure — отказы сервера', () => {
    test('успех — 200 с телом', async () => {
      await withFetch(
        async () => ({
          ok: true,
          status: 200,
          json: async () => ({ ok: true }),
        }),
        async () => {
          const result = await submitLobbyAdventure('ABC12', 'tok', 'demo')
          assertDeepEqual(result, { ok: true })
        },
      )
    })

    test('сервер вернул 500 с сообщением — сообщение из ответа', async () => {
      await withFetch(
        async () => ({
          ok: false,
          status: 500,
          json: async () => ({ message: 'Упс' }),
        }),
        async () => {
          const result = await submitLobbyAdventure('ABC12', 'tok', 'demo')
          assertFalse(result.ok)
          if (!result.ok) assertEqual(result.message, 'Упс')
        },
      )
    })

    test('сервер вернул 500 без тела — сообщение по статусу', async () => {
      await withFetch(
        async () => ({
          ok: false,
          status: 500,
          json: async () => {
            throw new Error('not json')
          },
        }),
        async () => {
          const result = await submitLobbyAdventure('ABC12', 'tok', 'demo')
          assertFalse(result.ok)
          if (!result.ok) assertEqual(result.message, 'Сервер вернул 500')
        },
      )
    })

    test('сервер вернул 500 с телом без message — сообщение по статусу', async () => {
      await withFetch(
        async () => ({
          ok: false,
          status: 503,
          json: async () => ({ detail: 'внутреннее' }),
        }),
        async () => {
          const result = await submitLobbyAdventure('ABC12', 'tok', 'demo')
          assertFalse(result.ok)
          if (!result.ok) assertEqual(result.message, 'Сервер вернул 503')
        },
      )
    })

    test('сервер вернул 500 с message не строкой — сообщение по статусу', async () => {
      await withFetch(
        async () => ({
          ok: false,
          status: 500,
          json: async () => ({ message: 42 }),
        }),
        async () => {
          const result = await submitLobbyAdventure('ABC12', 'tok', 'demo')
          assertFalse(result.ok)
          if (!result.ok) assertEqual(result.message, 'Сервер вернул 500')
        },
      )
    })

    test('fetch бросает (обрыв сети) — «Сервер не ответил»', async () => {
      await withFetch(
        async () => {
          throw new Error('offline')
        },
        async () => {
          const result = await submitLobbyAdventure('ABC12', 'tok', 'demo')
          assertFalse(result.ok)
          if (!result.ok) assertEqual(result.message, 'Сервер не ответил')
        },
      )
    })

    test('код с пробелами по краям нормализуется в URL', async () => {
      const urls: string[] = []
      await withFetch(
        async (url: string) => {
          urls.push(url)
          return { ok: true, status: 200, json: async () => ({ ok: true }) }
        },
        async () => {
          await submitLobbyAdventure('  ABC12  ', 'tok', 'demo')
        },
      )
      assertEqual(urls[0], '/api/session/ABC12/adventure')
    })
  })
})

report()
