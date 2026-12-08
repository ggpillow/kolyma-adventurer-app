import { getSessionSnapshot } from "@/lib/game/state"
import { ok, toErrorResponse } from "@/lib/api/respond"

export const dynamic = "force-dynamic"

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> },
) {
  try {
    const { code } = await context.params
    return ok(await getSessionSnapshot(code))
  } catch (error) {
    return toErrorResponse(error)
  }
}