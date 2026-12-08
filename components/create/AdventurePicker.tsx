"use client"

import { ADVENTURES } from "@/lib/content/adventures"

export function AdventurePicker({
  selected,
  onSelect,
}: {
  selected: string | null
  onSelect: (slug: string) => void
}) {
  return (
    <div className="space-y-4">
      <div>
        <p className="label-caps">Куда идём</p>
        <h1 className="mt-1 font-[family-name:var(--font-heading)] text-[26px] leading-tight tracking-[-0.03em] text-bone">
          Выберите приключение
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-smoke">
          Сейчас играются «Дождь» и «Перевал». Остальные истории готовятся.
        </p>
      </div>

      <ul className="space-y-2">
        {ADVENTURES.map((adventure) => {
          const ready = adventure.status === "ready"
          const active = adventure.slug === selected

          return (
            <li key={adventure.slug}>
              <button
                type="button"
                disabled={!ready}
                onClick={() => onSelect(adventure.slug)}
                className={[
                  "w-full rounded-[var(--radius-card)] border px-4 py-3.5 text-left transition",
                  active ? "border-ice bg-ice/10" : "border-edge bg-surface",
                  ready ? "hover:border-ice/40 hover:bg-raised" : "opacity-45",
                ].join(" ")}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[15px] text-bone">
                    {adventure.title}
                    <span className="ml-2 text-[11px] text-ash">{adventure.symbol}</span>
                  </p>
                  <span
                    className={[
                      "shrink-0 rounded-full px-2 py-0.5 text-[10px] uppercase tracking-[0.06em]",
                      ready ? "bg-ice/15 text-glow" : "bg-copper/15 text-copper",
                    ].join(" ")}
                  >
                    {ready ? adventure.difficultyLabel : "в разработке"}
                  </span>
                </div>
                <p className="mt-1 text-[12px] leading-relaxed text-smoke">{adventure.tagline}</p>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}