import { randomUUID } from "node:crypto"
import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { heroByRef } from "@/lib/content/characters"

export const dynamic = "force-dynamic"

export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const body = await request.json().catch(() => null)

  const name = typeof body?.name === "string" ? body.name.trim() : ""
  const hero = heroByRef(typeof body?.heroId === "string" ? body.heroId : null)

  if (!name) return NextResponse.json({ message: "Введите имя" }, { status: 400 })
  if (!hero) return NextResponse.json({ message: "Выберите героя" }, { status: 400 })

  const session = await prisma.session.findUnique({
    where: { code: code.toUpperCase() },
    select: {
      id: true,
      status: true,
      adventure: { select: { maxPlayers: true } },
      participants: { select: { seat: true } },
      characters: { select: { characterId: true } },
    },
  })

  if (!session) return NextResponse.json({ message: "Партия не найдена" }, { status: 404 })
  if (session.status !== "LOBBY") {
    return NextResponse.json({ message: "Игра уже началась" }, { status: 409 })
  }

  if (session.characters.some((state) => state.characterId === hero.id)) {
    return NextResponse.json({ message: "Этот герой уже занят" }, { status: 409 })
  }

  const taken = new Set(session.participants.map((participant) => participant.seat))
  let seat = 0
  while (taken.has(seat)) seat += 1

  if (seat >= session.adventure.maxPlayers) {
    return NextResponse.json({ message: "Нет свободных мест" }, { status: 409 })
  }

  const token = randomUUID()

  const participant = await prisma.participant.create({
    data: { sessionId: session.id, name, seat, token, lastSeenAt: new Date() },
    select: { id: true, seat: true },
  })

  await prisma.characterState.create({
    data: {
      sessionId: session.id,
      participantId: participant.id,
      characterId: hero.id,
      health: hero.health,
      energy: hero.energy,
    },
  })

  return NextResponse.json({
    code: code.toUpperCase(),
    participantId: participant.id,
    seat: participant.seat,
    token,
  })
}