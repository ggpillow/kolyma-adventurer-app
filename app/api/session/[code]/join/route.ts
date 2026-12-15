import { NextResponse } from 'next/server'
import { Prisma } from '@/app/generated/prisma/client'
import { heroByRef, type Hero } from '@/lib/content/characters'
import { generateParticipantToken } from '@/lib/game/codes'
import { resolveCharacterId } from '@/lib/server/characterCatalog'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

const MAX_JOIN_ATTEMPTS = 3

type JoinBody = {
  name: string
  heroId: string
}

type JoinResult =
  | {
      ok: true
      participantId: string
      seat: number
      token: string
    }
  | {
      ok: false
      message: string
      status: number
    }

function parseJoinBody(raw: unknown): JoinBody | null {
  if (typeof raw !== 'object' || raw === null) return null

  const record = raw as Record<string, unknown>

  const name = typeof record.name === 'string' ? record.name.trim() : ''

  const heroId = typeof record.heroId === 'string' ? record.heroId.trim() : ''

  if (!name || !heroId) return null

  return { name, heroId }
}

function nextFreeSeat(takenSeats: number[], maxPlayers: number): number | null {
  const taken = new Set(takenSeats)

  let seat = 0

  while (taken.has(seat)) {
    seat += 1
  }

  return seat < maxPlayers ? seat : null
}

async function joinTransaction(
  tx: Prisma.TransactionClient,
  code: string,
  name: string,
  hero: Hero,
): Promise<JoinResult> {
  const session = await tx.session.findUnique({
    where: { code },
    select: {
      id: true,
      status: true,
      adventure: {
        select: { maxPlayers: true },
      },
      participants: {
        select: { seat: true },
      },
      characters: {
        select: { characterId: true },
      },
    },
  })

  if (!session) {
    return {
      ok: false,
      message: 'артия не найдена',
      status: 404,
    }
  }

  if (session.status !== 'LOBBY') {
    return {
      ok: false,
      message: 'гра уже началась',
      status: 409,
    }
  }

  const takenSeats = session.participants.map((participant) => participant.seat)

  const seat = nextFreeSeat(takenSeats, session.adventure.maxPlayers)

  if (seat === null) {
    return {
      ok: false,
      message: 'ет свободных мест',
      status: 409,
    }
  }

  const characterId = await resolveCharacterId(tx, hero)

  const heroTaken = session.characters.some((character) => character.characterId === characterId)

  if (heroTaken) {
    return {
      ok: false,
      message: 'тот герой уже занят',
      status: 409,
    }
  }

  const token = generateParticipantToken()

  const participant = await tx.participant.create({
    data: {
      sessionId: session.id,
      name,
      seat,
      role: 'PLAYER',
      token,
      lastSeenAt: new Date(),
    },
    select: {
      id: true,
      seat: true,
    },
  })

  await tx.characterState.create({
    data: {
      sessionId: session.id,
      participantId: participant.id,
      characterId,
      health: hero.health,
      energy: hero.energy,
    },
  })

  return {
    ok: true,
    participantId: participant.id,
    seat: participant.seat,
    token,
  }
}

async function joinParty(code: string, name: string, hero: Hero): Promise<JoinResult> {
  for (let attempt = 0; attempt < MAX_JOIN_ATTEMPTS; attempt += 1) {
    try {
      return await prisma.$transaction((tx) => joinTransaction(tx, code, name, hero), {
        isolationLevel: 'Serializable',
      })
    } catch (error: unknown) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
        continue
      }

      throw error
    }
  }

  return {
    ok: false,
    message: 'Состав партии изменился. овторите попытку.',
    status: 409,
  }
}

function handleJoinError(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    return NextResponse.json(
      {
        message: 'есто или герой уже заняты. бновите список.',
      },
      { status: 409 },
    )
  }

  console.error('[session:join]', error)

  return NextResponse.json({ message: 'е удалось войти в партию' }, { status: 500 })
}

export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await params
    const sessionCode = code.trim().toUpperCase()

    const raw = await request.json().catch(() => null)
    const body = parseJoinBody(raw)

    if (!body) {
      return NextResponse.json({ message: 'ведите имя и героя' }, { status: 400 })
    }

    const hero = heroByRef(body.heroId)

    if (!hero) {
      return NextResponse.json({ message: 'ыберите героя' }, { status: 400 })
    }

    const result = await joinParty(sessionCode, body.name, hero)

    if (!result.ok) {
      return NextResponse.json({ message: result.message }, { status: result.status })
    }

    return NextResponse.json({
      code: sessionCode,
      participantId: result.participantId,
      seat: result.seat,
      token: result.token,
    })
  } catch (error: unknown) {
    return handleJoinError(error)
  }
}
