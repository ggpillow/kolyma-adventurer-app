import { z } from 'zod'
import {
  createSessionRequestSchema,
  createSessionResponseSchema,
  joinSessionRequestSchema,
  joinSessionResponseSchema,
  type CreateSessionRequest,
  type CreateSessionResponse,
  type JoinSessionResponse,
} from '../../shared/sessionApi'

export type Adventure = {
  slug: string
  title: string
  description: string | null
  difficulty: number
  minPlayers: number
  maxPlayers: number
  campsiteCount: number
}

export type RecipeView = {
  id: string
  name: string
  description: string | null
  energyCost: number
  ingredients: {
    name: string
    quantity: number
  }[]
  available: boolean
  missing: number
}

export type CharacterView = {
  id: string
  name: string
  role: string | null
  bio: string | null
  maxHealth: number
  maxEnergy: number
  carryingCapacity: number
  skills: string | null
  taken: boolean
}

function normalizeSessionCode(code: string): string {
  return encodeURIComponent(code.trim().toUpperCase())
}

function getErrorMessage(data: unknown): string {
  if (
    typeof data === 'object' &&
    data !== null &&
    'message' in data &&
    typeof data.message === 'string'
  ) {
    return data.message
  }

  return 'Ошибка запроса'
}

function createHeaders(init?: RequestInit): Headers {
  const headers = new Headers(init?.headers)

  if (typeof init?.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  return headers
}

async function readResponse(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    throw new Error(`Сервер вернул некорректный ответ (HTTP ${response.status})`)
  }
}

async function request<T>(path: string, init?: RequestInit, schema?: z.ZodType<T>): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: createHeaders(init),
  })

  const data = await readResponse(response)

  if (!response.ok) {
    throw new Error(getErrorMessage(data))
  }

  if (schema) {
    const result = schema.safeParse(data)

    if (!result.success) {
      throw new Error('Ответ сервера не соответствует ожидаемому формату')
    }

    return result.data
  }

  return data as T
}

async function createSession(body: CreateSessionRequest): Promise<CreateSessionResponse> {
  const input = createSessionRequestSchema.parse(body)

  return request<CreateSessionResponse>(
    '/api/session',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    createSessionResponseSchema,
  )
}

async function joinSession(
  code: string,
  name: string,
  heroId: string,
): Promise<JoinSessionResponse> {
  const input = joinSessionRequestSchema.parse({
    name,
    heroId,
  })

  const sessionCode = normalizeSessionCode(code)

  return request<JoinSessionResponse>(
    `/api/session/${sessionCode}/join`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    joinSessionResponseSchema,
  )
}

function adventures() {
  return request<{ adventures: Adventure[] }>('/api/adventures')
}

function characters(code: string) {
  const sessionCode = normalizeSessionCode(code)

  return request<{ characters: CharacterView[] }>(`/api/session/${sessionCode}/characters`)
}

function recipes(code: string, token: string) {
  const sessionCode = normalizeSessionCode(code)

  return request<{ recipes: RecipeView[] }>(`/api/session/${sessionCode}/recipes`, {
    headers: {
      'x-participant-token': token,
    },
  })
}

export const api = {
  adventures,
  createSession,
  joinSession,
  characters,
  recipes,
}
