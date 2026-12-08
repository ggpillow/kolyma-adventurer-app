import { prisma } from "../prisma"
import { GameError } from "./errors"
import {
  clampEnergy,
  clampHealth,
  enemyHealth,
  isSuccessRoll,
  MAX_TRAUMAS,
  namelessHealth,
  resolveAttack,
} from "./rules"
import { requireLeaderParticipant } from "./leader"

/** Начать бой с врагом. Тянет лидер при встрече с преследователем */
export async function startEncounter(input: {
  sessionCode: string
  actorId: string
  enemyId?: string
  ancientId?: string
}) {
  const session = await prisma.session.findUnique({
    where: { code: input.sessionCode.toUpperCase() },
    include: {
      participants: { include: { characters: { include: { character: true } } } },
      adventure: true,
    },
  })

  if (!session) {
    throw new GameError("SESSION_NOT_FOUND", "Партия не найдена", 404)
  }

  requireLeaderParticipant(session, input.actorId)

  const playersCount = session.participants.length
  const characters = session.participants.flatMap((participant) =>
    participant.characters.filter((state) => !state.eliminated),
  )

  if (input.ancientId) {
    const ancient = await prisma.ancientCard.findUnique({
      where: { id: input.ancientId },
    })

    if (!ancient) {
      throw new GameError("ENCOUNTER_NOT_FOUND", "Древний не найден", 404)
    }

    const health = ancient.health ?? characters.length * 5

    return prisma.encounter.create({
      data: {
        sessionId: session.id,
        kind: "ANCIENT",
        ancientId: ancient.id,
        healthRemaining: health,
        round: session.round,
      },
    })
  }

  const enemy = await prisma.enemy.findUnique({ where: { id: input.enemyId } })

  if (!enemy) {
    throw new GameError("ENCOUNTER_NOT_FOUND", "Враг не найден", 404)
  }

  const lowestHealth = characters.length
    ? Math.min(...characters.map((state) => state.health))
    : 1

  const health = enemy.isNameless
    ? namelessHealth(lowestHealth, playersCount)
    : enemyHealth(enemy.healthPerPlayer, playersCount)

  return prisma.encounter.create({
    data: {
      sessionId: session.id,
      kind: "ENEMY",
      enemyId: enemy.id,
      healthRemaining: health,
      round: session.round,
    },
  })
}

/**
 * Атака. Кубики бросают физически, приложение принимает значения
 * и считает урон: разность выпавших значений.
 */
export async function attack(input: {
  sessionCode: string
  participantId: string
  white: number
  black: number
  bonus?: number
  characterStateId?: string
}) {
  const encounter = await prisma.encounter.findFirst({
    where: {
      session: { code: input.sessionCode.toUpperCase() },
      status: "ACTIVE",
    },
    include: { session: true },
  })

  if (!encounter) {
    throw new GameError("ENCOUNTER_NOT_FOUND", "Нет активного боя", 404)
  }

  const state = input.characterStateId
    ? await prisma.characterState.findUnique({
        where: { id: input.characterStateId },
        include: { character: true },
      })
    : await prisma.characterState.findFirst({
        where: { sessionId: encounter.sessionId, participantId: input.participantId },
        include: { character: true },
      })

  if (!state) {
    throw new GameError("CHARACTER_NOT_FOUND", "Персонаж не найден", 404)
  }

  if (state.eliminated) {
    throw new GameError("CHARACTER_ELIMINATED", "Персонаж выбыл", 409)
  }

  if (state.energy <= 0) {
    throw new GameError(
      "NOT_ENOUGH_ENERGY",
      "Обессиленный не может участвовать в бою",
      409,
    )
  }

  const { damageToEnemy, damageToCharacter } = resolveAttack({
    white: input.white,
    black: input.black,
    bonus: input.bonus ?? 0,
  })

  const nextEnemyHealth = Math.max(0, encounter.healthRemaining - damageToEnemy)
  const nextHealth = clampHealth(
    state.health - damageToCharacter,
    state.character.maxHealth,
  )

  const eliminatedByHealth = nextHealth <= 0
  const eliminated = eliminatedByHealth || state.traumas >= MAX_TRAUMAS

  return prisma.$transaction(async (tx) => {
    const record = await tx.encounterAttack.create({
      data: {
        encounterId: encounter.id,
        participantId: input.participantId,
        characterStateId: state.id,
        white: input.white,
        black: input.black,
        damageToEnemy,
        damageToCharacter,
      },
    })

    await tx.characterState.update({
      where: { id: state.id },
      data: {
        health: nextHealth,
        eliminated,
        eliminationReason: eliminatedByHealth ? "Здоровье на нуле" : null,
      },
    })

    const finished = nextEnemyHealth <= 0

    await tx.encounter.update({
      where: { id: encounter.id },
      data: {
        healthRemaining: nextEnemyHealth,
        status: finished ? "VICTORY" : "ACTIVE",
      },
    })

    await tx.timelineEntry.create({
      data: {
        sessionId: encounter.sessionId,
        round: encounter.round,
        phase: "HEROES",
        note: `Атака ${input.white}/${input.black}: врагу ${damageToEnemy}, герою ${damageToCharacter}`,
      },
    })

    return { attack: record, enemyHealth: nextEnemyHealth, finished, nextHealth }
  })
}

