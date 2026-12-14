'use client'

import { useRef } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Icon } from '@/components/game/Icon'

export function TileInput({
  collected,
  total,
  canEnd,
  onOpen,
  onCampsiteDelta,
  onEnding,
}: {
  collected: number
  total: number
  canEnd: boolean
  onOpen: (number: number) => void
  onCampsiteDelta: (delta: number) => void
  onEnding: () => void
}) {
  const tileInput = useRef<HTMLInputElement>(null)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = tileInput.current
    if (!input) return
    const parsed = Number(input.value)
    if (!input.value || Number.isNaN(parsed)) return
    onOpen(parsed)
    input.value = ''
  }

  function sanitize(event: ChangeEvent<HTMLInputElement>) {
    event.target.value = event.target.value.replace(/\D/g, '').slice(0, 4)
  }

  return (
    <section className="border-edge bg-surface rounded-[var(--radius-card)] border p-4 lg:p-5">
      <p className="label-caps">Номер с тайла</p>

      <form className="mt-2 flex flex-col gap-2 sm:flex-row" onSubmit={submit}>
        <input
          ref={tileInput}
          inputMode="numeric"
          pattern="[0-9]*"
          enterKeyHint="go"
          autoComplete="off"
          placeholder="—"
          aria-label="Номер абзаца"
          onChange={sanitize}
          className="border-edge bg-raised text-bone placeholder:text-ash/60 focus:border-ice h-14 w-full rounded-[12px] border text-center text-[26px] tracking-[0.16em] tabular-nums transition outline-none placeholder:tracking-normal sm:flex-1"
        />
        <button
          type="submit"
          className="bg-ice text-deep flex h-14 items-center justify-center rounded-[var(--radius-btn)] px-6 text-[15px] font-medium transition hover:brightness-105 sm:w-36"
        >
          Открыть
        </button>
      </form>

      <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
        <button
          type="button"
          onClick={() => onCampsiteDelta(1)}
          disabled={collected >= total}
          className="border-edge text-bone hover:border-copper/50 hover:bg-raised flex h-11 items-center justify-center gap-2 rounded-[var(--radius-btn)] border text-[14px] transition disabled:opacity-40"
        >
          <Icon name="campfire" className="text-copper h-4 w-4" />
          Привал найден · {collected}/{total}
        </button>
        <button
          type="button"
          onClick={() => onCampsiteDelta(-1)}
          disabled={collected <= 0}
          title="Отменить последний привал"
          className="border-edge text-smoke hover:bg-raised flex h-11 w-11 items-center justify-center rounded-[var(--radius-btn)] border text-[16px] transition disabled:opacity-40"
        >
          −
        </button>
      </div>

      {canEnd ? (
        <button
          type="button"
          onClick={onEnding}
          className="border-copper/40 text-copper hover:bg-copper/10 mt-3 flex h-10 w-full items-center justify-center rounded-[var(--radius-btn)] border text-[13px] transition"
        >
          Перейти к концовке
        </button>
      ) : null}
    </section>
  )
}
