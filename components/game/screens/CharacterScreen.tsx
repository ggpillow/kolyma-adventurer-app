"use client"

import { useMemo } from "react"
import type { Snapshot } from "@/lib/client/useTable"
import { Polaroid } from "@/components/game/Polaroid"
import { heroByRef } from "@/lib/content/characters"
import { memoryDeck } from "@/lib/content/memories"

export function CharacterScreen({ snapshot, meId, code }: { snapshot: Snapshot; meId: string; code: string }) {
  const me = snapshot.participants.find((participant) => participant.id === meId)
  const state = me?.characters[0]
  const hero = heroByRef(state?.name) ?? heroByRef(state?.characterId)

  const deck = useMemo(
    () => (state ? memoryDeck(state.role, `${code}:${state.characterId}`) : []),
    [state, code],
  )

  if (!state) {
    return (
      <div className="rounded-[var(--radius-card)] border border-dashed border-edge bg-surface/50 p-8 text-center">
        <p className="text-[14px] text-smoke">Герой не выбран</p>
      </div>
    )
  }

  const round = snapshot.session.round
  const memories = deck.slice(0, Math.min(deck.length, Math.max(1, round)))

  const stats = [
    { label: "Здоровье", value: hero?.health ?? state.maxHealth },
    { label: "Энергия", value: hero?.energy ?? state.maxEnergy },
    { label: "Сила", value: hero?.strength ?? "—" },
    { label: "Травмы", value: "до 3" },
  ]

  return (
    <div className="space-y-5">
      <section className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
        <div className="w-[200px] shrink-0 pt-2 sm:w-[220px]">
          <Polaroid name={state.name} role={state.role} tilt={-2} />
        </div>

        <div className="w-full min-w-0 flex-1">
          <p className="label-caps">Ваш герой</p>
          <h1 className="mt-1 font-[family-name:var(--font-heading)] text-[28px] leading-tight tracking-[-0.03em] text-bone">
            {state.name}
          </h1>
          <p className="text-[13px] text-ash">
            {hero?.startItem ? `стартовый предмет: ${hero.startItem}` : "без стартового предмета"}
          </p>

          <dl className="mt-4 grid grid-cols-4 gap-px overflow-hidden rounded-[12px] border border-edge bg-edge">
            {stats.map((stat) => (
              <div key={stat.label} className="bg-surface px-2 py-2.5 text-center">
                <dd className="text-[18px] tabular-nums text-bone">{stat.value}</dd>
                <dt className="mt-0.5 text-[10px] uppercase tracking-[0.06em] text-ash">{stat.label}</dt>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-[11px] text-ash">Максимумы. Текущие значения отмечайте жетонами на планшете.</p>
        </div>
      </section>

      {hero ? (
        <section className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-[12px] border border-ice/25 bg-ice/5 px-4 py-3">
            <p className="label-caps text-glow">Умение · {hero.skill.name}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-smoke">{hero.skill.text}</p>
          </div>
          <div className="rounded-[12px] border border-copper/30 bg-copper/5 px-4 py-3">
            <p className="label-caps text-copper">Слабость · {hero.weakness.name}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-smoke">{hero.weakness.text}</p>
          </div>
        </section>
      ) : null}

      {hero ? (
        <section className="rounded-[var(--radius-card)] border border-edge bg-surface p-5 edge-cold">
          <p className="label-caps">Предыстория</p>
          <p className="mt-3 font-[family-name:var(--font-story)] text-[16px] leading-[1.7] text-bone">{hero.bio}</p>
        </section>
      ) : null}

      <section className="rounded-[var(--radius-card)] border border-edge bg-surface p-5 edge-cold">
        <div className="flex items-baseline justify-between">
          <p className="label-caps">Воспоминания</p>
          <span className="text-[11px] text-ash">
            {memories.length} из {deck.length}
          </span>
        </div>

        <ol className="mt-3 space-y-4">
          {memories.map((memory, index) => {
            const fresh = round > 1 && index === memories.length - 1
            return (
              <li key={memory}>
                {fresh ? (
                  <span className="mb-1 inline-block rounded-full bg-copper/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-copper">
                    круг {round}
                  </span>
                ) : null}
                <p className="font-[family-name:var(--font-story)] text-[15px] leading-[1.65] text-smoke">{memory}</p>
              </li>
            )
          })}
        </ol>

        {memories.length < deck.length ? (
          <p className="mt-4 text-[12px] text-ash">Новое воспоминание придёт в следующем круге.</p>
        ) : null}
      </section>
    </div>
  )
}