/**
 * Бегство: 1 энергия и бросок, 5–6 успех.
 * Попытаться можно один раз за бой.
 */
export async function flee(input: {
  sessionCode: string
  participantId: string
  die: number
  characterStateId?: string
}) {
  const encounter = await prisma.encounter.findFirst({
    where: {
      session: { code: input.sessionCode.toUpperCase() },
      status: "ACTIVE",
    },
  })

  if (!encounter) {
    throw new GameError("ENCOUNTER_NOT_FOUND", "Нет активного боя", 404)
  }

  const state = input.characterStateId
    ? await prisma.characterState.findUnique({
        where: { id: input.characterStateId },
        include: { character: true },
      })
    : await prisma.characterState.findFirst({
        where: { sessionId: encounter.sessionId, participantId: input.participantId },
        include: { character: true },
      })

  if (!state) {
    throw new GameError("CHARACTER_NOT_FOUND", "Персонаж не найден", 404)
  }

  if (state.energy < 1) {
    throw new GameError("NOT_ENOUGH_ENERGY", "Не хватает энергии на бегство", 409)
  }

  const success = isSuccessRoll(input.die)
  const nextEnergy = clampEnergy(state.energy - 1, state.character.maxEnergy)

  await prisma.characterState.update({
    where: { id: state.id },
    data: {
      energy: nextEnergy,
      eliminated: nextEnergy <= 0 ? false : state.eliminated,
    },
  })

  if (success) {
    await prisma.encounter.update({
      where: { id: encounter.id },
      data: { status: "FLED" },
    })
  }

  return { success, energyLeft: nextEnergy, exhausted: nextEnergy <= 0 }
}

export async function endEncounter(input: {
  sessionCode: string
  actorId: string
  status?: "VICTORY" | "DEFEAT" | "FLED"
}) {
  const session = await prisma.session.findUnique({
    where: { code: input.sessionCode.toUpperCase() },
    include: { participants: true },
  })

  if (!session) {
    throw new GameError("SESSION_NOT_FOUND", "Партия не найдена", 404)
  }

  requireLeaderParticipant(session, input.actorId)

  const encounter = await prisma.encounter.findFirst({
    where: { sessionId: session.id, status: "ACTIVE" },
  })

  if (!encounter) {
    throw new GameError("ENCOUNTER_NOT_FOUND", "Нет активного боя", 404)
  }

  return prisma.encounter.update({
    where: { id: encounter.id },
    data: { status: input.status ?? "VICTORY" },
  })
}