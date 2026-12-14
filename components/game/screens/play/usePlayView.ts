import { adventureFor } from '@/lib/content/adventures'
import { isEnding } from '@/lib/content/paragraphs'
import type { Snapshot } from '@/lib/client/useTable'
import {
  canContinueToEnding,
  computeBook,
  computeDecided,
  computeLeaderId,
  computeLeaderName,
  computeMyVote,
  computeNumber,
  computePicked,
  hasBookChoices,
  hasChoices,
  isBookEnded,
  paragraphLines,
  paragraphTitle,
  type PlayView,
} from './helpers'

export function usePlayView(
  snapshot: Snapshot,
  meId: string,
  voteFor: { paragraph: number; choiceId: string } | null,
  redecide: boolean,
): PlayView {
  const dbParagraph = snapshot.paragraph
  const number = computeNumber(dbParagraph, snapshot.session.currentParagraphNo)
  const book = computeBook(dbParagraph, number)
  const adventure = adventureFor(snapshot.adventure.slug) ?? null
  const isLeader = computeLeaderId(snapshot, meId)

  const { campsitesCollected, campsitesTotal, round } = snapshot.session

  return {
    number,
    ending: isEnding(number),
    dbParagraph,
    book,
    title: paragraphTitle(dbParagraph, book),
    lines: paragraphLines(dbParagraph, book),
    myVote: computeMyVote(dbParagraph, meId, voteFor),
    picked: computePicked(snapshot.lastDecision, dbParagraph),
    decided: computeDecided(dbParagraph, snapshot.lastDecision, redecide),
    leaderName: computeLeaderName(snapshot),
    isLeader,
    collected: campsitesCollected,
    total: campsitesTotal,
    round,
    adventureTitle: adventure?.title ?? null,
    adventure,
    canEnd: canContinueToEnding(isLeader, adventure),
    hasDbChoices: hasChoices(dbParagraph),
    hasBookChoices: hasBookChoices(book),
    bookEnded: isBookEnded(book),
  }
}
