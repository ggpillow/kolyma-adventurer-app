import { z } from 'zod'

export const partySeatSchema = z.object({
  name: z.string().trim().min(1),
  heroId: z.string().trim().min(1),
})

export const createSessionRequestSchema = z.object({
  players: z.array(partySeatSchema).min(1),
})

export const participantSeatSchema = z.object({
  participantId: z.string(),
  seat: z.number().int().nonnegative(),
  name: z.string(),
  token: z.string(),
  role: z.enum(['CREATOR', 'PLAYER']),
})

export const createSessionResponseSchema = z.object({
  code: z.string(),
  participants: z.array(participantSeatSchema),
})

export const joinSessionRequestSchema = z.object({
  name: z.string().trim().min(1),
  heroId: z.string().trim().min(1),
})

export const joinSessionResponseSchema = z.object({
  code: z.string(),
  participantId: z.string(),
  seat: z.number().int().nonnegative(),
  token: z.string(),
})

export type PartySeatRequest = z.infer<typeof partySeatSchema>

export type CreateSessionRequest = z.infer<typeof createSessionRequestSchema>

export type CreateSessionResponse = z.infer<typeof createSessionResponseSchema>

export type ParticipantSeat = z.infer<typeof participantSeatSchema>

export type JoinSessionRequest = z.infer<typeof joinSessionRequestSchema>

export type JoinSessionResponse = z.infer<typeof joinSessionResponseSchema>
