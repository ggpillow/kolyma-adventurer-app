import { listRecipesWithAvailability } from "@/lib/game/craft"
import { requireParticipant } from "@/lib/game/auth"
import { ok, toErrorResponse } from "@/lib/api/respond"

export const dynamic = "force-dynamic"

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> },
) {
  try {
    const { code } = await context.params
    const token = request.headers.get("x-participant-token")

    if (!token) {
      return ok({ error: "NOT_A_PARTICIPANT" }, 401)
    }

    const participant = await requireParticipant({ sessionCode: code, token })

    return ok({
      recipes: await listRecipesWithAvailability({
        sessionCode: code,
        participantId: participant.id,
      }),
    })
  } catch (error) {
    return toErrorResponse(error)
  }
}