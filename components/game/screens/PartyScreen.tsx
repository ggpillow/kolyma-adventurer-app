'use client'

import { useState } from 'react'
import type { Snapshot } from '@/lib/client/useTable'
import { leaderOf } from '@/lib/client/leader'
import { Icon } from '@/components/game/Icon'
import { PolaroidThumb } from '@/components/game/polaroid'
import { LeaderPassSheet } from '@/components/game/LeaderPassSheet'

export function PartyScreen({
  snapshot,
  meId,
  emit,
}: {
  snapshot: Snapshot
  meId: string
  emit: (event: string, payload?: unknown) => void
}) {
  const [passing, setPassing] = useState(false)
  const leader = leaderOf(snapshot)
  const isLeader = leader?.id === meId
  const paragraph = snapshot.paragraph
  const ordered = [...snapshot.participants].sort((a, b) => a.seat - b.seat)
  const nameOf = (id: string) =>
    snapshot.participants.find((participant) => participant.id === id)?.name ?? '—'

  return (
    <div className="space-y-4">
      <section className="border-copper/35 bg-copper/5 rounded-[var(--radius-card)] border p-5">
        <div className="flex items-center gap-4">
          <span className="border-copper/60 text-copper flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2">
            <Icon name="token" className="h-7 w-7" />
          </span>
          <div className="min-w-0">
            <p className="label-caps">Жетон лидера</p>
            <p className="text-bone mt-0.5 truncate font-[family-name:var(--font-heading)] text-[22px] tracking-[-0.02em]">
              {isLeader ? 'У вас' : (leader?.name ?? '—')}
            </p>
            <p className="text-ash text-[12px]">
              круг {snapshot.session.round} · привалы {snapshot.session.campsitesCollected}/
              {snapshot.session.campsitesTotal}
            </p>
          </div>
        </div>

        {isLeader ? (
          <button
            type="button"
            onClick={() => setPassing(true)}
            className="bg-copper text-deep mt-4 flex h-11 w-full items-center justify-center rounded-[var(--radius-btn)] text-[14px] font-medium transition hover:brightness-105"
          >
            Передать жетон
          </button>
        ) : (
          <p className="text-ash mt-3 text-[12px] leading-relaxed">
            Лидер открывает абзацы, отмечает привалы и принимает решение после голосования.
          </p>
        )}
      </section>

      <section className="border-edge bg-surface edge-cold overflow-hidden rounded-[var(--radius-card)] border">
        <div className="border-edge border-b px-4 py-3">
          <p className="label-caps">По часовой стрелке</p>
        </div>
        {ordered.map((participant) => {
          const hero = participant.characters[0]
          const current = participant.id === leader?.id
          return (
            <div
              key={participant.id}
              className={[
                'border-edge flex items-center gap-3 border-b px-4 py-3 last:border-b-0',
                participant.id === meId ? 'bg-raised/40' : '',
              ].join(' ')}
            >
              <PolaroidThumb name={hero?.name ?? participant.name} size={36} />
              <div className="min-w-0 flex-1">
                <p className="text-bone truncate text-[14px]">
                  {participant.name}
                  {participant.id === meId ? (
                    <span className="text-ash ml-1.5 text-[10px]">вы</span>
                  ) : null}
                </p>
                <p className="text-ash truncate text-[11px]">
                  {hero ? `${hero.name} · ${hero.role ?? 'выживший'}` : 'без героя'}
                </p>
              </div>
              {current ? (
                <span className="text-copper" title="Жетон лидера">
                  <Icon name="token" className="h-5 w-5" />
                </span>
              ) : null}
            </div>
          )
        })}
      </section>

      {paragraph && paragraph.choices.length > 0 ? (
        <section className="border-edge bg-surface edge-cold rounded-[var(--radius-card)] border">
          <div className="border-edge border-b px-4 py-3">
            <p className="label-caps">Голоса · абзац {paragraph.number}</p>
          </div>
          <div className="divide-edge divide-y">
            {paragraph.choices.map((choice) => (
              <div key={choice.id} className="px-4 py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-bone text-[13px]">{choice.label}</p>
                  <span className="text-ash text-[12px] tabular-nums">{choice.votes}</span>
                </div>
                <p className="text-ash mt-1 text-[11px]">
                  {choice.voters.length === 0 ? 'никто' : choice.voters.map(nameOf).join(', ')}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {passing ? (
        <LeaderPassSheet
          snapshot={snapshot}
          meId={meId}
          onPass={(id) => emit('leader:pass', { toParticipantId: id })}
          onClose={() => setPassing(false)}
        />
      ) : null}
    </div>
  )
}
