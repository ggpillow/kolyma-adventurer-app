import {
  createSessionRequestSchema,
  createSessionResponseSchema,
  joinSessionRequestSchema,
  joinSessionResponseSchema,
} from './sessionApi'
import { assertDeepEqual, assertEqual, report, suite, test } from '../lib/test/runner'

suite('sessionApi', () => {
  suite('createSessionRequestSchema', () => {
    test('Принимает список игроков и убирает пробелы', () => {
      const request = createSessionRequestSchema.parse({
        players: [
          { name: '  Айна  ', heroId: ' fisher ' },
          { name: 'Рогов', heroId: 'hiker' },
        ],
      })

      assertDeepEqual(request, {
        players: [
          { name: 'Айна', heroId: 'fisher' },
          { name: 'Рогов', heroId: 'hiker' },
        ],
      })
    })

    test('Отклоняет пустой список игроков', () => {
      assertEqual(createSessionRequestSchema.safeParse({ players: [] }).success, false)
    })

    test('Отклоняет игрока без героя', () => {
      assertEqual(
        createSessionRequestSchema.safeParse({ players: [{ name: 'Айна' }] }).success,
        false,
      )
    })

    test('Отклоняет игрока с пустым именем', () => {
      assertEqual(
        createSessionRequestSchema.safeParse({
          players: [{ name: '   ', heroId: 'fisher' }],
        }).success,
        false,
      )
    })
  })

  suite('createSessionResponseSchema', () => {
    const participant = {
      participantId: 'participant-1',
      seat: 0,
      name: 'Айна',
      token: 'test-token',
      role: 'CREATOR',
    }

    test('Принимает участников с допустимыми ролями', () => {
      assertEqual(
        createSessionResponseSchema.safeParse({
          code: 'ABCDE',
          participants: [participant],
        }).success,
        true,
      )
    })

    test('Отклоняет неизвестную роль', () => {
      assertEqual(
        createSessionResponseSchema.safeParse({
          code: 'ABCDE',
          participants: [{ ...participant, role: 'UNKNOWN' }],
        }).success,
        false,
      )
    })

    test('Отклоняет отрицательный номер места', () => {
      assertEqual(
        createSessionResponseSchema.safeParse({
          code: 'ABCDE',
          participants: [{ ...participant, seat: -1 }],
        }).success,
        false,
      )
    })
  })

  suite('joinSessionRequestSchema', () => {
    test('Требует имя и героя', () => {
      assertEqual(joinSessionRequestSchema.safeParse({ name: 'Айна' }).success, false)
    })

    test('Отклоняет имя из одних пробелов', () => {
      assertEqual(
        joinSessionRequestSchema.safeParse({ name: '  ', heroId: 'fisher' }).success,
        false,
      )
    })

    test('Убирает пробелы вокруг имени и героя', () => {
      assertDeepEqual(joinSessionRequestSchema.parse({ name: ' Айна ', heroId: ' fisher ' }), {
        name: 'Айна',
        heroId: 'fisher',
      })
    })
  })

  suite('joinSessionResponseSchema', () => {
    const participant = { participantId: 'participant-2', seat: 1, token: 'test-token' }

    test('Принимает код партии и неотрицательное место', () => {
      assertEqual(
        joinSessionResponseSchema.safeParse({ code: 'ABCDE', ...participant }).success,
        true,
      )
    })

    test('Отклоняет ответ без кода партии', () => {
      assertEqual(joinSessionResponseSchema.safeParse(participant).success, false)
    })

    test('Отклоняет отрицательный номер места', () => {
      assertEqual(
        joinSessionResponseSchema.safeParse({ code: 'ABCDE', ...participant, seat: -1 }).success,
        false,
      )
    })

    test('Отклоняет дробный номер места', () => {
      assertEqual(
        joinSessionResponseSchema.safeParse({ code: 'ABCDE', ...participant, seat: 1.5 }).success,
        false,
      )
    })
  })
})

report().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
