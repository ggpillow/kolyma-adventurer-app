import { Prisma } from '../../app/generated/prisma/client'
import { generateParticipantToken, generateSessionCode } from '../game/codes'
import type { Hero } from '../content/characters'
import { prisma } from '../prisma'
import { resolveCharacterId } from './characterCatalog'

const MAX_CODE_ATTEMPTS = 10

export type PartySeat = {
  name: string
  hero: Hero
}

function buildParticipant(seat: PartySeat, index: number) {
  return {
    name: seat.name,
    seat: index,
    token: generateParticipantToken(),
    role: index === 0 ? ('CREATOR' as const) : ('PLAYER' as const),
  }
}

async function saveParty(adventureId: string, seats: PartySeat[], code: string) {
  return prisma.$transaction(async (tx) => {
    const session = await tx.session.create({
      data: {
        code,
        adventureId,
        participants: {
          create: seats.map(buildParticipant),
        },
      },
      select: {
        id: true,
        code: true,
        participants: {
          select: {
            id: true,
            name: true,
            seat: true,
            token: true,
            role: true,
          },
          orderBy: { seat: 'asc' },
        },
      },
    })

    for (const [index, seat] of seats.entries()) {
      const participant = session.participants[index]

      if (!participant) {
        throw new Error('е найден участник для выбранного героя')
      }

      const characterId = await resolveCharacterId(tx, seat.hero)

      await tx.characterState.create({
        data: {
          sessionId: session.id,
          participantId: participant.id,
          characterId,
          health: seat.hero.health,
          energy: seat.hero.energy,
        },
      })
    }

    return session
  })
}

function isCodeConflict(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
    return false
  }

  if (error.code !== 'P2002') return false

  const target = error.meta?.target

  if (Array.isArray(target)) {
    return target.includes('code')
  }

  return typeof target === 'string' && target.includes('Session_code')
}

export async function createParty(adventureId: string, seats: PartySeat[]) {
  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
    const code = generateSessionCode()

    const existing = await prisma.session.findUnique({
      where: { code },
      select: { id: true },
    })

    if (existing) continue

    try {
      return await saveParty(adventureId, seats, code)
    } catch (error: unknown) {
      if (!isCodeConflict(error)) throw error
    }
  }

  throw new Error('е удалось подобрать уникальный код партии')
}
