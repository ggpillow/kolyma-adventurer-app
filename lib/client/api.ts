const base = ""

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const message = (data as { message?: string }).message ?? "Ошибка запроса"
    throw new Error(message)
  }

  return data as T
}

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
  ingredients: { name: string; quantity: number }[]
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

export const api = {
  adventures: () => request<{ adventures: Adventure[] }>("/api/adventures"),

  createSession: (body: { adventureSlug: string; participantName: string }) =>
    request<{ sessionId: string; code: string; token: string; participantId: string }>(
      "/api/session",
      { method: "POST", body: JSON.stringify(body) },
    ),

  joinSession: (code: string, name: string) =>
    request<{ participantId: string; seat: number; token: string }>(
      `/api/session/${code}/join`,
      { method: "POST", body: JSON.stringify({ name }) },
    ),

  characters: (code: string) =>
    request<{ characters: CharacterView[] }>(`/api/session/${code}/characters`),

  recipes: (code: string, token: string) =>
    request<{ recipes: RecipeView[] }>(`/api/session/${code}/recipes`, {
      headers: { "x-participant-token": token },
    }),
}