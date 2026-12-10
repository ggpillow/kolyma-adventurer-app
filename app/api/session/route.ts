import { randomUUID } from "node:crypto"
import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { heroByRef, type Hero } from "@/lib/content/characters"
import { defaultAdventure } from "@/lib/server/adventure"
import { MAX_PLAYERS_PER_SESSION } from "@/lib/game/rules"

export const dynamic = "force-dynamic"

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

type Loose = Record<string, unknown>
type SeatInput = { name: string; heroId: string | null }

const str = (value: unknown) => (typeof value === "string" ? value.trim() : "")

function makeCode(length = 5) {
  let out = ""
  for (let index = 0; index < length; index += 1) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
  }
  return out
}

async function freeCode() {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const code = makeCode()
    const busy = await prisma.session.findUnique({ where: { code }, select: { id: true } })
    if (!busy) return code
  }
  throw new Error("Не удалось подобрать код партии")
}

async function resolveCharacter(hero: Hero) {
  const found = await prisma.character.findFirst({
    where: { OR: [{ id: hero.id }, { name: hero.name }] },
    select: { id: true },
  })
  if (found) return found.id

  const created = await prisma.character.create({
    data: {
      id: hero.id,
      name: hero.name,
      bio: hero.bio,
      maxHealth: hero.health,
      maxEnergy: hero.energy,
    },
    select: { id: true },
  })
  return created.id
}

function seatFromItem(item: Loose, index: number): SeatInput {
  return {
    name: str(item.name) || `Игрок ${index + 1}`,
    heroId: str(item.heroId ?? item.characterId ?? item.hero) || null,
  }
}

function seatsFromArray(raw: unknown[]): SeatInput[] {
  return raw
    .filter((item): item is Loose => Boolean(item) && typeof item === "object")
    .map((item, index) => seatFromItem(item, index))
}

function seatFromSingle(body: Loose): SeatInput | null {
  const heroId = str(body.heroId ?? body.characterId)
  if (!heroId) return null
  return { name: str(body.name) || "Игрок 1", heroId }
}

function collectSeats(body: Loose | null): SeatInput[] {
  const raw = body?.players ?? body?.participants
  if (Array.isArray(raw)) return seatsFromArray(raw)

  const single = body ? seatFromSingle(body) : null
  return single ? [single] : []
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as Loose | null
    const seats = collectSeats(body)

    if (seats.length === 0) {
      return NextResponse.json({ message: "Выберите героя" }, { status: 400 })
    }
    if (seats.length > MAX_PLAYERS_PER_SESSION) {
      return NextResponse.json(
        { message: `За столом не больше ${MAX_PLAYERS_PER_SESSION} игроков` },
        { status: 400 },
      )
    }

    const heroes = seats.map((seat) => heroByRef(seat.heroId))
    if (heroes.some((hero) => !hero)) {
      return NextResponse.json({ message: "Неизвестный герой" }, { status: 400 })
    }

    const adventure = await defaultAdventure()
    if (!adventure) {
      return NextResponse.json({ message: "В базе нет ни одного приключения" }, { status: 500 })
    }

    const code = await freeCode()

    const session = await prisma.session.create({
      data: {
        code,
        adventureId: adventure.id,
        participants: {
          create: seats.map((seat, index) => ({
            name: seat.name,
            seat: index,
            token: randomUUID(),
            role: index === 0 ? "CREATOR" : "PLAYER",
          })),
        },
      },
      select: {
        id: true,
        code: true,
        participants: {
          select: { id: true, name: true, seat: true, token: true, role: true },
          orderBy: { seat: "asc" },
        },
      },
    })

    for (const [index, hero] of heroes.entries()) {
      const participant = session.participants[index]
      if (!hero || !participant) continue

      const characterId = await resolveCharacter(hero)

      await prisma.characterState.create({
        data: {
          sessionId: session.id,
          participantId: participant.id,
          characterId,
          health: hero.health,
          energy: hero.energy,
        },
      })
    }

    return NextResponse.json({
      code: session.code,
      participants: session.participants.map((participant) => ({
        participantId: participant.id,
        seat: participant.seat,
        name: participant.name,
        token: participant.token,
        role: participant.role,
      })),
    })
  } catch (error) {
    const detail = error instanceof Error ? error.message.split("\n").slice(-3).join(" ") : String(error)
    console.error("[session] create failed", error)
    return NextResponse.json({ message: "Не удалось создать партию", detail }, { status: 500 })
  }
}