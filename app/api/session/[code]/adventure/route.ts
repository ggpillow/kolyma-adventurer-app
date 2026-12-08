import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { resolveAdventure } from "@/lib/server/adventure"

export const dynamic = "force-dynamic"

export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const body = await request.json().catch(() => null)

  const token = typeof body?.token === "string" ? body.token : ""
  const slug = typeof body?.slug === "string" ? body.slug : ""

  if (!token || !slug) {
    return NextResponse.json({ message: "Нужны токен и сюжет" }, { status: 400 })
  }

  const participant = await prisma.participant.findUnique({
    where: { token },
    select: {
      role: true,
      session: { select: { id: true, code: true, status: true } },
    },
  })

  if (!participant || participant.session.code !== code.toUpperCase()) {
    return NextResponse.json({ message: "Чужое устройство" }, { status: 403 })
  }

  if (participant.role !== "CREATOR") {
    return NextResponse.json({ message: "Сюжет выбирает создатель партии" }, { status: 403 })
  }

  if (participant.session.status !== "LOBBY") {
    return NextResponse.json({ message: "Партия уже началась" }, { status: 409 })
  }

  const adventure = await resolveAdventure(slug)
  if (!adventure) {
    return NextResponse.json({ message: `Сюжет «${slug}» не найден` }, { status: 404 })
  }

  await prisma.session.update({
    where: { id: participant.session.id },
    data: { adventureId: adventure.id },
  })

  return NextResponse.json({ ok: true, slug: adventure.slug, title: adventure.title })
}