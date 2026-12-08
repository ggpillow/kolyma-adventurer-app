"use client"

import { useState } from "react"
import { Sheet } from "@/components/ui/Sheet"
import { PolaroidThumb } from "./Polaroid"
import type { Snapshot } from "@/lib/client/useTable"
import type { StoredSeat } from "@/lib/client/storage"

export function SeatSwitcher({
  seats,
  activeId,
  participants,
  leaderSeat,
  onSwitch,
}: {
  seats: StoredSeat[]
  activeId: string
  participants: Snapshot["participants"]
  leaderSeat: number
  onSwitch: (participantId: string) => void
}) {
  const [open, setOpen] = useState(false)

  const find = (id: string) => participants.find((participant) => participant.id === id)
  const activeName =
    find(activeId)?.name ?? seats.find((seat) => seat.participantId === activeId)?.name ?? "Игрок"

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-8 max-w-[160px] items-center gap-1.5 rounded-[8px] border border-edge bg-surface px-2.5 text-[12px] text-bone transition hover:border-ice/40"
      >
        <span className="text-ash">ходит</span>
        <span className="truncate">{activeName}</span>
        <span className="text-ash">▾</span>
      </button>

      {open ? (
        <Sheet
          title="Кто держит устройство"
          description="Действия и голоса идут от имени выбранного игрока"
          onClose={() => setOpen(false)}
        >
          <div className="space-y-1.5">
            {seats.map((seat) => {
              const participant = find(seat.participantId)
              const hero = participant?.characters[0]
              const current = seat.participantId === activeId
              const leader = participant?.seat === leaderSeat

              return (
                <button
                  key={seat.participantId}
                  type="button"
                  onClick={() => {
                    if (!current) onSwitch(seat.participantId)
                    setOpen(false)
                  }}
                  className={[
                    "flex w-full items-center gap-3 rounded-[12px] border px-3 py-2.5 text-left transition",
                    current ? "border-ice bg-ice/10" : "border-edge bg-surface hover:border-ice/40 hover:bg-raised",
                  ].join(" ")}
                >
                  <PolaroidThumb name={hero?.name ?? participant?.name ?? seat.name ?? "?"} size={38} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] text-bone">{participant?.name ?? seat.name ?? "Игрок"}</p>
                    <p className="truncate text-[11px] text-ash">
                      {hero ? `${hero.name} · ${hero.role ?? "выживший"}` : "без героя"}
                    </p>
                  </div>
                  {leader ? (
                    <span className="shrink-0 rounded-full bg-copper/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-copper">
                      лидер
                    </span>
                  ) : null}
                  {current ? <span className="shrink-0 text-[11px] text-glow">сейчас</span> : null}
                </button>
              )
            })}
          </div>
        </Sheet>
      ) : null}
    </>
  )
}