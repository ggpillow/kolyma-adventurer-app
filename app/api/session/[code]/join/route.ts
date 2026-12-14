import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { heroByRef } from '@/lib/content/characters'

export const dynamic = 'force-dynamic'

type JoinBody = {
  name: string
  heroId: string
}

function parseJoinBody(raw: unknown): JoinBody | null {
  if (typeof raw !== 'object' || raw === null) return null

  const record = raw as Record<string, unknown>
  const name = typeof record.name === 'string' ? record.name.trim() : ''
  const heroId = typeof record.heroId === 'string' ? record.heroId : ''

  if (!name || !heroId) return null
  return { name, heroId }
}

async function loadJoinableSession(code: string): Promise<
  | {
      ok: true
      session: {
        id: string
        status: string
        maxPlayers: number
        takenSeats: number[]
        takenHeroes: string[]
      }
    }
  | { ok: false; response: NextResponse }
> {
  const session = await prisma.session.findUnique({
    where: { code: code.toUpperCase() },
    select: {
      id: true,
      status: true,
      adventure: { select: { maxPlayers: true } },
      participants: { select: { seat: true } },
      characters: { select: { characterId: true } },
    },
  })

  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ message: 'Партия не найдена' }, { status: 404 }),
    }
  }
  if (session.status !== 'LOBBY') {
    return {
      ok: false,
      response: NextResponse.json({ message: 'Игра уже началась' }, { status: 409 }),
    }
  }

  return {
    ok: true,
    session: {
      id: session.id,
      status: session.status,
      maxPlayers: session.adventure.maxPlayers,
      takenSeats: session.participants.map((p) => p.seat),
      takenHeroes: session.characters.map((c) => c.characterId),
    },
  }
}

function assertHeroFree(takenHeroes: string[], heroId: string): NextResponse | null {
  if (takenHeroes.includes(heroId)) {
    return NextResponse.json({ message: 'Этот герой уже занят' }, { status: 409 })
  }
  return null
}

function nextFreeSeat(takenSeats: number[], maxPlayers: number): number | null {
  const taken = new Set(takenSeats)
  let seat = 0
  while (taken.has(seat)) seat += 1
  return seat < maxPlayers ? seat : null
}

export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const raw = await request.json().catch(() => null)
  const body = parseJoinBody(raw)

  if (!body) {
    return NextResponse.json({ message: 'Введите имя и героя' }, { status: 400 })
  }

  const hero = heroByRef(body.heroId)
  if (!hero) {
    return NextResponse.json({ message: 'Выберите героя' }, { status: 400 })
  }

  const loaded = await loadJoinableSession(code)
  if (!loaded.ok) return loaded.response

  const heroConflict = assertHeroFree(loaded.session.takenHeroes, hero.id)
  if (heroConflict) return heroConflict

  const seat = nextFreeSeat(loaded.session.takenSeats, loaded.session.maxPlayers)
  if (seat === null) {
    return NextResponse.json({ message: 'Нет свободных мест' }, { status: 409 })
  }

  const token = randomUUID()

  const participant = await prisma.participant.create({
    data: {
      sessionId: loaded.session.id,
      name: body.name,
      seat,
      token,
      lastSeenAt: new Date(),
    },
    select: { id: true, seat: true },
  })

  await prisma.characterState.create({
    data: {
      sessionId: loaded.session.id,
      participantId: participant.id,
      characterId: hero.id,
      health: hero.health,
      energy: hero.energy,
    },
  })

  return NextResponse.json({
    code: code.toUpperCase(),
    participantId: participant.id,
    seat: participant.seat,
    token,
  })
}
