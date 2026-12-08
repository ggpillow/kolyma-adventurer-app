"use client"

import { useState } from "react"
import type { Snapshot } from "@/lib/client/useTable"
import { leaderOf } from "@/lib/client/leader"
import { Icon } from "@/components/game/Icon"
import { PolaroidThumb } from "@/components/game/Polaroid"
import { LeaderPassSheet } from "@/components/game/LeaderPassSheet"

export function PartyScreen({
  snapshot,
  meId,
  emit,
}: {
  snapshot: Snapshot
  meId: string
  emit: (event: string, payload?: unknown) => void
}) {
  const [passing, setPassing] = useState(false)
  const leader = leaderOf(snapshot)
  const isLeader = leader?.id === meId
  const paragraph = snapshot.paragraph
  const ordered = [...snapshot.participants].sort((a, b) => a.seat - b.seat)
  const nameOf = (id: string) => snapshot.participants.find((participant) => participant.id === id)?.name ?? "—"

  return (
    <div className="space-y-4">
      <section className="rounded-[var(--radius-card)] border border-copper/35 bg-copper/5 p-5">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-copper/60 text-copper">
            <Icon name="token" className="h-7 w-7" />
          </span>
          <div className="min-w-0">
            <p className="label-caps">Жетон лидера</p>
            <p className="mt-0.5 truncate font-[family-name:var(--font-heading)] text-[22px] tracking-[-0.02em] text-bone">
              {isLeader ? "У вас" : leader?.name ?? "—"}
            </p>
            <p className="text-[12px] text-ash">
              круг {snapshot.session.round} · привалы {snapshot.session.campsitesCollected}/{snapshot.session.campsitesTotal}
            </p>
          </div>
        </div>

        {isLeader ? (
          <button
            type="button"
            onClick={() => setPassing(true)}
            className="mt-4 flex h-11 w-full items-center justify-center rounded-[var(--radius-btn)] bg-copper text-[14px] font-medium text-deep transition hover:brightness-105"
          >
            Передать жетон
          </button>
        ) : (
          <p className="mt-3 text-[12px] leading-relaxed text-ash">
            Лидер открывает абзацы, отмечает привалы и принимает решение после голосования.
          </p>
        )}
      </section>

      <section className="overflow-hidden rounded-[var(--radius-card)] border border-edge bg-surface edge-cold">
        <div className="border-b border-edge px-4 py-3">
          <p className="label-caps">По часовой стрелке</p>
        </div>
        {ordered.map((participant) => {
          const hero = participant.characters[0]
          const current = participant.id === leader?.id
          return (
            <div
              key={participant.id}
              className={[
                "flex items-center gap-3 border-b border-edge px-4 py-3 last:border-b-0",
                participant.id === meId ? "bg-raised/40" : "",
              ].join(" ")}
            >
              <PolaroidThumb name={hero?.name ?? participant.name} size={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] text-bone">
                  {participant.name}
                  {participant.id === meId ? <span className="ml-1.5 text-[10px] text-ash">вы</span> : null}
                </p>
                <p className="truncate text-[11px] text-ash">
                  {hero ? `${hero.name} · ${hero.role ?? "выживший"}` : "без героя"}
                </p>
              </div>
              {current ? (
                <span className="text-copper" title="Жетон лидера">
                  <Icon name="token" className="h-5 w-5" />
                </span>
              ) : null}
            </div>
          )
        })}
      </section>

      {paragraph && paragraph.choices.length > 0 ? (
        <section className="rounded-[var(--radius-card)] border border-edge bg-surface edge-cold">
          <div className="border-b border-edge px-4 py-3">
            <p className="label-caps">Голоса · абзац {paragraph.number}</p>
          </div>
          <div className="divide-y divide-edge">
            {paragraph.choices.map((choice) => (
              <div key={choice.id} className="px-4 py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[13px] text-bone">{choice.label}</p>
                  <span className="text-[12px] tabular-nums text-ash">{choice.votes}</span>
                </div>
                <p className="mt-1 text-[11px] text-ash">
                  {choice.voters.length === 0 ? "никто" : choice.voters.map(nameOf).join(", ")}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {passing ? (
        <LeaderPassSheet
          snapshot={snapshot}
          meId={meId}
          onPass={(id) => emit("leader:pass", { toParticipantId: id })}
          onClose={() => setPassing(false)}
        />
      ) : null}
    </div>
  )
}