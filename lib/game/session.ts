import { prisma } from '../prisma'
import { generateParticipantToken, generateSessionCode } from './codes'
import { GameError } from './errors'

const MAX_CODE_ATTEMPTS = 10

export async function createSession(input: { adventureSlug: string; participantName: string }) {
  const adventure = await prisma.adventure.findUnique({
    where: { slug: input.adventureSlug },
  })

  if (!adventure) {
    throw new GameError('SESSION_NOT_FOUND', 'Приключение не найдено', 404)
  }

  const name = input.participantName.trim()
  if (name.length === 0) {
    throw new GameError('INVALID_INPUT', 'Имя не может быть пустым', 422)
  }

  const code = await generateUniqueCode()
  const token = generateParticipantToken()

  const session = await prisma.session.create({
    data: {
      code,
      adventureId: adventure.id,
      leaderSeat: 0,
      participants: {
        create: {
          name,
          seat: 0,
          role: 'CREATOR',
          token,
          connected: true,
        },
      },
    },
    include: { participants: true },
  })

  return { session, token, code, participantId: session.participants[0].id }
}

async function generateUniqueCode(): Promise<string> {
  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
    const code = generateSessionCode()
    const existing = await prisma.session.findUnique({ where: { code } })
    if (!existing) return code
  }

  throw new GameError('INVALID_INPUT', 'Не удалось создать код партии', 500)
}

export async function joinSession(input: { code: string; name: string }) {
  const session = await prisma.session.findUnique({
    where: { code: input.code.toUpperCase() },
    include: { participants: true, adventure: true },
  })

  if (!session) {
    throw new GameError('SESSION_NOT_FOUND', 'Партия с таким кодом не найдена', 404)
  }

  if (session.status !== 'LOBBY') {
    throw new GameError('INVALID_INPUT', 'Войти в партию можно только до её начала', 409)
  }

  if (session.participants.length >= session.adventure.maxPlayers) {
    throw new GameError('SESSION_FULL', 'В партии уже максимум игроков', 409)
  }

  const name = input.name.trim()
  if (name.length === 0) {
    throw new GameError('INVALID_INPUT', 'Имя не может быть пустым', 422)
  }

  const taken = session.participants.some(
    (participant) => participant.name.toLowerCase() === name.toLowerCase(),
  )

  if (taken) {
    throw new GameError('NAME_TAKEN', 'Такое имя в партии уже занято', 409)
  }

  const seats = new Set(session.participants.map((participant) => participant.seat))
  let seat = 0
  while (seats.has(seat)) seat += 1

  const token = generateParticipantToken()

  const participant = await prisma.participant.create({
    data: {
      sessionId: session.id,
      name,
      seat,
      role: 'PLAYER',
      token,
      connected: true,
    },
  })

  return { participant, token }
}

export async function startSession(input: { sessionCode: string; actorId: string }) {
  const session = await prisma.session.findUnique({
    where: { code: input.sessionCode.toUpperCase() },
    include: { participants: true, adventure: true },
  })

  if (!session) {
    throw new GameError('SESSION_NOT_FOUND', 'Партия не найдена', 404)
  }

  const actor = session.participants.find((participant) => participant.id === input.actorId)

  if (!actor) {
    throw new GameError('NOT_A_PARTICIPANT', 'Участник не найден', 404)
  }

  if (actor.role !== 'CREATOR') {
    throw new GameError('NOT_A_PARTICIPANT', 'Начать партию может создатель', 403)
  }

  if (session.status !== 'LOBBY') {
    throw new GameError('SESSION_NOT_STARTED', 'Партия уже началась или завершена', 409)
  }

  const minimumPlayers = session.adventure.minPlayers
  if (session.participants.length < minimumPlayers) {
    throw new GameError('SESSION_NOT_STARTED', `Нужно минимум ${minimumPlayers} игроков`, 409)
  }

  const [startedSession] = await prisma.session.updateManyAndReturn({
    where: { id: session.id, status: 'LOBBY' },
    data: { status: 'PLAYING', round: 1, phase: 'ADVENTURE' },
  })

  if (!startedSession) {
    throw new GameError('SESSION_NOT_STARTED', 'Состояние партии изменилось', 409)
  }

  return startedSession
}

export async function finishSession(input: {
  sessionCode: string
  actorId: string
  reason?: string
}) {
  const session = await prisma.session.findUnique({
    where: { code: input.sessionCode.toUpperCase() },
    include: { participants: true },
  })

  if (!session) {
    throw new GameError('SESSION_NOT_FOUND', 'Партия не найдена', 404)
  }

  const actor = session.participants.find((p) => p.id === input.actorId)
  if (!actor || actor.role !== 'CREATOR') {
    throw new GameError('NOT_A_PARTICIPANT', 'Завершить партию может создатель', 403)
  }

  await prisma.timelineEntry.create({
    data: {
      sessionId: session.id,
      round: session.round,
      phase: session.phase,
      note: input.reason ?? 'Партия завершена',
    },
  })

  return prisma.session.update({
    where: { id: session.id },
    data: { status: 'FINISHED' },
  })
}
