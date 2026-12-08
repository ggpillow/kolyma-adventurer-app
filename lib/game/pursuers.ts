import { prisma } from "../prisma"
import { GameError } from "./errors"
import { requireLeaderParticipant } from "./leader"

/**
 * Жетон преследователя ставится на ближайший привал,
 * а если все привалы собраны — на тайл выхода.
 */
export async function spawnPursuer(input: {
  sessionCode: string
  actorId: string
  locationNote?: string
}) {
  const session = await prisma.session.findUnique({
    where: { code: input.sessionCode.toUpperCase() },
    include: { participants: true, adventure: true },
  })

  if (!session) {
    throw new GameError("SESSION_NOT_FOUND", "Партия не найдена", 404)
  }

  requireLeaderParticipant(session, input.actorId)

  const allCampsitesCollected =
    session.campsitesCollected >= session.adventure.campsiteCount

  const pursuer = await prisma.pursuerToken.create({
    data: {
      sessionId: session.id,
      label: "Преследователь",
      locationNote:
        input.locationNote ??
        (allCampsitesCollected ? "Тайл выхода" : "Ближайший привал"),
    },
  })

  await prisma.timelineEntry.create({
    data: {
      sessionId: session.id,
      round: session.round,
      phase: "PURSUERS",
      note: `Появился преследователь: ${pursuer.locationNote}`,
    },
  })

  return pursuer
}

/**
 * Ход преследователя по правилам:
 * атака → шаг к группе → атака → шаг к группе.
 * Приложение ведёт счётчик шагов и напоминает порядок.
 */
export async function stepPursuer(input: {
  sessionCode: string
  actorId: string
  pursuerId: string
  step: 1 | 2
}) {
  const session = await prisma.session.findUnique({
    where: { code: input.sessionCode.toUpperCase() },
    include: { participants: true },
  })

  if (!session) {
    throw new GameError("SESSION_NOT_FOUND", "Партия не найдена", 404)
  }

  requireLeaderParticipant(session, input.actorId)

  const pursuer = await prisma.pursuerToken.findUnique({
    where: { id: input.pursuerId },
  })

  if (!pursuer) {
    throw new GameError("ENCOUNTER_NOT_FOUND", "Преследователь не найден", 404)
  }

  await prisma.timelineEntry.create({
    data: {
      sessionId: session.id,
      round: session.round,
      phase: "PURSUERS",
      note: `Преследователь: шаг ${input.step} к группе`,
    },
  })

  return pursuer
}

/**
 * Преследователь настиг группу.
 * Жетон снимается с поля, дальше лидер тянет карту врага — начинается бой.
 */
export async function catchUp(input: {
  sessionCode: string
  actorId: string
  pursuerId: string
}) {
  const session = await prisma.session.findUnique({
    where: { code: input.sessionCode.toUpperCase() },
    include: { participants: true },
  })

  if (!session) {
    throw new GameError("SESSION_NOT_FOUND", "Партия не найдена", 404)
  }

  requireLeaderParticipant(session, input.actorId)

  const pursuer = await prisma.pursuerToken.findUnique({
    where: { id: input.pursuerId },
  })

  if (!pursuer) {
    throw new GameError("ENCOUNTER_NOT_FOUND", "Преследователь не найден", 404)
  }

  await prisma.pursuerToken.update({
    where: { id: pursuer.id },
    data: { active: false },
  })

  await prisma.timelineEntry.create({
    data: {
      sessionId: session.id,
      round: session.round,
      phase: "PURSUERS",
      note: "Преследователь настиг группу. Нужно тянуть карту врага",
    },
  })

  return { caught: true, sessionId: session.id }
}