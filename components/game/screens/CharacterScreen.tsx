"use client"

import { useMemo } from "react"
import type { Snapshot } from "@/lib/client/useTable"
import { Polaroid } from "@/components/game/polaroid"
import { heroByRef } from "@/lib/content/characters"
import { memoryDeck } from "@/lib/content/memories"
import { SkillWeakness } from "@/components/game/SkillWeaknes"
import { MemoryList } from "@/components/game/MemoryList"

// ─── Типы ────────────────────────────────────────────────────────────

type Participant = Snapshot["participants"][number]
type Character = Participant["characters"][number]
type Hero = NonNullable<ReturnType<typeof heroByRef>>
type StatValue = string | number

/** Всё, что компоненту нужно для отрисовки — уже разобранное. */
type CharacterView = {
  name: string
  role: string | null
  startItem: string | null
  bio: string | null
  hero: Hero | null
  stats: { label: string; value: StatValue }[]
  memories: string[]
  deckSize: number
  round: number
}

// ─── Чистые хелперы (вся логика «что если нет» — здесь) ──────────────

function orNull<T>(value: T | undefined): T | null {
  if (value === undefined) return null
  return value
}

function statValue(value: string | number | undefined, fallback: StatValue): StatValue {
  if (value !== undefined) return value
  return fallback
}

function findCharacter(snapshot: Snapshot, meId: string): Character | undefined {
  const me = snapshot.participants.find((p) => p.id === meId)
  if (!me) return undefined
  return me.characters[0]
}

function resolveHero(state: Character | undefined): Hero | null {
  if (!state) return null
  const byName = heroByRef(state.name)
  if (byName) return byName
  const byId = heroByRef(state.characterId)
  if (byId) return byId
  return null
}

function buildDeck(state: Character | undefined, code: string): string[] {
  if (!state) return []
  return memoryDeck(state.role, `${code}:${state.characterId}`)
}

function buildStats(hero: Hero | null, maxHealth: number, maxEnergy: number) {
  return [
    { label: "Здоровье", value: statValue(hero?.health, maxHealth) },
    { label: "Энергия", value: statValue(hero?.energy, maxEnergy) },
    { label: "Сила", value: statValue(hero?.strength, "—") },
    { label: "Травмы", value: "до 3" },
  ]
}

function buildMemories(deck: string[], round: number): string[] {
  const visible = Math.max(1, round)
  const limit = Math.min(deck.length, visible)
  return deck.slice(0, limit)
}

function buildCharacterView(
  snapshot: Snapshot,
  meId: string,
  code: string,
): CharacterView | null {
  const state = findCharacter(snapshot, meId)
  if (!state) return null

  const hero = resolveHero(state)
  const deck = buildDeck(state, code)
  const round = snapshot.session.round

  return {
    name: state.name,
    role: orNull(state.role),
    startItem: orNull(hero?.startItem),
    bio: orNull(hero?.bio),
    hero,
    stats: buildStats(hero, state.maxHealth, state.maxEnergy),
    memories: buildMemories(deck, round),
    deckSize: deck.length,
    round,
  }
}

// ─── Презентационные компоненты ──────────────────────────────────────

function StatTile({ label, value }: { label: string; value: StatValue }) {
  return (
    <div className="bg-surface px-2 py-2.5 text-center">
      <dd className="text-[18px] tabular-nums text-bone">{value}</dd>
      <dt className="mt-0.5 text-[10px] uppercase tracking-[0.06em] text-ash">{label}</dt>
    </div>
  )
}

function StatsGrid({ stats }: { stats: { label: string; value: StatValue }[] }) {
  return (
    <dl className="mt-4 grid grid-cols-4 gap-px overflow-hidden rounded-[12px] border border-edge bg-edge">
      {stats.map((stat) => (
        <StatTile key={stat.label} label={stat.label} value={stat.value} />
      ))}
    </dl>
  )
}

function StartItemText({ startItem }: { startItem: string | null }) {
  if (!startItem) return <p className="text-[13px] text-ash">без стартового предмета</p>
  return <p className="text-[13px] text-ash">{`стартовый предмет: ${startItem}`}</p>
}

function HeroPanel({
  name,
  role,
  startItem,
  stats,
}: {
  name: string
  role: string | null
  startItem: string | null
  stats: { label: string; value: StatValue }[]
}) {
  return (
    <section className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
      <div className="w-[200px] shrink-0 pt-2 sm:w-[220px]">
        <Polaroid name={name} role={role ?? "выживший"} tilt={-2} />
      </div>

      <div className="w-full min-w-0 flex-1">
        <p className="label-caps">Ваш герой</p>
        <h1 className="mt-1 font-[family-name:var(--font-heading)] text-[28px] leading-tight tracking-[-0.03em] text-bone">
          {name}
        </h1>
        <StartItemText startItem={startItem} />
        <StatsGrid stats={stats} />
        <p className="mt-2 text-[11px] text-ash">
          Максимумы. Текущие значения отмечайте жетонами на планшете.
        </p>
      </div>
    </section>
  )
}

function BioSection({ bio }: { bio: string | null }) {
  if (!bio) return null
  return (
    <section className="rounded-[var(--radius-card)] border border-edge bg-surface p-5 edge-cold">
      <p className="label-caps">Предыстория</p>
      <p className="mt-3 font-[family-name:var(--font-story)] text-[16px] leading-[1.7] text-bone">{bio}</p>
    </section>
  )
}

function HeroSkills({ hero }: { hero: Hero }) {
  return (
    <SkillWeakness
      skillName={hero.skill.name}
      skillText={hero.skill.text}
      weaknessName={hero.weakness.name}
      weaknessText={hero.weakness.text}
    />
  )
}

function EmptyHero() {
  return (
    <div className="rounded-[var(--radius-card)] border border-dashed border-edge bg-surface/50 p-8 text-center">
      <p className="text-[14px] text-smoke">Герой не выбран</p>
    </div>
  )
}

// ─── Сборка экрана ───────────────────────────────────────────────────

function CharacterBody({ view }: { view: CharacterView }) {
  return (
    <div className="space-y-5">
      <HeroPanel
        name={view.name}
        role={view.role}
        startItem={view.startItem}
        stats={view.stats}
      />
      <BioSection bio={view.bio} />
      {view.hero ? <HeroSkills hero={view.hero} /> : null}
      <MemoryList memories={view.memories} total={view.deckSize} round={view.round} />
    </div>
  )
}

export function CharacterScreen({
  snapshot,
  meId,
  code,
}: {
  snapshot: Snapshot
  meId: string
  code: string
}) {
  const view = useMemo(
    () => buildCharacterView(snapshot, meId, code),
    [snapshot, meId, code],
  )

  if (!view) return <EmptyHero />
  return <CharacterBody view={view} />
}