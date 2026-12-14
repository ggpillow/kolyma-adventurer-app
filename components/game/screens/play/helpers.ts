import type { Snapshot } from '@/lib/client/useTable'
import { leaderOf } from '@/lib/client/leader'
import { storyParagraph, type StoryParagraph } from '@/lib/content/paragraphs'
import { adventureFor } from '@/lib/content/adventures'

export type Paragraph = NonNullable<Snapshot['paragraph']>
export type Choice = Paragraph['choices'][number]
export type Adventure = NonNullable<ReturnType<typeof adventureFor>>

export interface PlayView {
  number: number | null
  ending: boolean
  dbParagraph: Paragraph | null
  book: StoryParagraph | null
  title: string | null
  lines: string[]
  myVote: string | null
  picked: string | null
  decided: boolean
  leaderName: string | null
  isLeader: boolean
  collected: number
  total: number
  round: number
  adventureTitle: string | null
  adventure: Adventure | null
  canEnd: boolean
  hasDbChoices: boolean
  hasBookChoices: boolean
  bookEnded: boolean
}

export function splitParagraph(text: string): string[] {
  return text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
}

export function paragraphTitle(db: Paragraph | null, book: StoryParagraph | null): string | null {
  if (db) return db.title
  if (book) return book.title
  return null
}

export function paragraphLines(db: Paragraph | null, book: StoryParagraph | null): string[] {
  if (db) return splitParagraph(db.text)
  if (book) return splitParagraph(book.text)
  return []
}

export function computeMyVote(
  db: Paragraph | null,
  meId: string,
  voteFor: { paragraph: number; choiceId: string } | null,
): string | null {
  const serverVote = db?.choices.find((choice) => choice.voters.includes(meId))
  if (serverVote) return serverVote.id
  if (!voteFor || !db) return null
  if (voteFor.paragraph !== db.number) return null
  return voteFor.choiceId
}

export function computePicked(
  decision: Snapshot['lastDecision'],
  db: Paragraph | null,
): string | null {
  if (!decision || !db) return null
  if (decision.paragraphNo !== db.number) return null
  return decision.choiceId
}

export function computeDecided(
  db: Paragraph | null,
  decision: Snapshot['lastDecision'],
  redecide: boolean,
): boolean {
  if (redecide) return false
  if (!db || !decision) return false
  return decision.paragraphNo === db.number
}

export function hasChoices(p: Paragraph | null): boolean {
  if (!p) return false
  return p.choices.length > 0
}

export function hasBookChoices(b: StoryParagraph | null): boolean {
  if (!b) return false
  return b.choices.length > 0
}

export function isBookEnded(b: StoryParagraph | null): boolean {
  if (!b) return false
  return b.choices.length === 0
}

export function canContinueToEnding(isLeader: boolean, adv: Adventure | null): boolean {
  if (!isLeader) return false
  if (!adv) return false
  return adv.endings.length > 0
}

export function computeNumber(db: Paragraph | null, sessionNumber: number | null): number | null {
  if (db) return db.number
  return sessionNumber
}

export function computeBook(db: Paragraph | null, number: number | null): StoryParagraph | null {
  if (db) return null
  if (number === null) return null
  return storyParagraph(number)
}

export function computeLeaderId(snapshot: Snapshot, meId: string): boolean {
  const leader = leaderOf(snapshot)
  if (!leader) return false
  return leader.id === meId
}

export function computeLeaderName(snapshot: Snapshot): string | null {
  const leader = leaderOf(snapshot)
  if (!leader) return null
  return leader.name ?? null
}

export function phaseOf(
  view: PlayView,
  folded: number | null,
  choosingEnding: boolean,
): 'reading' | 'folded' | 'empty' | 'ending' {
  if (choosingEnding) return 'ending'
  if (view.number !== null && folded === view.number) return 'folded'
  if (view.number !== null && (view.dbParagraph !== null || view.book !== null)) return 'reading'
  return 'empty'
}
