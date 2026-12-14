'use client'

import { Icon } from '@/components/game/Icon'

export function TokenBadge({
  isLeader,
  leaderName,
  round,
  adventureTitle,
  collected,
  total,
}: {
  isLeader: boolean
  leaderName: string | null
  round: number
  adventureTitle: string | null
  collected: number
  total: number
}) {
  const camps = Array.from({ length: total }, (_, i) => i < collected)
  return (
    <div className="border-edge bg-surface flex items-center justify-between gap-3 rounded-[var(--radius-card)] border px-4 py-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="text-copper">
          <Icon name="token" className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-bone truncate text-[13px]">
            {isLeader ? 'Жетон у вас' : `Лидер: ${leaderName ?? '—'}`}
          </p>
          <p className="text-ash text-[11px]">
            круг {round}
            {adventureTitle ? ` · ${adventureTitle}` : ''}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1" title={`Привалы ${collected}/${total}`}>
        {camps.map((full, i) => (
          <span key={i} className={full ? 'text-copper' : 'text-edge'}>
            <Icon name="campfire" className="h-5 w-5" />
          </span>
        ))}
      </div>
    </div>
  )
}
