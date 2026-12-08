"use client"

import { useState } from "react"
import type { Snapshot } from "@/lib/client/useTable"
import { TIER_TITLES, legendsFor, type LegendTier } from "@/lib/content/legends"
import { adventureFor } from "@/lib/content/adventures"
import { Icon } from "@/components/game/Icon"

const ORDER: LegendTier[] = ["boss", "land", "people"]

export function LegendsScreen({ snapshot }: { snapshot: Snapshot }) {
  const adventure = adventureFor(snapshot.adventure.slug)
  const legends = legendsFor(snapshot.adventure.slug)
  const [open, setOpen] = useState<string | null>(null)

  const round = snapshot.session.round
  const unlocked = legends.filter((legend) => round >= legend.order).length

  return (
    <div className="space-y-4">
      <div>
        <p className="label-caps">База знаний</p>
        <h1 className="mt-1 font-[family-name:var(--font-heading)] text-[26px] leading-tight tracking-[-0.03em] text-bone">
          {adventure?.title ?? snapshot.adventure.title}
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-smoke">
          Открыто {unlocked} из {legends.length}. Записи появляются по кругам: сначала босс, потом место, потом народ.
        </p>
      </div>

      {ORDER.map((tier) => {
        const items = legends.filter((legend) => legend.tier === tier)
        if (items.length === 0) return null

        return (
          <section key={tier}>
            <p className="label-caps mb-2">{TIER_TITLES[tier]}</p>

            <ul className="space-y-2">
              {items.map((legend) => {
                const available = round >= legend.order
                const expanded = open === legend.slug

                if (!available) {
                  return (
                    <li
                      key={legend.slug}
                      className="flex items-center gap-3 rounded-[var(--radius-card)] border border-dashed border-edge bg-surface/40 px-4 py-3"
                    >
                      <span className="text-ash">
                        <Icon name="legend" className="h-5 w-5" />
                      </span>
                      <p className="flex-1 text-[13px] text-ash">Откроется в круге {legend.order}</p>
                    </li>
                  )
                }

                return (
                  <li
                    key={legend.slug}
                    className="overflow-hidden rounded-[var(--radius-card)] border border-edge bg-surface edge-cold"
                  >
                    <button
                      type="button"
                      onClick={() => setOpen(expanded ? null : legend.slug)}
                      className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-raised/50"
                    >
                      <span className="mt-0.5 shrink-0 text-copper">
                        <Icon name="legend" className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] text-bone">{legend.name}</span>
                        <span className="block text-[11px] uppercase tracking-[0.06em] text-ash">{legend.caption}</span>
                      </span>
                      <span className="mt-1 shrink-0 text-ash">{expanded ? "−" : "+"}</span>
                    </button>

                    {expanded ? (
                      <div className="border-t border-edge px-4 py-4">
                        <div className="space-y-3">
                          {legend.body.map((line, index) => (
                            <p
                              key={index}
                              className="font-[family-name:var(--font-story)] text-[15px] leading-[1.68] text-smoke"
                            >
                              {line}
                            </p>
                          ))}
                        </div>

                        <div className="mt-4 rounded-[12px] border border-ice/25 bg-ice/5 px-4 py-3">
                          <p className="label-caps text-glow">В партии</p>
                          <p className="mt-1 text-[13px] leading-relaxed text-smoke">{legend.inGame}</p>
                        </div>

                        <p className="mt-3 text-[11px] leading-relaxed text-ash">{legend.source}</p>
                      </div>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}

      {adventure?.missing ? (
        <p className="rounded-[var(--radius-card)] border border-dashed border-copper/40 bg-copper/5 px-4 py-3 text-[12px] leading-relaxed text-copper">
          {adventure.missing}
        </p>
      ) : null}

      <p className="text-[11px] leading-relaxed text-ash">
        Тексты — литературная обработка для игры, а не изложение традиции. У каждой записи указан источник.
      </p>
    </div>
  )
}