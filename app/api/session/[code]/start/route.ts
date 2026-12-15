import { ok, toErrorResponse } from '@/lib/api/respond'
import { requireParticipant } from '@/lib/game/auth'
import { GameError } from '@/lib/game/errors'
import { startSession } from '@/lib/game/session'

export const dynamic = 'force-dynamic'

export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await params
    const token = request.headers.get('x-participant-token')

    if (!token) {
      throw new GameError('NOT_A_PARTICIPANT', 'Нужен токен участника', 401)
    }

    const sessionCode = code.toUpperCase()
    const participant = await requireParticipant({ sessionCode, token })
    const session = await startSession({ sessionCode, actorId: participant.id })

    return ok({ ok: true, status: session.status })
  } catch (error) {
    return toErrorResponse(error)
  }
}
