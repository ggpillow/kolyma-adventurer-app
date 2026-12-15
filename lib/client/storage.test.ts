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

/** Временно убирает `window` из глобального объекта — эмулирует серверный рендер. */
function withoutWindow(body: () => void): void {
  const saved = (globalThis as unknown as { window?: unknown }).window
  delete (globalThis as unknown as { window?: unknown }).window
  try {
    body()
  } finally {
    ;(globalThis as unknown as { window: unknown }).window = saved
  }
}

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

    test('элементы без token отбрасываются', () => {
      store.clear()
      store.set(
        'kolyma:seats:ABC12',
        JSON.stringify({ active: 'p1', seats: [{ participantId: 'p1' }] }),
      )
      assertEqual(getSeats('ABC12').length, 0)
    })

    test('элементы без participantId отбрасываются', () => {
      store.clear()
      store.set('kolyma:seats:ABC12', JSON.stringify({ active: 'p1', seats: [{ token: 't1' }] }))
      assertEqual(getSeats('ABC12').length, 0)
    })

    test('примитивные элементы массива отбрасываются', () => {
      store.clear()
      store.set(
        'kolyma:seats:ABC12',
        JSON.stringify({
          active: 'p1',
          seats: [42, null, 'строка', { token: 't', participantId: 'p1' }],
        }),
      )
      const seats = getSeats('ABC12')
      assertEqual(seats.length, 1)
      assertEqual(seats[0]?.participantId, 'p1')
    })

    test('active не строка — трактуется как null', () => {
      store.clear()
      store.set(
        'kolyma:seats:ABC12',
        JSON.stringify({
          active: 42,
          seats: [{ token: 't', participantId: 'p1' }],
        }),
      )
      assertEqual(getSeat('ABC12')?.participantId, 'p1')
    })

    test('active указывает на отсутствующее место — берётся первое', () => {
      store.clear()
      store.set(
        'kolyma:seats:ABC12',
        JSON.stringify({
          active: 'ghost',
          seats: [
            { token: 't1', participantId: 'p1' },
            { token: 't2', participantId: 'p2' },
          ],
        }),
      )
      assertEqual(getSeat('ABC12')?.participantId, 'p1')
    })

    test('восстановление из legacy-ключа', () => {
      store.clear()
      store.set('kolyma:seat:ABC12', JSON.stringify({ token: 't', participantId: 'p1' }))
      const seats = getSeats('ABC12')
      assertEqual(seats.length, 1)
      assertEqual(seats[0]?.token, 't')
    })

    test('legacy без token игнорируется', () => {
      store.clear()
      store.set('kolyma:seat:ABC12', JSON.stringify({ participantId: 'p1' }))
      assertEqual(getSeats('ABC12').length, 0)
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

    test('addSeat без активного делает новое место активным', () => {
      store.clear()
      addSeat('ABC12', { token: 't1', participantId: 'p1' })
      assertEqual(getSeat('ABC12')?.participantId, 'p1')
    })

    test('повторное сохранение того же участника не дублирует', () => {
      store.clear()
      saveSeat('ABC12', { token: 't1', participantId: 'p1' })
      saveSeat('ABC12', { token: 't1', participantId: 'p1' })
      assertEqual(getSeats('ABC12').length, 1)
    })

    test('сохранение того же участника обновляет токен', () => {
      store.clear()
      saveSeat('ABC12', { token: 'old', participantId: 'p1' })
      saveSeat('ABC12', { token: 'new', participantId: 'p1' })
      assertEqual(getSeat('ABC12')?.token, 'new')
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

    test('setActiveSeat возвращает активированное место', () => {
      store.clear()
      saveSeat('ABC12', { token: 't1', participantId: 'p1' })
      addSeat('ABC12', { token: 't2', participantId: 'p2' })
      const seat = setActiveSeat('ABC12', 'p2')
      assertEqual(seat?.token, 't2')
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

    test('clearSeat не затрагивает чужой код', () => {
      store.clear()
      saveSeat('ABC12', { token: 't1', participantId: 'p1' })
      saveSeat('XYZ99', { token: 't2', participantId: 'p2' })
      clearSeat('ABC12')
      assertEqual(getSeats('XYZ99').length, 1)
    })
  })

  suite('вне браузера — не падает', () => {
    test('getSeats возвращает [] без window', () => {
      withoutWindow(() => {
        assertTrue(Array.isArray(getSeats('ABC12')))
        assertEqual(getSeats('ABC12').length, 0)
      })
    })

    test('getSeat возвращает null без window', () => {
      withoutWindow(() => {
        assertEqual(getSeat('ABC12'), null)
      })
    })

    test('saveSeat молча выходит без window', () => {
      withoutWindow(() => {
        saveSeat('ABC12', { token: 't', participantId: 'p1' })
      })
    })

    test('addSeat молча выходит без window', () => {
      withoutWindow(() => {
        addSeat('ABC12', { token: 't', participantId: 'p1' })
      })
    })

    test('setActiveSeat возвращает null без window', () => {
      withoutWindow(() => {
        assertEqual(setActiveSeat('ABC12', 'p1'), null)
      })
    })

    test('clearSeat молча выходит без window', () => {
      withoutWindow(() => {
        clearSeat('ABC12')
      })
    })
  })
})

report()
