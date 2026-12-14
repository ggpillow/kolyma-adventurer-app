/**
 * Тесты `storage.ts` — повреждённые данные не ломают приложение.
 *
 * Секрет модуля: формат ключа и структура `{active, seats}`.
 * Тест подменяет `window.localStorage` в памяти.
 */

import { suite, test, assertEqual, assertTrue, assertFalse, report } from '@/lib/test/runner'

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

import { getSeat, getSeats, saveSeat, addSeat, clearSeat, setActiveSeat } from './storage'

suite('storage', () => {
  suite('пустое хранилище', () => {
    test('нет мест — пустой массив', () => {
      store.clear()
      assertEqual(getSeats('ABC12').length, 0)
    })

    test('getSeat без места — null, не исключение', () => {
      store.clear()
      assertEqual(getSeat('ABC12'), null)
    })
  })

  suite('повреждённые данные — не падают', () => {
    test('битый JSON трактуется как «мест нет»', () => {
      store.clear()
      store.set('kolyma:seats:ABC12', '{не json}')
      assertEqual(getSeats('ABC12').length, 0)
    })

    test('JSON без поля seats игнорируется', () => {
      store.clear()
      store.set('kolyma:seats:ABC12', JSON.stringify({ active: 'p1' }))
      assertEqual(getSeats('ABC12').length, 0)
    })

    test('seats — не массив → пусто', () => {
      store.clear()
      store.set('kolyma:seats:ABC12', JSON.stringify({ active: null, seats: 'nope' }))
      assertEqual(getSeats('ABC12').length, 0)
    })

    test('восстановление из legacy-ключа', () => {
      store.clear()
      store.set('kolyma:seat:ABC12', JSON.stringify({ token: 't', participantId: 'p1' }))
      const seats = getSeats('ABC12')
      assertEqual(seats.length, 1)
      assertEqual(seats[0]?.token, 't')
    })
  })

  suite('код нормализуется', () => {
    test('сохранение под «abc12» — чтение под «ABC12» находит', () => {
      store.clear()
      saveSeat('abc12', { token: 't', participantId: 'p1' })
      assertEqual(getSeat('ABC12')?.token, 't')
    })

    test('пробелы по краям не мешают', () => {
      store.clear()
      saveSeat('  abc12  ', { token: 't', participantId: 'p1' })
      assertEqual(getSeat('ABC12')?.token, 't')
    })
  })

  suite('несколько мест на устройстве', () => {
    test('active — то место, что сохранили последним через saveSeat', () => {
      store.clear()
      saveSeat('ABC12', { token: 't1', participantId: 'p1' })
      saveSeat('ABC12', { token: 't2', participantId: 'p2' })
      assertEqual(getSeat('ABC12')?.participantId, 'p2')
    })

    test('addSeat не меняет активное место', () => {
      store.clear()
      saveSeat('ABC12', { token: 't1', participantId: 'p1' })
      addSeat('ABC12', { token: 't2', participantId: 'p2' })
      assertEqual(getSeats('ABC12').length, 2)
      assertEqual(getSeat('ABC12')?.participantId, 'p1')
    })

    test('повторное сохранение того же участника не дублирует', () => {
      store.clear()
      saveSeat('ABC12', { token: 't1', participantId: 'p1' })
      saveSeat('ABC12', { token: 't1', participantId: 'p1' })
      assertEqual(getSeats('ABC12').length, 1)
    })
  })

  suite('переключение и очистка', () => {
    test('setActiveSeat меняет активного', () => {
      store.clear()
      saveSeat('ABC12', { token: 't1', participantId: 'p1' })
      addSeat('ABC12', { token: 't2', participantId: 'p2' })
      setActiveSeat('ABC12', 'p2')
      assertEqual(getSeat('ABC12')?.participantId, 'p2')
    })

    test('setActiveSeat с несуществующим id — null, состояние не меняется', () => {
      store.clear()
      saveSeat('ABC12', { token: 't1', participantId: 'p1' })
      assertEqual(setActiveSeat('ABC12', 'nope'), null)
      assertEqual(getSeat('ABC12')?.participantId, 'p1')
    })

    test('clearSeat удаляет и новый, и legacy ключ', () => {
      store.clear()
      saveSeat('ABC12', { token: 't1', participantId: 'p1' })
      store.set('kolyma:seat:ABC12', JSON.stringify({ token: 't', participantId: 'p' }))
      clearSeat('ABC12')
      assertFalse(store.has('kolyma:seats:ABC12'))
      assertFalse(store.has('kolyma:seat:ABC12'))
    })
  })

  suite('вне браузера — не падает', () => {
    test('getSeats возвращает [] без window', () => {
      const saved = (globalThis as unknown as { window?: unknown }).window
      delete (globalThis as unknown as { window?: unknown }).window
      try {
        assertTrue(Array.isArray(getSeats('ABC12')))
      } finally {
        ;(globalThis as unknown as { window: unknown }).window = saved
      }
    })
  })
})

report()
