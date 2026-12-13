"use client"

import type { Snapshot } from "@/lib/client/useTable"
import { leaderOf } from "@/lib/client/leader"
import { Icon } from "./Icon"
import { PolaroidThumb } from "@/components/game/polaroid"

export function PartyAside({ snapshot, meId }: { snapshot: Snapshot; meId: string }) {
  const leader = leaderOf(snapshot)
  const ordered = [...snapshot.participants].sort((a, b) => a.seat - b.seat)
  const { round, campsitesCollected, campsitesTotal } = snapshot.session

  return (
    <div className="space-y-3">
      <section className="rounded-[var(--radius-card)] border border-edge bg-surface p-4 edge-cold">
        <div className="flex items-center justify-between">
          <p className="label-caps">Круг {round}</p>
          <div className="flex gap-0.5">
            {Array.from({ length: campsitesTotal }).map((_, index) => (
              <span key={index} className={index < campsitesCollected ? "text-copper" : "text-edge"}>
                <Icon name="campfire" className="h-4 w-4" />
              </span>
            ))}
          </div>
        </div>
        <p className="mt-2 text-[12px] text-ash">
          Привалы {campsitesCollected} из {campsitesTotal}
          {snapshot.pursuers.length > 0 ? ` · преследователей ${snapshot.pursuers.length}` : ""}
        </p>
      </section>

      <section className="overflow-hidden rounded-[var(--radius-card)] border border-edge bg-surface edge-cold">
        <div className="flex items-center justify-between border-b border-edge px-4 py-3">
          <p className="label-caps">За столом</p>
          <p className="text-[11px] text-ash">по часовой</p>
        </div>

        {ordered.map((participant) => {
          const hero = participant.characters[0]
          const isMe = participant.id === meId
          const current = participant.id === leader?.id

          return (
            <div
              key={participant.id}
              className={[
                "flex items-center gap-2.5 border-b border-edge px-4 py-2.5 last:border-b-0",
                isMe ? "bg-raised/40" : "",
              ].join(" ")}
            >
              <PolaroidThumb name={hero?.name ?? participant.name} size={28} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] text-bone">
                  {participant.name}
                  {isMe ? <span className="ml-1.5 text-[10px] text-ash">вы</span> : null}
                </p>
                <p className="truncate text-[11px] text-ash">{hero ? hero.name : "без героя"}</p>
              </div>
              {current ? (
                <span className="shrink-0 text-copper" title="Жетон лидера">
                  <Icon name="token" className="h-4 w-4" />
                </span>
              ) : null}
            </div>
          )
        })}
      </section>

      <section className="rounded-[var(--radius-card)] border border-edge bg-surface p-4 edge-cold">
        <p className="label-caps">Порядок хода</p>
        <p className="mt-2 text-[12px] leading-relaxed text-smoke">
          Лидер переворачивает тайл и открывает абзац по номеру. Все голосуют, решает лидер. В конце круга
          жетон уходит следующему по часовой.
        </p>
      </section>
    </div>
  )
}