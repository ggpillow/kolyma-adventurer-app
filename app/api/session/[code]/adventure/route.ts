import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { resolveAdventure } from '@/lib/server/adventure'

export const dynamic = 'force-dynamic'

type Body = { token: string; slug: string }

function parseBody(raw: unknown): Body | null {
  if (typeof raw !== 'object' || raw === null) return null

  const record = raw as Record<string, unknown>
  const token = typeof record.token === 'string' ? record.token : ''
  const slug = typeof record.slug === 'string' ? record.slug : ''

  if (!token || !slug) return null
  return { token, slug }
}

/** Загружает участника и проверяет права менять сюжет. */
async function requireCreator(
  token: string,
  code: string,
): Promise<
  | { ok: true; participantId: string; sessionId: string; sessionCode: string }
  | { ok: false; response: NextResponse }
> {
  const participant = await prisma.participant.findUnique({
    where: { token },
    select: {
      id: true,
      role: true,
      session: { select: { id: true, code: true, status: true } },
    },
  })

  if (!participant || participant.session.code !== code.toUpperCase()) {
    return {
      ok: false,
      response: NextResponse.json({ message: 'Чужое устройство' }, { status: 403 }),
    }
  }

  if (participant.role !== 'CREATOR') {
    return {
      ok: false,
      response: NextResponse.json({ message: 'Сюжет выбирает создатель партии' }, { status: 403 }),
    }
  }

  if (participant.session.status !== 'LOBBY') {
    return {
      ok: false,
      response: NextResponse.json({ message: 'Партия уже началась' }, { status: 409 }),
    }
  }

  return {
    ok: true,
    participantId: participant.id,
    sessionId: participant.session.id,
    sessionCode: participant.session.code,
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const raw = await request.json().catch(() => null)
  const body = parseBody(raw)

  if (!body) {
    return NextResponse.json({ message: 'Нужны токен и сюжет' }, { status: 400 })
  }

  const access = await requireCreator(body.token, code)
  if (!access.ok) return access.response

  const adventure = await resolveAdventure(body.slug)
  if (!adventure) {
    return NextResponse.json({ message: `Сюжет «${body.slug}» не найден` }, { status: 404 })
  }

  await prisma.session.update({
    where: { id: access.sessionId },
    data: { adventureId: adventure.id },
  })

  return NextResponse.json({ ok: true, slug: adventure.slug, title: adventure.title })
}
