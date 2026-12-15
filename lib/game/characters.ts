import { Prisma } from '../../app/generated/prisma/client'
import { prisma } from '../prisma'
import { GameError } from './errors'

type TakeCharacterInput = {
  sessionCode: string
  participantId: string
  characterId: string
}

type ReleaseCharacterInput = {
  sessionCode: string
  participantId: string
  characterStateId: string
}

async function loadParticipant(input: TakeCharacterInput) {
  const participant = await prisma.participant.findUnique({
    where: { id: input.participantId },
    include: { session: true },
  })

  if (!participant || participant.session.code !== input.sessionCode.toUpperCase()) {
    throw new GameError('NOT_A_PARTICIPANT', 'частник не найден', 404)
  }

  return participant
}

export async function takeCharacter(input: TakeCharacterInput) {
  const participant = await loadParticipant(input)

  const character = await prisma.character.findUnique({
    where: { id: input.characterId },
  })

  if (!character) {
    throw new GameError('CHARACTER_NOT_FOUND', 'ерсонаж не найден', 404)
  }

  try {
    return await prisma.characterState.create({
      data: {
        sessionId: participant.sessionId,
        participantId: participant.id,
        characterId: character.id,
        health: character.maxHealth,
        energy: character.maxEnergy,
      },
      include: { character: true },
    })
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new GameError('CHARACTER_TAKEN', 'того персонажа уже взяли', 409)
    }

    throw error
  }
}

async function loadOwnedCharacter(tx: Prisma.TransactionClient, input: ReleaseCharacterInput) {
  const state = await tx.characterState.findUnique({
    where: { id: input.characterStateId },
    include: { session: true },
  })

  if (!state || state.session.code !== input.sessionCode.toUpperCase()) {
    throw new GameError('CHARACTER_NOT_FOUND', 'ерсонаж не найден', 404)
  }

  if (state.participantId !== input.participantId) {
    throw new GameError('NOT_A_PARTICIPANT', 'то не ваш персонаж', 403)
  }

  return state
}

/**
 * нвентарь принадлежит участнику.
 * ри наличии других героев его карты сохраняются.
 */
export async function releaseCharacter(input: ReleaseCharacterInput) {
  return prisma.$transaction(
    async (tx) => {
      const state = await loadOwnedCharacter(tx, input)

      const deleted = await tx.characterState.delete({
        where: { id: state.id },
      })

      const remainingCharacter = await tx.characterState.findFirst({
        where: {
          sessionId: state.sessionId,
          participantId: state.participantId,
        },
        select: { id: true },
      })

      if (!remainingCharacter) {
        await tx.inventoryCard.deleteMany({
          where: {
            sessionId: state.sessionId,
            participantId: state.participantId,
            consumed: false,
          },
        })
      }

      return deleted
    },
    { isolationLevel: 'Serializable' },
  )
}

export async function listCharacters(sessionCode: string) {
  const session = await prisma.session.findUnique({
    where: { code: sessionCode.toUpperCase() },
    select: {
      characters: {
        select: { characterId: true },
      },
    },
  })

  if (!session) {
    throw new GameError('SESSION_NOT_FOUND', 'артия не найдена', 404)
  }

  const takenIds = new Set(session.characters.map((state) => state.characterId))

  const characters = await prisma.character.findMany({
    orderBy: { name: 'asc' },
  })

  return characters.map((character) => ({
    id: character.id,
    name: character.name,
    role: character.role,
    bio: character.bio,
    maxHealth: character.maxHealth,
    maxEnergy: character.maxEnergy,
    carryingCapacity: character.carryingCapacity,
    skills: character.skills,
    taken: takenIds.has(character.id),
  }))
}
