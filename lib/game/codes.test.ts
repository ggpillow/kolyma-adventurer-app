import { generateParticipantToken, generateSessionCode } from './codes'
import { assertEqual, assertTrue, report, suite, test } from '../test/runner'

const CODE_PATTERN = /^[A-HJKMNP-Z2-9]{5}$/
const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

suite('codes', () => {
  suite('generateSessionCode', () => {
    test('Возвращает код длиной 5 символов', () => {
      assertEqual(generateSessionCode().length, 5)
    })

    test('Использует только допустимый алфавит', () => {
      for (let attempt = 0; attempt < 200; attempt += 1) {
        const code = generateSessionCode()

        assertTrue(CODE_PATTERN.test(code), `Код "${code}" не соответствует ожидаемому формату`)
      }
    })

    test('Не содержит визуально похожих символов 0, O, 1, I, L', () => {
      const forbidden = ['0', 'O', '1', 'I', 'L']

      for (let attempt = 0; attempt < 200; attempt += 1) {
        const code = generateSessionCode()

        for (const char of forbidden) {
          assertTrue(!code.includes(char), `Код "${code}" содержит символ "${char}"`)
        }
      }
    })
  })

  suite('generateParticipantToken', () => {
    test('Соответствует формату UUID v4', () => {
      const token = generateParticipantToken()

      assertTrue(UUID_V4_PATTERN.test(token), `"${token}" не является UUID v4`)
    })

    test('Возвращает строку из 36 символов', () => {
      assertEqual(generateParticipantToken().length, 36)
    })
  })
})

report().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
