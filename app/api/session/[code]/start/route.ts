import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

/**
 * Статус «игра идёт». Если строка подчёркнута — наведи курсор:
 * TypeScript перечислит допустимые значения SessionStatus. Правится только здесь.
 */
const STARTED = 'PLAYING'

export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const body = await request.json().catch(() => null)
  const seat = typeof body?.seat === 'number' ? body.seat : null

  const session = await prisma.session.findUnique({
    where: { code: code.toUpperCase() },
    select: {
      id: true,
      status: true,
      leaderSeat: true,
      adventure: { select: { minPlayers: true } },
      participants: { select: { seat: true } },
    },
  })

  if (!session) return NextResponse.json({ message: 'Партия не найдена' }, { status: 404 })

  if (seat !== session.leaderSeat) {
    return NextResponse.json({ message: 'Начать игру может только лидер' }, { status: 403 })
  }

  if (session.status !== 'LOBBY') {
    return NextResponse.json({ message: 'Игра уже началась' }, { status: 409 })
  }

  if (session.participants.length < session.adventure.minPlayers) {
    return NextResponse.json(
      {
        message: `Нужно минимум ${session.adventure.minPlayers}. Сейчас за столом ${session.participants.length}.`,
      },
      { status: 400 },
    )
  }

  await prisma.session.update({ where: { id: session.id }, data: { status: STARTED } })

  return NextResponse.json({ ok: true, status: STARTED })
}
