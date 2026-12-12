import { NextResponse } from "next/server"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const deep =
    new URL(request.url).searchParams.get("deep") === "1"

  if (!deep) {
    return NextResponse.json({ ok: true })
  }

  try {
    const { prisma } = await import("@/lib/prisma")
    await prisma.$queryRaw`SELECT 1`
    return NextResponse.json({ ok: true, db: "up" })
  } catch (error) {
    console.error("[health] deep check failed:", error)
    return NextResponse.json(
      { ok: false, db: "down" },
      { status: 503 },
    )
  }
}