/**
 * Тесты `codes.ts` — первый пользователь модуля.
 *
 * Секрет модуля (слайд 14): формат идентификатора. Наружу — только строка;
 * как она собрана (алфавит, длина) — дело модуля. Тест фиксирует контракт,
 * а не реализацию: он не знает про Math.random, он знает про «без 0/O/1/I/L».
 */

import { generateSessionCode, generateParticipantToken } from './codes'
import { suite, test, assertEqual, assertTrue, assertFalse, report } from '../test/runner'

suite('codes', () => {
  suite('generateSessionCode', () => {
    test('длина — 5 символов', () => {
      assertEqual(generateSessionCode().length, 5, 'длина кода')
    })

    test('только символы из алфавита — без 0, O, 1, I, L', () => {
      const forbidden = ['0', 'O', '1', 'I', 'L']
      for (let attempt = 0; attempt < 200; attempt += 1) {
        const code = generateSessionCode()
        for (const char of forbidden) {
          assertFalse(code.includes(char), `код "${code}" содержит запрещённый символ "${char}"`)
        }
      }
    })

    test('два вызова дают разные значения', () => {
      const first = generateSessionCode()
      const second = generateSessionCode()
      assertTrue(first !== second, `два вызова вернули одинаковый код "${first}"`)
    })
  })

  suite('generateParticipantToken', () => {
    test('формат UUID v4 — 36 символов с дефисами', () => {
      const token = generateParticipantToken()
      assertEqual(token.length, 36, 'длина токена')
      assertEqual(token.split('-').length, 5, 'пять групп через дефис')
    })

    test('два вызова дают разные значения', () => {
      assertTrue(generateParticipantToken() !== generateParticipantToken(), 'токены повторились')
    })
  })
})

report()
