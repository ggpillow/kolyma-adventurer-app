import assert from 'node:assert/strict'
import { test } from 'node:test'
import { api } from './api'

test('создание партии отправляет игроков и возвращает список участников', async (t) => {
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

  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async (...[url, init]: Parameters<typeof fetch>) => {
      assert.equal(url, '/api/session')
      assert.equal(init?.method, 'POST')
      assert.equal(new Headers(init?.headers).get('content-type'), 'application/json')
      assert.equal(init?.body, JSON.stringify(request))
      return Response.json(response)
    },
  )

  assert.deepEqual(await api.createSession(request), response)
  assert.equal(fetchMock.mock.callCount(), 1)
})

test('вход нормализует код партии и отправляет выбранного героя', async (t) => {
  const response = {
    code: 'ABCDE',
    participantId: 'participant-2',
    seat: 1,
    token: 'test-token',
  }

  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async (...[url, init]: Parameters<typeof fetch>) => {
      assert.equal(url, '/api/session/ABCDE/join')
      assert.equal(init?.method, 'POST')
      assert.equal(init?.body, JSON.stringify({ name: 'Рогов', heroId: 'hiker' }))
      return Response.json(response)
    },
  )

  assert.deepEqual(await api.joinSession(' abcde ', ' Рогов ', 'hiker'), response)
  assert.equal(fetchMock.mock.callCount(), 1)
})

test('вход передаёт игроку сообщение сервера при конфликте', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ message: 'Этот герой уже занят' }, { status: 409 }),
  )

  await assert.rejects(api.joinSession('ABCDE', 'Рогов', 'hiker'), {
    message: 'Этот герой уже занят',
  })
})

test('клиент отклоняет старый формат успешного ответа создания партии', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      sessionId: 'session-1',
      code: 'ABCDE',
      token: 'test-token',
      participantId: 'participant-1',
    }),
  )

  await assert.rejects(api.createSession({ players: [{ name: 'Айна', heroId: 'fisher' }] }), {
    message: 'Ответ сервера не соответствует ожидаемому формату',
  })
})
