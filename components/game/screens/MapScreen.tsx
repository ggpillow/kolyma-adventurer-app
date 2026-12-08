"use client"

import { useMemo } from "react"
import type { Snapshot } from "@/lib/client/useTable"
import { generateField } from "@/lib/content/fieldMap"
import { FieldMap } from "@/components/game/FieldMap"

const LEGEND = [
  { kind: "start", label: "Палатка", hint: "старт отряда" },
  { kind: "camp", label: "Костёр", hint: "привал" },
  { kind: "event", label: "Знак вопроса", hint: "событие, тайл с абзацем" },
  { kind: "pursuer", label: "Бегущий", hint: "откуда выходит преследователь" },
] as const

const LEVELS = [
  { color: "bg-[#5f7d3c]", label: "Зелёный", hint: "почти безопасно" },
  { color: "bg-[#8a8a3c]", label: "Жёлтый", hint: "первые проблемы" },
  { color: "bg-[#a87334]", label: "Оранжевый", hint: "опасность на каждом шагу" },
  { color: "bg-[#8f4436]", label: "Красный", hint: "последний рывок" },
] as const

export function MapScreen({
  snapshot,
  onNext,
  onBack,
}: {
  snapshot: Snapshot
  onNext: () => void
  onBack: () => void
}) {
  const layout = useMemo(
    () =>
      generateField({
        seed: `${snapshot.session.code}:${snapshot.adventure.slug}`,
        campsites: snapshot.session.campsitesTotal,
        players: snapshot.participants.length,
      }),
    [snapshot.session.code, snapshot.adventure.slug, snapshot.session.campsitesTotal, snapshot.participants.length],
  )

  const count = (kind: string) => layout.tokens.filter((token) => token.kind === kind).length

  return (
    <div className="space-y-5">
      <div>
        <p className="label-caps">Подготовка · схема поля</p>
        <h1 className="mt-1 font-[family-name:var(--font-heading)] text-[28px] leading-tight tracking-[-0.03em] text-bone">
          Разложите тайлы
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-smoke">
          {layout.tiles} больших гексов рубашкой вверх. Жетоны — как на схеме. У всех за столом схема одинаковая,
          в следующей партии будет другая.
        </p>
      </div>

      <ul className="grid gap-2 sm:grid-cols-2">
        {LEVELS.map((level) => (
          <li key={level.label} className="flex items-center gap-2 rounded-[12px] border border-edge bg-surface px-4 py-2.5">
            <span className={["h-3 w-3 rounded-sm", level.color].join(" ")} />
            <span className="text-[13px] text-bone">
              {level.label} <span className="text-ash">— {level.hint}</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="rounded-[var(--radius-card)] border border-edge bg-[#141c14] p-3 sm:p-5">
        <FieldMap layout={layout} />
      </div>

      <ul className="grid gap-2 sm:grid-cols-2">
        {LEGEND.map((item) => (
          <li key={item.kind} className="flex items-baseline justify-between gap-3 rounded-[12px] border border-edge bg-surface px-4 py-2.5">
            <span className="text-[13px] text-bone">
              {item.label} <span className="text-ash">— {item.hint}</span>
            </span>
            <span className="text-[13px] tabular-nums text-smoke">×{count(item.kind)}</span>
          </li>
        ))}
      </ul>

      <p className="text-[12px] text-ash">Путь от палатки через все костры ≈ {layout.route} клеток.</p>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onBack}
          className="flex h-12 flex-1 items-center justify-center rounded-[var(--radius-btn)] border border-edge text-[14px] text-bone transition hover:bg-raised"
        >
          Назад
        </button>
        <button
          type="button"
          onClick={onNext}
          className="flex h-12 flex-[2] items-center justify-center rounded-[var(--radius-btn)] bg-ice text-[15px] font-medium text-deep transition hover:brightness-105"
        >
          Поле готово
        </button>
      </div>
    </div>
  )
}