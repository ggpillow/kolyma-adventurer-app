import { prisma } from "../prisma"
import { GameError } from "./errors"
import { planCraft } from "./craftPlan"
import { requireActions } from "./turn"
import { clampEnergy } from "./rules"

export async function craftItem(input: {
  sessionCode: string
  participantId: string
  recipeId: string
  characterStateId?: string
}) {
  const participant = await prisma.participant.findUnique({
    where: { id: input.participantId },
    include: { session: true, characters: { include: { character: true } } },
  })

  if (!participant || participant.session.code !== input.sessionCode.toUpperCase()) {
    throw new GameError("NOT_A_PARTICIPANT", "Участник не найден", 404)
  }

  const state = input.characterStateId
    ? participant.characters.find((item) => item.id === input.characterStateId)
    : participant.characters[0]

  if (!state) {
    throw new GameError("CHARACTER_NOT_FOUND", "Сначала выберите персонажа", 409)
  }

  await requireActions(state.id, 1)

  const recipe = await prisma.recipe.findUnique({
    where: { id: input.recipeId },
    include: { ingredients: true, resultItem: true },
  })

  if (!recipe) {
    throw new GameError("RECIPE_NOT_AVAILABLE", "Рецепт не найден", 404)
  }

  if (state.energy < recipe.energyCost) {
    throw new GameError(
      "NOT_ENOUGH_ENERGY",
      `Энергии ${state.energy}, нужно ${recipe.energyCost}`,
      409,
    )
  }

  const hand = await prisma.inventoryCard.findMany({
    where: {
      sessionId: participant.sessionId,
      participantId: participant.id,
      consumed: false,
      kind: { in: ["RESOURCE", "WATER"] },
    },
  })

  const joker = await prisma.resource.findFirst({ where: { isJoker: true } })

  const plan = planCraft(
    hand.map((card) => ({ id: card.id, resourceId: card.resourceId })),
    recipe.ingredients.map((ingredient) => ({
      resourceId: ingredient.resourceId,
      quantity: ingredient.quantity,
    })),
    joker?.id ?? null,
  )

  if (plan.missing > 0) {
    throw new GameError(
      "RECIPE_NOT_AVAILABLE",
      `Не хватает ресурсов: ${plan.missing}`,
      409,
    )
  }

  return prisma.$transaction(async (tx) => {
    await tx.inventoryCard.updateMany({
      where: { id: { in: plan.consume } },
      data: { consumed: true },
    })

    await tx.characterState.update({
      where: { id: state.id },
      data: {
        energy: clampEnergy(state.energy - recipe.energyCost, state.character.maxEnergy),
        actionsLeft: state.actionsLeft - 1,
      },
    })

    return tx.inventoryCard.create({
      data: {
        sessionId: participant.sessionId,
        participantId: participant.id,
        kind: "ITEM",
        itemId: recipe.resultItemId,
        durabilityLeft: recipe.resultItem.durability,
      },
    })
  })
}

/** Все рецепты с отметкой, доступен ли он прямо сейчас */
export async function listRecipesWithAvailability(input: {
  sessionCode: string
  participantId: string
}) {
  const participant = await prisma.participant.findUnique({
    where: { id: input.participantId },
    include: { session: true },
  })

  if (!participant || participant.session.code !== input.sessionCode.toUpperCase()) {
    throw new GameError("NOT_A_PARTICIPANT", "Участник не найден", 404)
  }

  const hand = await prisma.inventoryCard.findMany({
    where: {
      sessionId: participant.sessionId,
      participantId: participant.id,
      consumed: false,
      kind: { in: ["RESOURCE", "WATER"] },
    },
  })

  const joker = await prisma.resource.findFirst({ where: { isJoker: true } })

  const recipes = await prisma.recipe.findMany({
    include: { resultItem: true, ingredients: { include: { resource: true } } },
  })

  return recipes.map((recipe) => {
    const plan = planCraft(
      hand.map((card) => ({ id: card.id, resourceId: card.resourceId })),
      recipe.ingredients.map((ingredient) => ({
        resourceId: ingredient.resourceId,
        quantity: ingredient.quantity,
      })),
      joker?.id ?? null,
    )

    return {
      id: recipe.id,
      name: recipe.resultItem.name,
      description: recipe.resultItem.description,
      energyCost: recipe.energyCost,
      ingredients: recipe.ingredients.map((ingredient) => ({
        name: ingredient.resource.name,
        quantity: ingredient.quantity,
      })),
      available: plan.missing === 0,
      missing: plan.missing,
    }
  })
}