"use client"

import { useState } from "react"
import type { Adventure } from "@/lib/content/adventures"
import { Icon } from "./Icon"

export function EndingPicker({
  adventure,
  isLeader,
  onOpen,
  onClose,
}: {
  adventure: Adventure
  isLeader: boolean
  onOpen: (paragraph: number) => void
  onClose: () => void
}) {
  const [chosen, setChosen] = useState<number | null>(null)

  if (!isLeader) {
    return (
      <div className="space-y-3">
        <p className="label-caps">Концовка</p>
        <p className="text-[13px] leading-relaxed text-smoke">
          Концовку открывает лидер, когда группа доходит до выхода.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="h-11 w-full rounded-[var(--radius-btn)] border border-edge text-[14px] text-bone transition hover:bg-raised"
        >
          Назад
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="label-caps">Концовка · {adventure.title}</p>
        <h2 className="mt-1 font-[family-name:var(--font-heading)] text-[22px] tracking-[-0.02em] text-bone">
          Чем всё закончилось
        </h2>
        <p className="mt-2 text-[13px] leading-relaxed text-smoke">
          Выберите исход по тому, что произошло за столом. Откроется нужный абзац книги историй — его увидят все.
        </p>
      </div>

      <div className="space-y-2">
        {adventure.endings.map((ending) => {
          const active = chosen === ending.paragraph
          return (
            <button
              key={ending.key}
              type="button"
              onClick={() => setChosen(ending.paragraph)}
              className={[
                "w-full rounded-[var(--radius-card)] border px-4 py-3 text-left transition",
                active ? "border-ice bg-ice/10" : "border-edge bg-surface hover:border-ice/40 hover:bg-raised",
              ].join(" ")}
            >
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-[14px] text-bone">{ending.label}</p>
                <span className="shrink-0 text-[11px] tabular-nums text-ash">№{ending.paragraph}</span>
              </div>
              <p className="mt-0.5 text-[12px] text-ash">{ending.hint}</p>
            </button>
          )
        })}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onClose}
          className="flex h-11 flex-1 items-center justify-center rounded-[var(--radius-btn)] border border-edge text-[14px] text-bone transition hover:bg-raised"
        >
          Отмена
        </button>
        <button
          type="button"
          disabled={chosen === null}
          onClick={() => {
            if (chosen === null) return
            onOpen(chosen)
            onClose()
          }}
          className="flex h-11 flex-[2] items-center justify-center gap-2 rounded-[var(--radius-btn)] bg-ice text-[15px] font-medium text-deep transition hover:brightness-105 disabled:opacity-40"
        >
          <Icon name="paragraph" className="h-4 w-4" />
          Открыть концовку
        </button>
      </div>
    </div>
  )
}