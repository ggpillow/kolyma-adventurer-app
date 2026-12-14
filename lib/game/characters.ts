import { prisma } from '../prisma'
import { GameError } from './errors'

export async function takeCharacter(input: {
  sessionCode: string
  participantId: string
  characterId: string
}) {
  const participant = await prisma.participant.findUnique({
    where: { id: input.participantId },
    include: { session: true },
  })

  if (!participant || participant.session.code !== input.sessionCode.toUpperCase()) {
    throw new GameError('NOT_A_PARTICIPANT', 'Участник не найден', 404)
  }

  const character = await prisma.character.findUnique({
    where: { id: input.characterId },
  })

  if (!character) {
    throw new GameError('CHARACTER_NOT_FOUND', 'Персонаж не найден', 404)
  }

  const taken = await prisma.characterState.findUnique({
    where: {
      sessionId_characterId: {
        sessionId: participant.sessionId,
        characterId: input.characterId,
      },
    },
  })

  if (taken) {
    throw new GameError('CHARACTER_TAKEN', 'Этого персонажа уже взяли', 409)
  }

  return prisma.characterState.create({
    data: {
      sessionId: participant.sessionId,
      participantId: participant.id,
      characterId: character.id,
      health: character.maxHealth,
      energy: character.maxEnergy,
    },
    include: { character: true },
  })
}

export async function releaseCharacter(input: {
  sessionCode: string
  participantId: string
  characterStateId: string
}) {
  const state = await prisma.characterState.findUnique({
    where: { id: input.characterStateId },
    include: { session: true },
  })

  if (!state || state.session.code !== input.sessionCode.toUpperCase()) {
    throw new GameError('CHARACTER_NOT_FOUND', 'Персонаж не найден', 404)
  }

  if (state.participantId !== input.participantId) {
    throw new GameError('NOT_A_PARTICIPANT', 'Это не ваш персонаж', 403)
  }

  await prisma.inventoryCard.deleteMany({
    where: { sessionId: state.sessionId, participantId: state.participantId, consumed: false },
  })

  return prisma.characterState.delete({ where: { id: state.id } })
}

export async function listCharacters(sessionCode: string) {
  const session = await prisma.session.findUnique({
    where: { code: sessionCode.toUpperCase() },
    include: { characters: true },
  })

  if (!session) {
    throw new GameError('SESSION_NOT_FOUND', 'Партия не найдена', 404)
  }

  const takenIds = new Set(session.characters.map((state) => state.characterId))
  const characters = await prisma.character.findMany({ orderBy: { name: 'asc' } })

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
