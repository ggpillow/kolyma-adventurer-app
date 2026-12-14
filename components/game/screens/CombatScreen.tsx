'use client'

import { useState } from 'react'
import type { Snapshot } from '@/lib/client/useTable'
import { Button } from '@/components/ui/Button'
import { Bar } from '@/components/ui/Bar'
import { Meter } from '@/components/ui/Meter'
import { DiceSheet } from '@/components/game/DiceSheet'

export function CombatScreen({
  snapshot,
  meId,
  isLeader,
  emit,
}: {
  snapshot: Snapshot
  meId: string
  isLeader: boolean
  emit: (event: string, payload?: unknown) => void
}) {
  const [mode, setMode] = useState<'attack' | 'flee' | null>(null)
  const encounter = snapshot.encounter
  if (!encounter) return null

  const party = snapshot.participants.filter(
    (participant) => participant.characters[0]?.eliminated !== true,
  )

  return (
    <div className="space-y-4">
      <div className="border-edge relative overflow-hidden rounded-[var(--radius-card)] border">
        <div
          className="h-40 w-full lg:h-52"
          style={{
            background:
              'radial-gradient(90% 120% at 70% 30%, #3a3026 0%, #221c17 45%, #0f1319 100%)',
          }}
        />
        <div className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,rgba(11,16,22,0.92))] p-4 lg:p-5">
          <p className="label-caps text-copper">Бой</p>
          <div className="mt-1 flex items-end justify-between gap-4">
            <h2 className="text-bone font-[family-name:var(--font-heading)] text-[22px] tracking-[-0.02em] lg:text-[26px]">
              {encounter.name}
            </h2>
            <p className="text-bone text-[28px] leading-none font-medium tabular-nums lg:text-[34px]">
              {encounter.healthRemaining}
            </p>
          </div>
          <div className="mt-3">
            <Bar value={encounter.healthRemaining} max={Math.max(encounter.healthRemaining, 10)} />
          </div>
        </div>
      </div>

      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {party.map((participant) => {
          const hero = participant.characters[0]
          if (!hero) return null
          const active = participant.id === meId

          return (
            <div
              key={participant.id}
              className={[
                'min-w-[136px] shrink-0 rounded-[12px] border p-2.5',
                active ? 'border-ice bg-raised' : 'border-edge bg-surface',
              ].join(' ')}
            >
              <p className="text-bone truncate text-[12px]">{participant.name}</p>
              <div className="mt-2 space-y-1.5">
                <Meter
                  value={hero.health}
                  max={hero.maxHealth}
                  tone="health"
                  label="HP"
                  showNumbers={false}
                />
                <Meter
                  value={hero.energy}
                  max={hero.maxEnergy}
                  tone="energy"
                  label="EN"
                  showNumbers={false}
                />
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid gap-2">
        <Button full size="lg" onClick={() => setMode('attack')}>
          Бросить кубики
        </Button>
        <Button variant="secondary" full onClick={() => setMode('flee')}>
          Попробовать сбежать
        </Button>
      </div>

      <p className="text-ash text-[12px] leading-relaxed">
        Бросьте белый и чёрный кубик физически. Больше на белом — урон врагу, больше на чёрном —
        урон герою. Равные значения — никто не получает урона.
      </p>

      {isLeader ? (
        <Button
          variant="secondary"
          full
          onClick={() => emit('encounter:end', { status: 'VICTORY' })}
        >
          Противник повержен
        </Button>
      ) : null}

      {mode === 'attack' ? (
        <DiceSheet
          title="Атака"
          description="Что выпало на кубиках"
          labels={['Белый', 'Чёрный']}
          onCancel={() => setMode(null)}
          onSubmit={(values) => {
            emit('encounter:attack', { white: values[0], black: values[1] })
            setMode(null)
          }}
        />
      ) : null}

      {mode === 'flee' ? (
        <DiceSheet
          title="Бегство"
          description="5–6 — ушли"
          labels={['Кубик']}
          onCancel={() => setMode(null)}
          onSubmit={(values) => {
            emit('encounter:flee', { die: values[0] })
            setMode(null)
          }}
        />
      ) : null}
    </div>
  )
}
