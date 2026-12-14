import { NextResponse } from 'next/server'
import { CRAFT_TABLE } from '@/lib/content/craft'
import { discoveredRecipes } from '@/lib/game/table'

export const dynamic = 'force-dynamic'

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const data = await discoveredRecipes(code)

  if (!data) {
    return NextResponse.json({ message: 'Партия не найдена' }, { status: 404 })
  }

  const known = new Map(data.recipes.map((recipe) => [recipe.key, recipe.discoveredBy]))

  const recipes = CRAFT_TABLE.map((item) => ({
    key: item.key,
    name: item.name,
    effect: item.effect,
    ingredients: item.ingredients,
    discoveredBy: known.get(item.key) ?? null,
  }))

  return NextResponse.json({
    recipes,
    total: CRAFT_TABLE.length,
    open: process.env.NEXT_PUBLIC_CRAFT_OPEN === '1',
  })
}
