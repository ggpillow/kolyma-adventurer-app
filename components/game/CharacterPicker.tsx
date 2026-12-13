"use client"

import { Polaroid } from "@/components/game/polaroid"

export type CharacterOption = {
  id: string
  name: string
  role: string | null
  bio: string | null
  maxHealth: number
  maxEnergy: number
  carryingCapacity: number
  skills: string | null
  takenBy: string | null
  imageUrl?: string | null
}

const TILTS = [-1.8, 1.2, -0.6, 1.6, -1.2, 0.8, -1.5, 1.0]

export function PickFromTableNote() {
  return (
    <div className="flex gap-3 rounded-[var(--radius-card)] border border-ice/25 bg-ice/5 px-4 py-3">
      <span className="mt-0.5 text-[13px] text-glow">①</span>
      <p className="text-[13px] leading-relaxed text-smoke">
        Сначала разберите карточки персонажей за столом. Потом найдите здесь{" "}
        <span className="text-bone">ту же карточку</span>, что лежит перед вами.
      </p>
    </div>
  )
}

export function CharacterPicker({
  characters,
  value,
  onChange,
}: {
  characters: CharacterOption[]
  value: string
  onChange: (id: string) => void
}) {
  if (characters.length === 0) {
    return (
      <p className="rounded-[var(--radius-card)] border border-dashed border-edge bg-surface/50 px-4 py-10 text-center text-[13px] text-ash">
        Героев нет. Запусти <span className="text-bone">npx prisma db seed</span>
      </p>
    )
  }

  const selected = characters.find((character) => character.id === value) ?? null

  return (
    <div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-6 px-1 pt-2 sm:grid-cols-3">
        {characters.map((character, index) => {
          const taken = Boolean(character.takenBy)

          return (
            <button
              key={character.id}
              type="button"
              disabled={taken}
              aria-pressed={character.id === value}
              onClick={() => onChange(character.id)}
              className="text-left outline-none disabled:cursor-not-allowed"
            >
              <Polaroid
                name={character.name}
                role={character.role}
                imageUrl={character.imageUrl}
                tilt={TILTS[index % TILTS.length]}
                selected={character.id === value}
                muted={taken}
                stamp={taken ? "занят" : null}
                footer={
                  <p className="mt-1.5 flex gap-2.5 text-[10px] tabular-nums text-[#4b5157]">
                    <span>HP {character.maxHealth}</span>
                    <span>EN {character.maxEnergy}</span>
                    <span>груз {character.carryingCapacity}</span>
                  </p>
                }
              />
              {taken ? (
                <p className="mt-2 truncate text-center text-[11px] text-ash">у {character.takenBy}</p>
              ) : null}
            </button>
          )
        })}
      </div>

      {selected ? (
        <div className="mt-6 rounded-[var(--radius-card)] border border-edge bg-surface p-4 edge-cold">
          <p className="text-[14px] text-bone">
            {selected.name}
            <span className="text-ash"> · {selected.role ?? "выживший"}</span>
          </p>
          {selected.skills ? (
            <p className="mt-1 text-[13px] leading-relaxed text-smoke">{selected.skills}</p>
          ) : null}
          {selected.bio ? (
            <p className="mt-2 font-[family-name:var(--font-story)] text-[14px] leading-relaxed text-ash">
              {selected.bio}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}