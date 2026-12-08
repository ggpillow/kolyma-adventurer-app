import { NextResponse } from "next/server"
import { ZodError } from "zod"
import { GameError } from "../game/errors"

export function ok(data: unknown, status = 200) {
  return NextResponse.json(data, { status })
}

export function toErrorResponse(error: unknown) {
  if (error instanceof GameError) {
    return NextResponse.json(
      { error: error.code, message: error.message },
      { status: error.status },
    )
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: "INVALID_INPUT", issues: error.issues },
      { status: 422 },
    )
  }

  console.error("[api]", error)
  return NextResponse.json({ error: "INTERNAL" }, { status: 500 })
}