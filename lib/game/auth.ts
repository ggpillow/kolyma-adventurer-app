import { prisma } from "../prisma"
import { GameError } from "./errors"

/**
 * Токен → участник. Заменяет авторизацию и регистрацию.
 * Каждый запрос проверяет, что токен принадлежит этой партии.
 */
export async function requireParticipant(input: {
  sessionCode: string
  token: string
}) {
  const participant = await prisma.participant.findUnique({
    where: { token: input.token },
    include: { session: true },
  })

  if (!participant) {
    throw new GameError("NOT_A_PARTICIPANT", "Токен недействителен", 401)
  }

  if (participant.session.code !== input.sessionCode.toUpperCase()) {
    throw new GameError("NOT_A_PARTICIPANT", "Токен от другой партии", 401)
  }

  return participant
}

/** Участник по токену без привязки к коду — для сокетов */
export async function participantByToken(token: string) {
  return prisma.participant.findUnique({
    where: { token },
    include: { session: { include: { adventure: true } } },
  })
}

/** Лидер ли это. Проверяется на сервере, не на клиенте */
export function assertLeader(participant: { seat: number }, leaderSeat: number): void {
  if (participant.seat !== leaderSeat) {
    throw new GameError("NOT_LEADER", "Сейчас не ваш жетон лидера", 403)
  }
}