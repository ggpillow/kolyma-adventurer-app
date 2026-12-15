import { api } from './api'
import { assertDeepEqual, assertEqual, report, suite, test } from '../test/runner'

type CapturedRequest = {
  url: string
  method: string | undefined
  contentType: string | null
  body: string | undefined
}

function captureFetch(response: () => Response): {
  request: () => CapturedRequest
  restore: () => void
} {
  const originalFetch = globalThis.fetch
  let captured: CapturedRequest = {
    url: '',
    method: undefined,
    contentType: null,
    body: undefined,
  }

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers)

    captured = {
      url: String(input),
      method: init?.method,
      contentType: headers.get('content-type'),
      body: typeof init?.body === 'string' ? init.body : undefined,
    }

    return response()
  }) as typeof fetch

  return {
    request: () => captured,
    restore: () => {
      globalThis.fetch = originalFetch
    },
  }
}

suite('client/api', () => {
  suite('createSession', () => {
    test('Отправляет игроков и возвращает список участников', async () => {
      const request = { players: [{ name: 'Айна', heroId: 'fisher' }] }
      const response = {
        code: 'ABCDE',
        participants: [
          {
            participantId: 'participant-1',
            seat: 0,
            name: 'Айна',
            token: 'test-token',
            role: 'CREATOR',
          },
        ],
      }

      const mock = captureFetch(() => Response.json(response))

      try {
        assertDeepEqual(await api.createSession(request), response)

        const captured = mock.request()

        assertEqual(captured.url, '/api/session')
        assertEqual(captured.method, 'POST')
        assertEqual(captured.contentType, 'application/json')
        assertEqual(captured.body, JSON.stringify(request))
      } finally {
        mock.restore()
      }
    })

    test('Отклоняет старый формат успешного ответа', async () => {
      const mock = captureFetch(() =>
        Response.json({
          sessionId: 'session-1',
          code: 'ABCDE',
          token: 'test-token',
          participantId: 'participant-1',
        }),
      )

      try {
        let failed = false

        try {
          await api.createSession({ players: [{ name: 'Айна', heroId: 'fisher' }] })
        } catch (error) {
          failed = true

          assertEqual(
            error instanceof Error ? error.message : '',
            'Ответ сервера не соответствует ожидаемому формату',
          )
        }

        assertEqual(failed, true, 'Клиент принял устаревший ответ')
      } finally {
        mock.restore()
      }
    })
  })

  suite('joinSession', () => {
    test('Нормализует код партии и отправляет выбранного героя', async () => {
      const response = {
        code: 'ABCDE',
        participantId: 'participant-2',
        seat: 1,
        token: 'test-token',
      }

      const mock = captureFetch(() => Response.json(response))

      try {
        assertDeepEqual(await api.joinSession(' abcde ', ' Рогов ', 'hiker'), response)

        const captured = mock.request()

        assertEqual(captured.url, '/api/session/ABCDE/join')
        assertEqual(captured.method, 'POST')
        assertEqual(captured.body, JSON.stringify({ name: 'Рогов', heroId: 'hiker' }))
      } finally {
        mock.restore()
      }
    })

    test('Передаёт игроку сообщение сервера при конфликте', async () => {
      const mock = captureFetch(() =>
        Response.json({ message: 'Этот герой уже занят' }, { status: 409 }),
      )

      try {
        let failed = false

        try {
          await api.joinSession('ABCDE', 'Рогов', 'hiker')
        } catch (error) {
          failed = true

          assertEqual(error instanceof Error ? error.message : '', 'Этот герой уже занят')
        }

        assertEqual(failed, true, 'Клиент не поднял ошибку на ответе 409')
      } finally {
        mock.restore()
      }
    })
  })
})

report().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
