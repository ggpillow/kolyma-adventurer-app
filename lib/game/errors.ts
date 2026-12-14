export type GameErrorCode =
  | 'SESSION_NOT_FOUND'
  | 'SESSION_FULL'
  | 'SESSION_NOT_STARTED'
  | 'SESSION_FINISHED'
  | 'NAME_TAKEN'
  | 'NOT_A_PARTICIPANT'
  | 'NOT_LEADER'
  | 'CHARACTER_TAKEN'
  | 'CHARACTER_NOT_FOUND'
  | 'CHARACTER_ELIMINATED'
  | 'PARAGRAPH_NOT_FOUND'
  | 'CHOICE_NOT_FOUND'
  | 'NOT_ENOUGH_ENERGY'
  | 'NOT_ENOUGH_ACTIONS'
  | 'CARRY_LIMIT'
  | 'RECIPE_NOT_AVAILABLE'
  | 'CARD_NOT_FOUND'
  | 'ENCOUNTER_NOT_FOUND'
  | 'WRONG_PHASE'
  | 'SAME_LEADER'
  | 'INVALID_INPUT'

export class GameError extends Error {
  readonly code: GameErrorCode
  readonly status: number

  constructor(code: GameErrorCode, message: string, status = 400) {
    super(message)
    this.name = 'GameError'
    this.code = code
    this.status = status
  }
}
