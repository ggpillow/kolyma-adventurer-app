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

// ─── Сессия: include-конфиг и загрузка ──────────────────────────────

const sessionInclude = {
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
} as const

async function loadSession(code: string) {
  return prisma.session.findUnique({
    where: { code: code.toUpperCase() },
    include: sessionInclude,
  })
}

// ─── Типы-срезы для чистой сборки ───────────────────────────────────

type NonNullSession = NonNullable<Awaited<ReturnType<typeof loadSession>>>
type ParticipantRow = NonNullSession["participants"][number]
type CharacterRow = ParticipantRow["characters"][number]
type CardRow = ParticipantRow["cards"][number]
type EncounterRow = NonNullSession["encounters"][number]
type DecisionRow = NonNullSession["decisions"][number]
type PursuerRow = NonNullSession["pursuers"][number]
type VoteRow = { participantId: string; choiceId: string }

// ─── Загрузка текущего параграфа и голосов ──────────────────────────

async function loadParagraph(adventureId: string, number: number | null) {
  if (!number) return null
  return prisma.paragraph.findUnique({
    where: {
      adventureId_number: {
        adventureId,
        number,
      },
    },
    include: { choices: { orderBy: { order: "asc" } } },
  })
}

type ParagraphRow = Awaited<ReturnType<typeof loadParagraph>>

async function loadVotes(sessionId: string, number: number | null): Promise<VoteRow[]> {
  if (!number) return []
  return prisma.vote.findMany({
    where: { sessionId, paragraphNo: number },
  })
}

// ─── Карточки ───────────────────────────────────────────────────────

/** Имя карты: первое непустое из resource/item/treasure, иначе «Карта». */
function cardName(card: CardRow): string {
  const named = card.resource?.name ?? card.item?.name ?? card.treasure?.name
  if (!named) return "Карта"
  return named
}

/** Описание карты: первое непустое из resource/item/treasure, иначе null. */
function cardDescription(card: CardRow): string | null {
  const described =
    card.resource?.description ?? card.item?.description ?? card.treasure?.description
  if (!described) return null
  return described
}

function toCardView(card: CardRow) {
  return {
    id: card.id,
    kind: card.kind,
    name: cardName(card),
    description: cardDescription(card),
    durabilityLeft: card.durabilityLeft,
    durabilityMax: card.item?.durability ?? null,
    isBackpack: card.item?.isBackpack ?? false,
  }
}

// ─── Участник и его герой ───────────────────────────────────────────

function toCharacterView(state: CharacterRow) {
  return {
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
  }
}

function toParticipantView(participant: ParticipantRow, leaderSeat: number) {
  return {
    id: participant.id,
    name: participant.name,
    seat: participant.seat,
    role: participant.role,
    connected: participant.connected,
    isLeader: participant.seat === leaderSeat,
    characters: participant.characters.map((state) => ({
      ...toCharacterView(state),
      handSize: participant.cards.length,
    })),
    cards: participant.cards.map(toCardView),
  }
}

// ─── Голоса ─────────────────────────────────────────────────────────

/** Группирует голоса по choiceId. */
function groupVotes(votes: VoteRow[]): Record<string, string[]> {
  const acc: Record<string, string[]> = {}
  for (const vote of votes) {
    const list = acc[vote.choiceId]
    if (list) {
      list.push(vote.participantId)
    } else {
      acc[vote.choiceId] = [vote.participantId]
    }
  }
  return acc
}

// ─── Параграф ───────────────────────────────────────────────────────

function toChoiceView(
  choice: NonNullable<ParagraphRow>["choices"][number],
  votesByChoice: Record<string, string[]>,
) {
  const voters = votesByChoice[choice.id] ?? []
  return {
    id: choice.id,
    label: choice.label,
    nextNumber: choice.nextNumber,
    votes: voters.length,
    voters,
  }
}

function toParagraphView(
  paragraph: NonNullable<ParagraphRow>,
  votesByChoice: Record<string, string[]>,
) {
  return {
    number: paragraph.number,
    storySymbol: paragraph.storySymbol,
    title: paragraph.title,
    text: paragraph.text,
    choices: paragraph.choices.map((choice) => toChoiceView(choice, votesByChoice)),
  }
}

// ─── Решение, встреча, преследователь ───────────────────────────────

function toLastDecision(decision: DecisionRow | undefined) {
  if (!decision) return null
  return {
    round: decision.round,
    paragraphNo: decision.paragraphNo,
    choiceId: decision.choiceId,
    decidedById: decision.decidedById,
  }
}

function opponentName(encounter: EncounterRow): string {
  const named = encounter.enemy?.name ?? encounter.ancient?.name
  if (!named) return "Противник"
  return named
}

function toEncounterView(encounter: EncounterRow | undefined) {
  if (!encounter) return null
  return {
    id: encounter.id,
    kind: encounter.kind,
    name: opponentName(encounter),
    healthRemaining: encounter.healthRemaining,
  }
}

function toPursuerView(pursuer: PursuerRow) {
  return {
    id: pursuer.id,
    label: pursuer.label,
    locationNote: pursuer.locationNote,
  }
}

// ─── Сборка снапшота ────────────────────────────────────────────────

function assembleSnapshot(
  session: NonNullSession,
  paragraph: ParagraphRow,
  votes: VoteRow[],
) {
  const color: TileColor = tileColorFor(session.campsitesCollected)
  const votesByChoice = groupVotes(votes)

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
    participants: session.participants.map((p) => toParticipantView(p, session.leaderSeat)),
    paragraph: paragraph ? toParagraphView(paragraph, votesByChoice) : null,
    lastDecision: toLastDecision(session.decisions[0]),
    encounter: toEncounterView(session.encounters[0]),
    pursuers: session.pursuers.map(toPursuerView),
  }
}

// ─── Публичный вход ─────────────────────────────────────────────────

export async function getSessionSnapshot(code: string) {
  const session = await loadSession(code)

  if (!session) {
    throw new GameError("SESSION_NOT_FOUND", "Партия не найдена", 404)
  }

  const paragraphNo = session.currentParagraphNo
  const paragraph = await loadParagraph(session.adventureId, paragraphNo)
  const votes = await loadVotes(session.id, paragraphNo)

  return assembleSnapshot(session, paragraph, votes)
}