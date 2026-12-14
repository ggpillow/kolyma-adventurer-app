'use client'

import { useState } from 'react'
import { Sheet } from '@/components/ui/Sheet'
import { PolaroidThumb } from '@/components/game/polaroid'
import type { Snapshot } from '@/lib/client/useTable'
import type { StoredSeat } from '@/lib/client/storage'

type Participant = Snapshot['participants'][number]
type Hero = Participant['characters'][number]

// ─── Чистые хелперы ─────────────────────────────────────────────────

function findParticipant(
  participants: Snapshot['participants'],
  id: string,
): Participant | undefined {
  return participants.find((participant) => participant.id === id)
}

function findSeatName(seats: StoredSeat[], id: string): string | undefined {
  return seats.find((seat) => seat.participantId === id)?.name
}

function activeDisplayName(
  participants: Snapshot['participants'],
  seats: StoredSeat[],
  id: string,
): string {
  const participantName = findParticipant(participants, id)?.name
  if (participantName) return participantName
  const seatNameValue = findSeatName(seats, id)
  if (seatNameValue) return seatNameValue
  return 'Игрок'
}

function seatName(participant: Participant | undefined, seat: StoredSeat): string {
  if (participant) return participant.name
  if (seat.name) return seat.name
  return 'Игрок'
}

function thumbName(
  hero: Hero | undefined,
  participant: Participant | undefined,
  seat: StoredSeat,
): string {
  if (hero) return hero.name
  if (participant) return participant.name
  if (seat.name) return seat.name
  return '?'
}

function skillLine(hero: Hero | undefined): string {
  if (!hero) return 'без героя'
  if (!hero.role) return hero.name
  return `${hero.name} · ${hero.role}`
}

function rowClass(current: boolean): string {
  const base =
    'flex w-full items-center gap-3 rounded-[12px] border px-3 py-2.5 text-left transition'
  if (current) return `${base} border-ice bg-ice/10`
  return `${base} border-edge bg-surface hover:border-ice/40 hover:bg-raised`
}

function isLeaderSeat(participant: Participant | undefined, leaderSeat: number): boolean {
  if (!participant) return false
  return participant.seat === leaderSeat
}

// ─── Badges ─────────────────────────────────────────────────────────

function Badges({ leader, current }: { leader: boolean; current: boolean }) {
  if (!leader && !current) return null
  return (
    <>
      {leader ? (
        <span className="bg-copper/15 text-copper shrink-0 rounded-full px-2 py-0.5 text-[9px] font-semibold tracking-[0.08em] uppercase">
          лидер
        </span>
      ) : null}
      {current ? <span className="text-glow shrink-0 text-[11px]">сейчас</span> : null}
    </>
  )
}

// ─── SeatRow: одна строка списка ────────────────────────────────────

function SeatRow({
  seat,
  participant,
  current,
  leader,
  onSelect,
}: {
  seat: StoredSeat
  participant: Participant | undefined
  current: boolean
  leader: boolean
  onSelect: () => void
}) {
  const hero = participant?.characters[0]
  return (
    <button type="button" onClick={onSelect} className={rowClass(current)}>
      <PolaroidThumb name={thumbName(hero, participant, seat)} size={38} />
      <div className="min-w-0 flex-1">
        <p className="text-bone truncate text-[14px]">{seatName(participant, seat)}</p>
        <p className="text-ash truncate text-[11px]">{skillLine(hero)}</p>
      </div>
      <Badges leader={leader} current={current} />
    </button>
  )
}

// ─── SeatSwitcher: кнопка + шторка ──────────────────────────────────

export function SeatSwitcher({
  seats,
  activeId,
  participants,
  leaderSeat,
  onSwitch,
}: {
  seats: StoredSeat[]
  activeId: string
  participants: Snapshot['participants']
  leaderSeat: number
  onSwitch: (participantId: string) => void
}) {
  const [open, setOpen] = useState(false)
  const activeName = activeDisplayName(participants, seats, activeId)

  function selectSeat(participantId: string) {
    if (participantId !== activeId) onSwitch(participantId)
    setOpen(false)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="border-edge bg-surface text-bone hover:border-ice/40 flex h-8 max-w-[160px] items-center gap-1.5 rounded-[8px] border px-2.5 text-[12px] transition"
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
              const participant = findParticipant(participants, seat.participantId)
              return (
                <SeatRow
                  key={seat.participantId}
                  seat={seat}
                  participant={participant}
                  current={seat.participantId === activeId}
                  leader={isLeaderSeat(participant, leaderSeat)}
                  onSelect={() => selectSeat(seat.participantId)}
                />
              )
            })}
          </div>
        </Sheet>
      ) : null}
    </>
  )
}
