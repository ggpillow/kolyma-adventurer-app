import { ok, toErrorResponse } from '@/lib/api/respond'
import { requireParticipant } from '@/lib/game/auth'
import { startSession } from '@/lib/game/session'

export const dynamic = 'force-dynamic'

export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await params
    const sessionCode = code.trim().toUpperCase()
    const token = request.headers.get('x-participant-token')

    if (!token) {
      return ok({ error: 'NOT_A_PARTICIPANT' }, 401)
    }

    const participant = await requireParticipant({ sessionCode, token })
    const session = await startSession({ sessionCode, actorId: participant.id })

    return ok({ ok: true, status: session.status })
  } catch (error) {
    return toErrorResponse(error)
  }
}
