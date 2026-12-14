/**
 * Тесты `seats.ts` — первый пользователь модуля.
 *
 * Секрет модуля (слайд 14): представление структуры. Наружу — всегда
 * `SeatInput[]`, каким бы ни был вход (массив, одиночный объект, null).
 * Тест проверяет именно это: три формы входа дают одну форму выхода.
 */

import { collectSeats } from './seats'
import { suite, test, assertEqual, report } from '../test/runner'

suite('seats', () => {
  test('массив игроков — столько же мест', () => {
    const seats = collectSeats({ players: [{ heroId: 'convict' }, { heroId: 'policeman' }] })
    assertEqual(seats.length, 2)
    assertEqual(seats[0]?.heroId, 'convict')
    assertEqual(seats[1]?.heroId, 'policeman')
  })

  test('одиночный heroId — одно место с именем по умолчанию', () => {
    const seats = collectSeats({ heroId: 'fisher' })
    assertEqual(seats.length, 1)
    assertEqual(seats[0]?.name, 'Игрок 1')
  })

  test('null — ноль мест, без исключения', () => {
    assertEqual(collectSeats(null).length, 0)
  })
})

report()
