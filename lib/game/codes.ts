import { randomUUID } from 'node:crypto'

/** Без 0/O, 1/I/L — код диктуют вслух и вводят с телефона */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const CODE_LENGTH = 5

export function generateSessionCode(): string {
  let code = ''

  for (let i = 0; i < CODE_LENGTH; i += 1) {
    code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
  }

  return code
}

/** Токен входа. Живёт в localStorage, заменяет пароль и регистрацию */
export function generateParticipantToken(): string {
  return randomUUID()
}
