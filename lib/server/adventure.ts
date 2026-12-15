import { prisma } from '@/lib/prisma'
import { ADVENTURES } from '@/lib/content/adventures'

export async function resolveAdventure(slug: string) {
  const existingAdventure = await prisma.adventure.findUnique({
    where: { slug },
  })

  if (existingAdventure) {
    return existingAdventure
  }

  const content = ADVENTURES.find((adventure) => adventure.slug === slug)

  if (!content) {
    return null
  }

  return prisma.adventure.upsert({
    where: {
      slug: content.slug,
    },
    update: {},
    create: {
      slug: content.slug,
      title: content.title,
      description: content.tagline,
      difficulty: content.difficulty,
      minPlayers: content.minPlayers,
      maxPlayers: content.maxPlayers,
      campsiteCount: content.campsiteCount,
    },
  })
}

/**
 * Партия создаётся до окончательного выбора сюжета.
 * Предпочтение отдаётся первому приключению каталога.
 */
export async function defaultAdventure() {
  const firstAdventure = ADVENTURES[0]

  if (firstAdventure) {
    const preferredAdventure = await prisma.adventure.findUnique({
      where: {
        slug: firstAdventure.slug,
      },
    })

    if (preferredAdventure) {
      return preferredAdventure
    }
  }

  const fallbackAdventure = await prisma.adventure.findFirst({
    orderBy: {
      slug: 'asc',
    },
  })

  if (fallbackAdventure) {
    return fallbackAdventure
  }

  if (!firstAdventure) {
    return null
  }

  return resolveAdventure(firstAdventure.slug)
}
