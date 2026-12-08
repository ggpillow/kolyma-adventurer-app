import { prisma } from "../prisma"
import { GameError } from "./errors"
import {
  carryingCapacity,
  enemyDeckFor,
  isExhausted,
  tileColorFor,
  type TileColor,
} from "./rules"

export type SessionSnapshot = Awaited<ReturnType<typeof getSessionSnapshot>>

export async function getSessionSnapshot(code: string) {
  const session = await prisma.session.findUnique({
    where: { code: code.toUpperCase() },
    include: {
      adventure: true,
      participants: {
        orderBy: { seat: "asc" },
        include: {
          characters: { include: { character: true } },
          cards: {
            where: { consumed: false },
            include: { resource: true, item: true, treasure: true },
            orderBy: { createdAt: "asc" },
          },
        },
      },
      decisions: { orderBy: { createdAt: "desc" }, take: 1 },
      encounters: { where: { status: "ACTIVE" }, include: { enemy: true, ancient: true } },
      pursuers: { where: { active: true } },
    },
  })

  if (!session) {
    throw new GameError("SESSION_NOT_FOUND", "Партия не найдена", 404)
  }

  const paragraph = session.currentParagraphNo
    ? await prisma.paragraph.findUnique({
        where: {
          adventureId_number: {
            adventureId: session.adventureId,
            number: session.currentParagraphNo,
          },
        },
        include: { choices: { orderBy: { order: "asc" } } },
      })
    : null

  const votes = session.currentParagraphNo
    ? await prisma.vote.findMany({
        where: { sessionId: session.id, paragraphNo: session.currentParagraphNo },
      })
    : []

  const color: TileColor = tileColorFor(session.campsitesCollected)

  const participants = session.participants.map((participant) => ({
    id: participant.id,
    name: participant.name,
    seat: participant.seat,
    role: participant.role,
    connected: participant.connected,
    isLeader: participant.seat === session.leaderSeat,
    characters: participant.characters.map((state) => ({
      id: state.id,
      characterId: state.characterId,
      name: state.character.name,
      role: state.character.role,
      health: state.health,
      maxHealth: state.character.maxHealth,
      energy: state.energy,
      maxEnergy: state.character.maxEnergy,
      traumas: state.traumas,
      eliminated: state.eliminated,
      eliminatedReason: state.eliminationReason,
      exhausted: isExhausted(state.energy),
      hasBackpack: state.hasBackpack,
      actionsLeft: state.actionsLeft,
      exchangeUsed: state.exchangeUsed,
      carryingCapacity: state.character.carryingCapacity,
      carryingCapacityWithBackpack: carryingCapacity(
        state.character.carryingCapacity,
        state.hasBackpack,
      ),
      handSize: participant.cards.filter((card) => card.consumed === false).length,
    })),
    cards: participant.cards.map((card) => ({
      id: card.id,
      kind: card.kind,
      name:
        card.resource?.name ?? card.item?.name ?? card.treasure?.name ?? "Карта",
      description:
        card.resource?.description ??
        card.item?.description ??
        card.treasure?.description ??
        null,
      durabilityLeft: card.durabilityLeft,
      durabilityMax: card.item?.durability ?? null,
      isBackpack: card.item?.isBackpack ?? false,
    })),
  }))

  const votesByChoice = votes.reduce<Record<string, string[]>>((acc, vote) => {
    const list = acc[vote.choiceId] ?? []
    list.push(vote.participantId)
    acc[vote.choiceId] = list
    return acc
  }, {})

  return {
    session: {
      id: session.id,
      code: session.code,
      status: session.status,
      round: session.round,
      phase: session.phase,
      leaderSeat: session.leaderSeat,
      campsitesCollected: session.campsitesCollected,
      campsitesTotal: session.adventure.campsiteCount,
      currentParagraphNo: session.currentParagraphNo,
    },
    adventure: {
      slug: session.adventure.slug,
      title: session.adventure.title,
      description: session.adventure.description,
      minPlayers: session.adventure.minPlayers,
      maxPlayers: session.adventure.maxPlayers,
      schemeNotes: session.adventure.schemeNotes,
    },
    hints: {
      tileColor: color,
      enemyDeck: enemyDeckFor(color),
      campsitesLeft: Math.max(
        0,
        session.adventure.campsiteCount - session.campsitesCollected,
      ),
    },
    participants,
    paragraph: paragraph
      ? {
          number: paragraph.number,
          storySymbol: paragraph.storySymbol,
          title: paragraph.title,
          text: paragraph.text,
          choices: paragraph.choices.map((choice) => ({
            id: choice.id,
            label: choice.label,
            nextNumber: choice.nextNumber,
            votes: votesByChoice[choice.id]?.length ?? 0,
            voters: votesByChoice[choice.id] ?? [],
          })),
        }
      : null,
    lastDecision: session.decisions[0]
      ? {
          round: session.decisions[0].round,
          paragraphNo: session.decisions[0].paragraphNo,
          choiceId: session.decisions[0].choiceId,
          decidedById: session.decisions[0].decidedById,
        }
      : null,
    encounter: session.encounters[0]
      ? {
          id: session.encounters[0].id,
          kind: session.encounters[0].kind,
          name:
            session.encounters[0].enemy?.name ??
            session.encounters[0].ancient?.name ??
            "Противник",
          healthRemaining: session.encounters[0].healthRemaining,
        }
      : null,
    pursuers: session.pursuers.map((pursuer) => ({
      id: pursuer.id,
      label: pursuer.label,
      locationNote: pursuer.locationNote,
    })),
  }
}