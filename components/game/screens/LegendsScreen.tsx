'use client'

import { useState } from 'react'
import type { Snapshot } from '@/lib/client/useTable'
import { TIER_TITLES, legendsFor, type LegendTier } from '@/lib/content/legends'
import { adventureFor } from '@/lib/content/adventures'
import { Icon } from '@/components/game/Icon'

const ORDER: LegendTier[] = ['boss', 'land', 'people']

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
        <h1 className="text-bone mt-1 font-[family-name:var(--font-heading)] text-[26px] leading-tight tracking-[-0.03em]">
          {adventure?.title ?? snapshot.adventure.title}
        </h1>
        <p className="text-smoke mt-2 text-[13px] leading-relaxed">
          Открыто {unlocked} из {legends.length}. Записи появляются по кругам: сначала босс, потом
          место, потом народ.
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
                      className="border-edge bg-surface/40 flex items-center gap-3 rounded-[var(--radius-card)] border border-dashed px-4 py-3"
                    >
                      <span className="text-ash">
                        <Icon name="legend" className="h-5 w-5" />
                      </span>
                      <p className="text-ash flex-1 text-[13px]">
                        Откроется в круге {legend.order}
                      </p>
                    </li>
                  )
                }

                return (
                  <li
                    key={legend.slug}
                    className="border-edge bg-surface edge-cold overflow-hidden rounded-[var(--radius-card)] border"
                  >
                    <button
                      type="button"
                      onClick={() => setOpen(expanded ? null : legend.slug)}
                      className="hover:bg-raised/50 flex w-full items-start gap-3 px-4 py-3.5 text-left transition"
                    >
                      <span className="text-copper mt-0.5 shrink-0">
                        <Icon name="legend" className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="text-bone block truncate text-[15px]">{legend.name}</span>
                        <span className="text-ash block text-[11px] tracking-[0.06em] uppercase">
                          {legend.caption}
                        </span>
                      </span>
                      <span className="text-ash mt-1 shrink-0">{expanded ? '−' : '+'}</span>
                    </button>

                    {expanded ? (
                      <div className="border-edge border-t px-4 py-4">
                        <div className="space-y-3">
                          {legend.body.map((line, index) => (
                            <p
                              key={index}
                              className="text-smoke font-[family-name:var(--font-story)] text-[15px] leading-[1.68]"
                            >
                              {line}
                            </p>
                          ))}
                        </div>

                        <div className="border-ice/25 bg-ice/5 mt-4 rounded-[12px] border px-4 py-3">
                          <p className="label-caps text-glow">В партии</p>
                          <p className="text-smoke mt-1 text-[13px] leading-relaxed">
                            {legend.inGame}
                          </p>
                        </div>

                        <p className="text-ash mt-3 text-[11px] leading-relaxed">{legend.source}</p>
                      </div>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}

      <p className="text-ash text-[11px] leading-relaxed">
        Тексты — литературная обработка для игры, а не изложение традиции. У каждой записи указан
        источник.
      </p>
    </div>
  )
}
