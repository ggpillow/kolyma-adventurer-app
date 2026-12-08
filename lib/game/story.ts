import { prisma } from "../prisma"
import { GameError } from "./errors"
import { requireLeaderParticipant } from "./leader"

async function loadSessionWithParagraph(sessionCode: string) {
  const session = await prisma.session.findUnique({
    where: { code: sessionCode.toUpperCase() },
    include: { participants: { orderBy: { seat: "asc" } } },
  })

  if (!session) {
    throw new GameError("SESSION_NOT_FOUND", "Партия не найдена", 404)
  }

  return session
}

/** Лидер открывает абзац — текст одинаковый у всех */
export async function openParagraph(input: {
  sessionCode: string
  actorId: string
  paragraphNo: number
}) {
  const session = await loadSessionWithParagraph(input.sessionCode)
  requireLeaderParticipant(session, input.actorId)

  const paragraph = await prisma.paragraph.findUnique({
    where: {
      adventureId_number: {
        adventureId: session.adventureId,
        number: input.paragraphNo,
      },
    },
  })

  if (!paragraph) {
    throw new GameError(
      "PARAGRAPH_NOT_FOUND",
      `Абзац ${input.paragraphNo} не найден в этом приключении`,
      404,
    )
  }

  return prisma.session.update({
    where: { id: session.id },
    data: { currentParagraphNo: paragraph.number, phase: "ADVENTURE" },
  })
}

/**
 * Совещательный голос. Как в Baldur's Gate:
 * высказаться может каждый, решение это не принимает.
 */
export async function castVote(input: {
  sessionCode: string
  participantId: string
  choiceId: string
}) {
  const session = await loadSessionWithParagraph(input.sessionCode)

  if (!session.currentParagraphNo) {
    throw new GameError("PARAGRAPH_NOT_FOUND", "Сейчас нет открытого абзаца", 409)
  }

  const choice = await prisma.choice.findUnique({ where: { id: input.choiceId } })
  if (!choice) {
    throw new GameError("CHOICE_NOT_FOUND", "Вариант не найден", 404)
  }

  return prisma.vote.upsert({
    where: {
      sessionId_paragraphNo_participantId: {
        sessionId: session.id,
        paragraphNo: session.currentParagraphNo,
        participantId: input.participantId,
      },
    },
    create: {
      sessionId: session.id,
      participantId: input.participantId,
      paragraphNo: session.currentParagraphNo,
      choiceId: input.choiceId,
    },
    update: { choiceId: input.choiceId },
  })
}

export async function withdrawVote(input: {
  sessionCode: string
  participantId: string
}) {
  const session = await loadSessionWithParagraph(input.sessionCode)

  if (!session.currentParagraphNo) {
    throw new GameError("PARAGRAPH_NOT_FOUND", "Сейчас нет открытого абзаца", 409)
  }

  await prisma.vote.deleteMany({
    where: {
      sessionId: session.id,
      paragraphNo: session.currentParagraphNo,
      participantId: input.participantId,
    },
  })
}

/**
 * Решение лидера — единственное, что двигает историю.
 * Пишется в отдельную таблицу, поэтому в истории партии
 * остаётся, кто именно решал.
 */
export async function decide(input: {
  sessionCode: string
  actorId: string
  choiceId: string
}) {
  const session = await loadSessionWithParagraph(input.sessionCode)
  const actor = requireLeaderParticipant(session, input.actorId)

  if (!session.currentParagraphNo) {
    throw new GameError("PARAGRAPH_NOT_FOUND", "Нет открытого абзаца", 409)
  }

  const choice = await prisma.choice.findUnique({
    where: { id: input.choiceId },
    include: { paragraph: true },
  })

  if (!choice) {
    throw new GameError("CHOICE_NOT_FOUND", "Вариант не найден", 404)
  }

  if (choice.paragraph.number !== session.currentParagraphNo) {
    throw new GameError(
      "CHOICE_NOT_FOUND",
      "Этот вариант относится к другому абзацу",
      409,
    )
  }

  const decision = await prisma.decision.upsert({
    where: {
      sessionId_round_paragraphNo: {
        sessionId: session.id,
        round: session.round,
        paragraphNo: session.currentParagraphNo,
      },
    },
    create: {
      sessionId: session.id,
      round: session.round,
      paragraphNo: session.currentParagraphNo,
      choiceId: choice.id,
      decidedById: actor.id,
    },
    update: { choiceId: choice.id, decidedById: actor.id },
  })

  await prisma.timelineEntry.create({
    data: {
      sessionId: session.id,
      round: session.round,
      phase: "ADVENTURE",
      paragraphNo: session.currentParagraphNo,
      note: `Лидер (${actor.name}) решил: ${choice.label}`,
    },
  })

  if (choice.nextNumber) {
    await prisma.session.update({
      where: { id: session.id },
      data: { currentParagraphNo: choice.nextNumber },
    })
  }

  return decision
}