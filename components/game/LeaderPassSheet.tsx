'use client'

import type { Snapshot } from '@/lib/client/useTable'
import { clockwiseFrom } from '@/lib/client/leader'
import { Sheet } from '@/components/ui/Sheet'
import { PolaroidThumb } from '@/components/game/polaroid'

export function LeaderPassSheet({
  snapshot,
  meId,
  onPass,
  onClose,
}: {
  snapshot: Snapshot
  meId: string
  onPass: (participantId: string) => void
  onClose: () => void
}) {
  const order = clockwiseFrom(snapshot, meId)

  return (
    <Sheet
      title="Передать жетон лидера"
      description={`Отдайте физический жетон и отметьте здесь, кому. Начнётся круг ${snapshot.session.round + 1}.`}
      onClose={onClose}
    >
      <div className="space-y-1.5">
        {order.map((participant, index) => {
          const hero = participant.characters[0]
          return (
            <button
              key={participant.id}
              type="button"
              onClick={() => {
                onPass(participant.id)
                onClose()
              }}
              className={[
                'flex w-full items-center gap-3 rounded-[12px] border px-3 py-2.5 text-left transition',
                index === 0
                  ? 'border-ice/50 bg-ice/10 hover:bg-ice/15'
                  : 'border-edge bg-surface hover:border-ice/40 hover:bg-raised',
              ].join(' ')}
            >
              <PolaroidThumb name={hero?.name ?? participant.name} size={36} />
              <div className="min-w-0 flex-1">
                <p className="text-bone truncate text-[14px]">{participant.name}</p>
                <p className="text-ash truncate text-[11px]">{hero ? hero.name : 'без героя'}</p>
              </div>
              {index === 0 ? (
                <span className="text-glow shrink-0 text-[11px]">следующий по часовой</span>
              ) : null}
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}
