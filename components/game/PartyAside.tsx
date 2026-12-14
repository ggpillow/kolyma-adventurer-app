'use client'

import type { Snapshot } from '@/lib/client/useTable'
import { leaderOf } from '@/lib/client/leader'
import { Icon } from './Icon'
import { PolaroidThumb } from '@/components/game/polaroid'

export function PartyAside({ snapshot, meId }: { snapshot: Snapshot; meId: string }) {
  const leader = leaderOf(snapshot)
  const ordered = [...snapshot.participants].sort((a, b) => a.seat - b.seat)
  const { round, campsitesCollected, campsitesTotal } = snapshot.session

  return (
    <div className="space-y-3">
      <section className="border-edge bg-surface edge-cold rounded-[var(--radius-card)] border p-4">
        <div className="flex items-center justify-between">
          <p className="label-caps">Круг {round}</p>
          <div className="flex gap-0.5">
            {Array.from({ length: campsitesTotal }).map((_, index) => (
              <span
                key={index}
                className={index < campsitesCollected ? 'text-copper' : 'text-edge'}
              >
                <Icon name="campfire" className="h-4 w-4" />
              </span>
            ))}
          </div>
        </div>
        <p className="text-ash mt-2 text-[12px]">
          Привалы {campsitesCollected} из {campsitesTotal}
          {snapshot.pursuers.length > 0 ? ` · преследователей ${snapshot.pursuers.length}` : ''}
        </p>
      </section>

      <section className="border-edge bg-surface edge-cold overflow-hidden rounded-[var(--radius-card)] border">
        <div className="border-edge flex items-center justify-between border-b px-4 py-3">
          <p className="label-caps">За столом</p>
          <p className="text-ash text-[11px]">по часовой</p>
        </div>

        {ordered.map((participant) => {
          const hero = participant.characters[0]
          const isMe = participant.id === meId
          const current = participant.id === leader?.id

          return (
            <div
              key={participant.id}
              className={[
                'border-edge flex items-center gap-2.5 border-b px-4 py-2.5 last:border-b-0',
                isMe ? 'bg-raised/40' : '',
              ].join(' ')}
            >
              <PolaroidThumb name={hero?.name ?? participant.name} size={28} />
              <div className="min-w-0 flex-1">
                <p className="text-bone truncate text-[13px]">
                  {participant.name}
                  {isMe ? <span className="text-ash ml-1.5 text-[10px]">вы</span> : null}
                </p>
                <p className="text-ash truncate text-[11px]">{hero ? hero.name : 'без героя'}</p>
              </div>
              {current ? (
                <span className="text-copper shrink-0" title="Жетон лидера">
                  <Icon name="token" className="h-4 w-4" />
                </span>
              ) : null}
            </div>
          )
        })}
      </section>

      <section className="border-edge bg-surface edge-cold rounded-[var(--radius-card)] border p-4">
        <p className="label-caps">Порядок хода</p>
        <p className="text-smoke mt-2 text-[12px] leading-relaxed">
          Лидер переворачивает тайл и открывает абзац по номеру. Все голосуют, решает лидер. В конце
          круга жетон уходит следующему по часовой.
        </p>
      </section>
    </div>
  )
}
