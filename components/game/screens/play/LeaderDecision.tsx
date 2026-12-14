'use client'

import type { Choice } from './helpers'

export function LeaderDecision({
  choices,
  decided,
  hasPicked,
  onDecide,
  onRedecide,
}: {
  choices: Choice[]
  decided: boolean
  hasPicked: boolean
  onDecide: (choiceId: string) => void
  onRedecide: () => void
}) {
  if (decided && hasPicked) {
    return (
      <div className="mt-4">
        <button
          type="button"
          onClick={onRedecide}
          className="border-edge text-smoke hover:bg-raised h-10 rounded-[var(--radius-btn)] border px-4 text-[13px] transition"
        >
          Изменить решение
        </button>
      </div>
    )
  }
  return (
    <div className="mt-4">
      <p className="label-caps mb-2">Решение лидера</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {choices.map((choice) => (
          <button
            key={choice.id}
            type="button"
            onClick={() => onDecide(choice.id)}
            className="bg-ice text-deep flex min-h-11 items-center justify-center rounded-[var(--radius-btn)] px-3 text-center text-[14px] font-medium transition hover:brightness-105"
          >
            {choice.label}
          </button>
        ))}
      </div>
    </div>
  )
}
