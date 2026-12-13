"use client"

import { useRef } from "react"
import type { ChangeEvent, FormEvent } from "react"
import { Icon } from "@/components/game/Icon"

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
    input.value = ""
  }

  function sanitize(event: ChangeEvent<HTMLInputElement>) {
    event.target.value = event.target.value.replace(/\D/g, "").slice(0, 4)
  }

  return (
    <section className="rounded-[var(--radius-card)] border border-edge bg-surface p-4 lg:p-5">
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
          className="h-14 w-full rounded-[12px] border border-edge bg-raised text-center text-[26px] tabular-nums tracking-[0.16em] text-bone outline-none transition placeholder:tracking-normal placeholder:text-ash/60 focus:border-ice sm:flex-1"
        />
        <button
          type="submit"
          className="flex h-14 items-center justify-center rounded-[var(--radius-btn)] bg-ice px-6 text-[15px] font-medium text-deep transition hover:brightness-105 sm:w-36"
        >
          Открыть
        </button>
      </form>

      <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
        <button
          type="button"
          onClick={() => onCampsiteDelta(1)}
          disabled={collected >= total}
          className="flex h-11 items-center justify-center gap-2 rounded-[var(--radius-btn)] border border-edge text-[14px] text-bone transition hover:border-copper/50 hover:bg-raised disabled:opacity-40"
        >
          <Icon name="campfire" className="h-4 w-4 text-copper" />
          Привал найден · {collected}/{total}
        </button>
        <button
          type="button"
          onClick={() => onCampsiteDelta(-1)}
          disabled={collected <= 0}
          title="Отменить последний привал"
          className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-btn)] border border-edge text-[16px] text-smoke transition hover:bg-raised disabled:opacity-40"
        >
          −
        </button>
      </div>

      {canEnd ? (
        <button
          type="button"
          onClick={onEnding}
          className="mt-3 flex h-10 w-full items-center justify-center rounded-[var(--radius-btn)] border border-copper/40 text-[13px] text-copper transition hover:bg-copper/10"
        >
          Перейти к концовке
        </button>
      ) : null}
    </section>
  )
}