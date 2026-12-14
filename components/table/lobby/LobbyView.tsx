'use client'

import { useState } from 'react'
import type { Snapshot } from '@/lib/client/useTable'
import type { StoredSeat } from '@/lib/client/storage'
import { QrCode } from '@/components/game/QrCode'
import { AddLocalPlayerSheet } from '@/components/game/AddLocalPlayerSheet'
import { ParticipantRow } from './ParticipantRow'
import { CreatorPanel } from './CreatorPanel'
import { creatorName } from './lobbyRules'

export function LobbyView({
  snapshot,
  meId,
  localIds,
  emit,
  onLocalAdded,
  refresh,
}: {
  snapshot: Snapshot
  meId: string
  localIds: string[]
  emit: (event: string, payload?: unknown) => void
  onLocalAdded: (seat: StoredSeat) => void
  refresh?: () => void | Promise<void>
}) {
  const [adding, setAdding] = useState(false)
  const code = snapshot.session.code
  const participants = snapshot.participants
  const me = participants.find((p) => p.id === meId)
  const isCreator = me?.role === 'CREATOR'

  const count = participants.length
  const max = snapshot.adventure.maxPlayers
  const full = count >= max
  const emptySlots = Math.max(0, max - count)

  async function onStart() {
    await refresh?.()
    emit('session:start')
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="label-caps">Сбор за столом</p>
        <h1 className="text-bone mt-1 font-[family-name:var(--font-heading)] text-[28px] leading-tight tracking-[-0.03em] lg:text-[32px]">
          {snapshot.adventure.title}
        </h1>
      </div>

      <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
        <section className="border-edge bg-surface edge-cold flex flex-col items-center rounded-[var(--radius-card)] border p-5">
          <p className="label-caps">Код партии</p>
          <p className="text-bone mt-2 font-[family-name:var(--font-heading)] text-[40px] leading-none tracking-[0.18em]">
            {code}
          </p>
          <div className="mt-5">
            <QrCode path={`/join?code=${code}`} />
          </div>
          <p className="text-ash mt-4 max-w-[240px] text-center text-[12px] leading-relaxed">
            Наведите камеру телефона. Остальные заходят по коду и выбирают своего героя.
          </p>
        </section>

        <div className="space-y-4">
          <section className="border-edge bg-surface edge-cold overflow-hidden rounded-[var(--radius-card)] border">
            <div className="border-edge flex items-center justify-between border-b px-4 py-3">
              <p className="label-caps">За столом</p>
              <p className="text-ash text-[11px] tabular-nums">
                {count} из {max}
              </p>
            </div>

            {participants.map((participant) => {
              const hero = participant.characters[0]
              return (
                <ParticipantRow
                  key={participant.id}
                  name={participant.name}
                  heroName={hero?.name ?? null}
                  heroRole={hero?.role ?? null}
                  connected={participant.connected}
                  isCreator={participant.role === 'CREATOR'}
                  local={localIds.includes(participant.id)}
                />
              )
            })}

            {Array.from({ length: emptySlots }).map((_, index) => (
              <div
                key={`empty-${index}`}
                className="border-edge flex items-center gap-3 border-t border-dashed px-4 py-3"
              >
                <span className="border-edge text-ash flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] border border-dashed text-[14px]">
                  +
                </span>
                <p className="text-ash text-[13px]">Свободное место</p>
              </div>
            ))}
          </section>

          {isCreator ? (
            <>
              <button
                type="button"
                onClick={() => setAdding(true)}
                disabled={full}
                className="border-edge text-bone hover:border-ice/40 hover:bg-raised flex h-11 w-full items-center justify-center rounded-[var(--radius-btn)] border text-[13px] transition disabled:opacity-40"
              >
                Добавить игрока на это устройство
              </button>

              <CreatorPanel code={code} onStart={onStart} />
            </>
          ) : (
            <section className="border-edge bg-surface rounded-[var(--radius-card)] border px-4 py-6 text-center">
              <p className="text-bone text-[14px]">Ждём начала</p>
              <p className="text-ash mx-auto mt-1.5 max-w-xs text-[12px] leading-relaxed">
                {creatorName(participants)} выбирает сюжет. Как только он нажмёт «Начать», у всех
                откроется подготовка к игре.
              </p>
            </section>
          )}
        </div>
      </div>

      {adding ? (
        <AddLocalPlayerSheet code={code} onClose={() => setAdding(false)} onAdded={onLocalAdded} />
      ) : null}
    </div>
  )
}
