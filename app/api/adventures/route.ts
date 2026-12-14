import { prisma } from '@/lib/prisma'
import { ok, toErrorResponse } from '@/lib/api/respond'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const adventures = await prisma.adventure.findMany({
      orderBy: { difficulty: 'asc' },
      select: {
        slug: true,
        title: true,
        description: true,
        difficulty: true,
        minPlayers: true,
        maxPlayers: true,
        campsiteCount: true,
      },
    })

    return ok({ adventures })
  } catch (error) {
    return toErrorResponse(error)
  }
}
