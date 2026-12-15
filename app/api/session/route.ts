import { NextResponse } from 'next/server'
import { heroByRef } from '@/lib/content/characters'
import { MAX_PLAYERS_PER_SESSION } from '@/lib/game/rules'
import { collectSeats, type Loose } from '@/lib/game/seats'
import { defaultAdventure } from '@/lib/server/adventure'
import { createParty, type PartySeat } from '@/lib/server/createParty'

export const dynamic = 'force-dynamic'

type SeatInput = ReturnType<typeof collectSeats>[number]

function resolvePartySeats(seats: SeatInput[]): PartySeat[] | null {
  const resolved: PartySeat[] = []

  for (const seat of seats) {
    const hero = heroByRef(seat.heroId)

    if (!hero) return null

    resolved.push({
      name: seat.name,
      hero,
    })
  }

  return resolved
}

function hasDuplicateHeroes(seats: PartySeat[]): boolean {
  const ids = new Set(seats.map((seat) => seat.hero.id))

  return ids.size !== seats.length
}

function validateSeatCount(count: number): NextResponse | null {
  if (count === 0) {
    return NextResponse.json({ message: 'ыберите героя' }, { status: 400 })
  }

  if (count > MAX_PLAYERS_PER_SESSION) {
    return NextResponse.json(
      {
        message: `а столом не больше ${MAX_PLAYERS_PER_SESSION} игроков`,
      },
      { status: 400 },
    )
  }

  return null
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as Loose | null
    const seats = collectSeats(body)

    const validationError = validateSeatCount(seats.length)
    if (validationError) return validationError

    const partySeats = resolvePartySeats(seats)

    if (!partySeats) {
      return NextResponse.json({ message: 'еизвестный герой' }, { status: 400 })
    }

    if (hasDuplicateHeroes(partySeats)) {
      return NextResponse.json(
        { message: 'аждый игрок должен выбрать отдельного героя' },
        { status: 409 },
      )
    }

    const adventure = await defaultAdventure()

    if (!adventure) {
      return NextResponse.json({ message: ' базе нет доступного приключения' }, { status: 500 })
    }

    const session = await createParty(adventure.id, partySeats)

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
  } catch (error: unknown) {
    console.error('[session:create]', error)

    return NextResponse.json({ message: 'е удалось создать партию' }, { status: 500 })
  }
}
