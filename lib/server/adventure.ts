import { prisma } from '@/lib/prisma'
import { ADVENTURES } from '@/lib/content/adventures'

const first = ADVENTURES[0]

export async function resolveAdventure(slug: string) {
  const found = await prisma.adventure.findUnique({ where: { slug } })
  if (found) return found

  const content = ADVENTURES.find((item) => item.slug === slug)
  if (!content) return null

  return prisma.adventure.upsert({
    where: { slug: content.slug },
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

/** Приключение по умолчанию: партия создаётся раньше, чем выбран сюжет */
export async function defaultAdventure() {
  const rain = await prisma.adventure.findUnique({ where: { slug: first.slug } })
  if (rain) return rain

  const any = await prisma.adventure.findFirst({ select: { id: true } })
  if (any) return any

  return resolveAdventure(first.slug)
}
