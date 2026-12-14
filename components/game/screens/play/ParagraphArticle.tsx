'use client'

import type { StoryParagraph } from '@/lib/content/paragraphs'
import { ParagraphText } from './ParagraphText'
import { ChoiceList } from './ChoiceList'
import { LeaderDecision } from './LeaderDecision'
import { BookChoices } from './BookChoices'
import { ArticleFooter } from './ArticleFooter'
import type { Choice, Paragraph } from './helpers'

export function ParagraphArticle({
  number,
  ending,
  dbParagraph,
  book,
  title,
  lines,
  myVote,
  picked,
  decided,
  isLeader,
  leaderName,
  canEnd,
  hasDbChoices,
  bookEnded,
  onVote,
  onDecide,
  onRedecide,
  onFold,
  onOpen,
  onEnding,
}: {
  number: number
  ending: boolean
  dbParagraph: Paragraph | null
  book: StoryParagraph | null
  title: string | null
  lines: string[]
  myVote: string | null
  picked: string | null
  decided: boolean
  isLeader: boolean
  leaderName: string | null
  canEnd: boolean
  hasDbChoices: boolean
  bookEnded: boolean
  onVote: (choiceId: string) => void
  onDecide: (choiceId: string) => void
  onRedecide: () => void
  onFold: () => void
  onOpen: (number: number) => void
  onEnding: () => void
}) {
  return (
    <article className="border-edge bg-surface edge-cold rounded-[var(--radius-card)] border p-5 lg:p-7">
      <ParagraphText
        number={number}
        ending={ending}
        storySymbol={dbParagraph ? dbParagraph.storySymbol : null}
        title={title}
        lines={lines}
      />
      <DbVoteBlock
        dbParagraph={dbParagraph}
        myVote={myVote}
        picked={picked}
        decided={decided}
        isLeader={isLeader}
        leaderName={leaderName}
        hasDbChoices={hasDbChoices}
        onVote={onVote}
        onDecide={onDecide}
        onRedecide={onRedecide}
      />
      <BookBlock book={book} isLeader={isLeader} onOpen={onOpen} />
      <ArticleFooter
        canEnd={canEnd}
        bookEnded={bookEnded}
        ending={ending}
        onFold={onFold}
        onEnding={onEnding}
      />
    </article>
  )
}

function DbVoteBlock({
  dbParagraph,
  myVote,
  picked,
  decided,
  isLeader,
  leaderName,
  hasDbChoices,
  onVote,
  onDecide,
  onRedecide,
}: {
  dbParagraph: Paragraph | null
  myVote: string | null
  picked: string | null
  decided: boolean
  isLeader: boolean
  leaderName: string | null
  hasDbChoices: boolean
  onVote: (choiceId: string) => void
  onDecide: (choiceId: string) => void
  onRedecide: () => void
}) {
  if (!dbParagraph || !hasDbChoices) return null
  const choices: Choice[] = dbParagraph.choices
  return (
    <>
      <ChoiceList
        choices={choices}
        myVote={myVote}
        picked={picked}
        decided={decided}
        onVote={onVote}
      />
      <LeaderOrNote
        choices={choices}
        decided={decided}
        picked={picked}
        isLeader={isLeader}
        leaderName={leaderName}
        onDecide={onDecide}
        onRedecide={onRedecide}
      />
    </>
  )
}

function LeaderOrNote({
  choices,
  decided,
  picked,
  isLeader,
  leaderName,
  onDecide,
  onRedecide,
}: {
  choices: Choice[]
  decided: boolean
  picked: string | null
  isLeader: boolean
  leaderName: string | null
  onDecide: (choiceId: string) => void
  onRedecide: () => void
}) {
  if (isLeader) {
    return (
      <LeaderDecision
        choices={choices}
        decided={decided}
        hasPicked={picked !== null}
        onDecide={onDecide}
        onRedecide={onRedecide}
      />
    )
  }
  const text = decided
    ? `Решил: ${leaderName ?? 'лидер'}.`
    : `Решает ${leaderName ?? 'лидер'} после голосования.`
  return <p className="text-ash mt-4 text-[12px]">{text}</p>
}

function BookBlock({
  book,
  isLeader,
  onOpen,
}: {
  book: StoryParagraph | null
  isLeader: boolean
  onOpen: (n: number) => void
}) {
  if (!book || book.choices.length === 0) return null
  return <BookChoices choices={book.choices} isLeader={isLeader} onOpen={onOpen} />
}
