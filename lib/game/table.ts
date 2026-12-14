import { prisma } from '../prisma'
import { GameError } from './errors'
import { findRecipe } from '../content/craft'
import { isResourceKey, resourceName, type ResourceKey } from '../content/resources'

async function loadActor(sessionCode: string, actorId: string) {
  const actor = await prisma.participant.findUnique({
    where: { id: actorId },
    include: { session: { include: { adventure: true } } },
  })

  if (!actor || actor.session.code !== sessionCode.toUpperCase()) {
    throw new GameError('NOT_A_PARTICIPANT', 'Участник не найден', 404)
  }

  return actor
}

export async function markCampsite(input: { sessionCode: string; actorId: string; delta: 1 | -1 }) {
  const actor = await loadActor(input.sessionCode, input.actorId)
  const session = actor.session

  if (session.leaderSeat !== actor.seat) {
    throw new GameError('NOT_LEADER', 'Отмечать привалы может только лидер', 403)
  }

  const total = session.adventure.campsiteCount
  const next = session.campsitesCollected + input.delta

  if (next < 0) return { ok: false as const, message: 'Привалов ещё не было' }
  if (next > total)
    return { ok: false as const, message: `Все привалы уже найдены: ${total} из ${total}` }

  await prisma.$transaction([
    prisma.session.update({ where: { id: session.id }, data: { campsitesCollected: next } }),
    prisma.timelineEntry.create({
      data: {
        sessionId: session.id,
        round: session.round,
        phase: session.phase,
        note:
          input.delta > 0
            ? `Найден привал ${next}/${total}`
            : `Привал снят, теперь ${next}/${total}`,
      },
    }),
  ])

  return { ok: true as const, collected: next, total }
}

export async function attemptCraft(input: {
  sessionCode: string
  actorId: string
  resources: string[]
}) {
  const actor = await loadActor(input.sessionCode, input.actorId)
  const who = { id: actor.id, name: actor.name }

  const keys = input.resources.filter(isResourceKey) as ResourceKey[]

  if (keys.length < 2 || keys.length > 3) {
    return {
      result: { ok: false as const, message: 'Возьмите 2 или 3 ресурса' },
      actor: who,
    }
  }

  const recipe = findRecipe(keys)

  if (!recipe) {
    return {
      result: {
        ok: false as const,
        message: `Ничего не выходит. Потрачено: ${keys.map(resourceName).join(', ')}`,
      },
      actor: who,
    }
  }

  const where = { sessionId_recipeKey: { sessionId: actor.sessionId, recipeKey: recipe.key } }
  const existing = await prisma.discoveredRecipe.findUnique({ where })

  if (!existing) {
    await prisma.discoveredRecipe.upsert({
      where,
      create: { sessionId: actor.sessionId, recipeKey: recipe.key, discoveredBy: actor.id },
      update: {},
    })
  }

  return {
    result: {
      ok: true as const,
      key: recipe.key,
      name: recipe.name,
      effect: recipe.effect,
      ingredients: recipe.ingredients,
      discovered: !existing,
    },
    actor: who,
  }
}

export async function discoveredRecipes(sessionCode: string) {
  const session = await prisma.session.findUnique({
    where: { code: sessionCode.trim().toUpperCase() },
    select: { id: true, code: true, participants: { select: { id: true, name: true } } },
  })
  if (!session) return null

  const rows = await prisma.discoveredRecipe.findMany({
    where: { sessionId: session.id },
    orderBy: { createdAt: 'asc' },
  })

  const names = new Map(
    session.participants.map((participant) => [participant.id, participant.name]),
  )

  return {
    recipes: rows.map((row) => ({
      key: row.recipeKey,
      discoveredBy: names.get(row.discoveredBy) ?? 'кто-то',
    })),
  }
}
