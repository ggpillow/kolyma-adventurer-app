import { listCharacters } from "@/lib/game/characters"
import { ok, toErrorResponse } from "@/lib/api/respond"

export const dynamic = "force-dynamic"

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> },
) {
  try {
    const { code } = await context.params
    return ok({ characters: await listCharacters(code) })
  } catch (error) {
    return toErrorResponse(error)
  }
}