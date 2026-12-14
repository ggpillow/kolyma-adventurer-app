import { NextResponse } from 'next/server'
import { ALCOHOL_NOTE, HEROES } from '@/lib/content/characters'

export const dynamic = 'force-dynamic'

export async function GET() {
  const characters = HEROES.map((hero) => ({
    id: hero.id,
    name: hero.name,
    startItem: hero.startItem,
    health: hero.health,
    maxHealth: hero.health,
    energy: hero.energy,
    maxEnergy: hero.energy,
    strength: hero.strength,
    weakness: hero.weakness,
    skill: hero.skill,
    bio: hero.bio,
  }))

  return NextResponse.json({ characters, note: ALCOHOL_NOTE })
}
