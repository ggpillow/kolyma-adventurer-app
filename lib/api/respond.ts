import { NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { GameError } from '../game/errors'

type ErrorResponse = {
  error: string
  message: string
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status })
}

function gameErrorResponse(error: GameError) {
  const body: ErrorResponse = {
    error: error.code,
    message: error.message,
  }

  return NextResponse.json(body, {
    status: error.status,
  })
}

function validationErrorResponse(error: ZodError) {
  return NextResponse.json(
    {
      error: 'INVALID_INPUT',
      message: 'Проверьте введённые данные',
      issues: error.issues,
    },
    { status: 422 },
  )
}

function internalErrorResponse() {
  const body: ErrorResponse = {
    error: 'INTERNAL',
    message: 'Внутренняя ошибка сервера',
  }

  return NextResponse.json(body, {
    status: 500,
  })
}

export function toErrorResponse(error: unknown) {
  if (error instanceof GameError) {
    return gameErrorResponse(error)
  }

  if (error instanceof ZodError) {
    return validationErrorResponse(error)
  }

  console.error('[api]', error)

  return internalErrorResponse()
}
