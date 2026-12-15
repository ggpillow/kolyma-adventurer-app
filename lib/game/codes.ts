import { randomInt, randomUUID } from 'node:crypto'

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const CODE_LENGTH = 5

export function generateSessionCode(): string {
  let code = ''

  for (let index = 0; index < CODE_LENGTH; index += 1) {
    code += ALPHABET[randomInt(ALPHABET.length)]
  }

  return code
}

export function generateParticipantToken(): string {
  return randomUUID()
}
