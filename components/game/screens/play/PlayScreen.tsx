'use client'

import { useState } from 'react'
import type { Snapshot } from '@/lib/client/useTable'
import { EndingPicker } from '@/components/game/EndingPicker'
import { usePlayView } from './usePlayView'
import { phaseOf } from './helpers'
import { TokenBadge } from './TokenBadge'
import { ParagraphArticle } from './ParagraphArticle'
import { FoldedNotice } from './FoldedNotice'
import { EmptyNotice } from './EmptyNotice'
import { TileInput } from './TileInput'

type Emit = (event: string, payload?: unknown) => void

export function PlayScreen({
  snapshot,
  meId,
  emit,
}: {
  snapshot: Snapshot
  meId: string
  emit: Emit
}) {
  const [folded, setFolded] = useState<number | null>(null)
  const [redecide, setRedecide] = useState(false)
  const [voteFor, setVoteFor] = useState<{ paragraph: number; choiceId: string } | null>(null)
  const [choosingEnding, setChoosingEnding] = useState(false)

  const view = usePlayView(snapshot, meId, voteFor, redecide)
  const phase = phaseOf(view, folded, choosingEnding)

  function vote(choiceId: string) {
    if (view.decided || !view.dbParagraph) return
    setVoteFor({ paragraph: view.dbParagraph.number, choiceId })
    emit('vote:cast', { choiceId })
  }

  function decide(choiceId: string) {
    emit('decision:make', { choiceId })
    setRedecide(false)
  }

  function openNumber(value: number) {
    emit('paragraph:open', { paragraphNo: value })
    setFolded(null)
    setRedecide(false)
  }

  return (
    <div className="space-y-4">
      <TokenBadge
        isLeader={view.isLeader}
        leaderName={view.leaderName}
        round={view.round}
        adventureTitle={view.adventureTitle}
        collected={view.collected}
        total={view.total}
      />

      {phase === 'reading' ? (
        <ParagraphArticle
          number={view.number!}
          ending={view.ending}
          dbParagraph={view.dbParagraph}
          book={view.book}
          title={view.title}
          lines={view.lines}
          myVote={view.myVote}
          picked={view.picked}
          decided={view.decided}
          isLeader={view.isLeader}
          leaderName={view.leaderName}
          canEnd={view.canEnd}
          hasDbChoices={view.hasDbChoices}
          bookEnded={view.bookEnded}
          onVote={vote}
          onDecide={decide}
          onRedecide={() => setRedecide(true)}
          onFold={() => setFolded(view.number)}
          onOpen={openNumber}
          onEnding={() => setChoosingEnding(true)}
        />
      ) : null}

      {phase === 'ending' ? (
        <EndingSection view={view} onOpen={openNumber} onClose={() => setChoosingEnding(false)} />
      ) : null}

      {phase === 'folded' ? (
        <FoldedSection
          view={view}
          onUnfold={() => setFolded(null)}
          onOpen={openNumber}
          onEnding={() => setChoosingEnding(true)}
          onCampsiteDelta={(delta) => emit('campsite:mark', { delta })}
        />
      ) : null}

      {phase === 'empty' ? (
        <EmptySection
          view={view}
          onOpen={openNumber}
          onEnding={() => setChoosingEnding(true)}
          onCampsiteDelta={(delta) => emit('campsite:mark', { delta })}
        />
      ) : null}
    </div>
  )
}

// ─── Секции-развилки ────────────────────────────────────────────────

function EndingSection({
  view,
  onOpen,
  onClose,
}: {
  view: ReturnType<typeof usePlayView>
  onOpen: (n: number) => void
  onClose: () => void
}) {
  if (!view.adventure) return null
  return (
    <section className="border-edge bg-surface rounded-[var(--radius-card)] border p-4 lg:p-5">
      <EndingPicker
        adventure={view.adventure}
        isLeader={view.isLeader}
        onOpen={onOpen}
        onClose={onClose}
      />
    </section>
  )
}

function FoldedSection({
  view,
  onUnfold,
  onOpen,
  onEnding,
  onCampsiteDelta,
}: {
  view: ReturnType<typeof usePlayView>
  onUnfold: () => void
  onOpen: (n: number) => void
  onEnding: () => void
  onCampsiteDelta: (delta: number) => void
}) {
  return (
    <>
      <FoldedNotice number={view.number!} ending={view.ending} onUnfold={onUnfold} />
      <LeaderTile
        view={view}
        onOpen={onOpen}
        onEnding={onEnding}
        onCampsiteDelta={onCampsiteDelta}
      />
    </>
  )
}

function EmptySection({
  view,
  onOpen,
  onEnding,
  onCampsiteDelta,
}: {
  view: ReturnType<typeof usePlayView>
  onOpen: (n: number) => void
  onEnding: () => void
  onCampsiteDelta: (delta: number) => void
}) {
  return (
    <>
      <EmptyNotice isLeader={view.isLeader} leaderName={view.leaderName} />
      <LeaderTile
        view={view}
        onOpen={onOpen}
        onEnding={onEnding}
        onCampsiteDelta={onCampsiteDelta}
      />
    </>
  )
}

function LeaderTile({
  view,
  onOpen,
  onEnding,
  onCampsiteDelta,
}: {
  view: ReturnType<typeof usePlayView>
  onOpen: (n: number) => void
  onEnding: () => void
  onCampsiteDelta: (delta: number) => void
}) {
  if (!view.isLeader) return null
  return (
    <TileInput
      collected={view.collected}
      total={view.total}
      canEnd={view.canEnd}
      onOpen={onOpen}
      onCampsiteDelta={onCampsiteDelta}
      onEnding={onEnding}
    />
  )
}
