"use client"

import Image from "next/image"
import { useCallback, useEffect, useRef, useState } from "react"
import { ALCOHOL_NOTE, HEROES, type Hero } from "@/lib/content/characters"

const CARD_W = 264
const STEP = 172
const SWIPE = 56
const STAGE_H = 340
const EDGE_SHRINK = 0.22

const CARD_RATIO = "400 / 470"
const STATS_BOTTOM = "24%"
const NAME_BOTTOM = "6.5%"

/** Имя файла в public/ по id героя — id берётся из lib/content/characters.ts */
const PHOTO_BY_ID: Record<string, string> = {
  convict: "convict.jpg",
  policeman: "policman.jpg",
  fisher: "fisher.jpg",
  businesswoman: "businesswoman.jpg",
  hiker: "hiker.jpg",
  townswoman: "townswoman.jpg",
  photographer: "photographer.jpg",
  miner: "miner.jpg",
  nurse: "nurse.jpg",
  bodybuilder: "bodybuilder.jpg",
}

const ITEM_GLYPH: Record<string, string> = {
  "Нож": "🔪",
  "Газировка": "🥤",
  "Удочка": "🎣",
  "Травяной чай": "🍵",
  "Факел": "🔥",
  "Спальник": "🛏",
  "Готовая еда": "🥫",
  "Повязка": "🩹",
  "Лекарства": "💊",
}

const glyph = (item: string | null) => (item ? ITEM_GLYPH[item] ?? "◆" : "—")

/** Определяет, по какой оси идёт жест. 'none' — пока неясно. */
function resolveAxis(
  origin: { x: number; y: number; axis: "none" | "x" | "y" },
  event: React.PointerEvent,
): "none" | "x" | "y" {
  if (origin.axis !== "none") return origin.axis

  const dx = Math.abs(event.clientX - origin.x)
  const dy = Math.abs(event.clientY - origin.y)

  if (dx > dy && dx > 6) return "x"
  if (dy > 8) return "y"
  return "none"
}

/** Уменьшает сдвиг у края, чтобы карточка «не вылезала». */
function pinchDragOffset(index: number, total: number, dx: number, EDGE: number): number {
  const atEdge = (index === 0 && dx > 0) || (index === total - 1 && dx < 0)
  return atEdge ? dx * EDGE : dx
}

export function HeroPicker({
  taken,
  takenBy,
  selected,
  onSelect,
}: {
  taken: string[]
  takenBy?: Record<string, string>
  selected: string | null
  onSelect: (id: string) => void
}) {
  const [index, setIndex] = useState(() => {
    const found = selected ? HEROES.findIndex((hero) => hero.id === selected) : -1
    return found === -1 ? 0 : found
  })
  const [flipped, setFlipped] = useState(false)
  const [drag, setDrag] = useState(0)

  const start = useRef<{ x: number; y: number; axis: "none" | "x" | "y" } | null>(null)
  const travelled = useRef(0)

  const total = HEROES.length
  const dragging = drag !== 0

  const go = useCallback(
    (next: number) => {
      setIndex(Math.max(0, Math.min(total - 1, next)))
      setFlipped(false)
      setDrag(0)
    },
    [total],
  )

  const [prevSelected, setPrevSelected] = useState(selected)
  if (selected !== prevSelected) {
    setPrevSelected(selected)
    if (selected) {
      const found = HEROES.findIndex((hero) => hero.id === selected)
      if (found !== -1 && found !== index) {
        setIndex(found)
        setFlipped(false)
        setDrag(0)
      }
    }
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowLeft") go(index - 1)
      else if (event.key === "ArrowRight") go(index + 1)
      else if (event.key === "Escape") setFlipped(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [index, go])

  function onPointerDown(event: React.PointerEvent) {
    start.current = { x: event.clientX, y: event.clientY, axis: "none" }
    travelled.current = 0
  }

  function onPointerMove(event: React.PointerEvent) {
    const origin = start.current
    if (!origin) return

    const dx = event.clientX - origin.x

    origin.axis = resolveAxis(origin, event)

    if (origin.axis !== "x") return

    setDrag(pinchDragOffset(index, total, dx, EDGE_SHRINK))
    travelled.current = Math.abs(dx)
  }

  function onPointerUp() {
    const origin = start.current
    start.current = null

    if (!origin || origin.axis !== "x") {
      setDrag(0)
      return
    }

    if (drag <= -SWIPE) go(index + 1)
    else if (drag >= SWIPE) go(index - 1)
    else setDrag(0)
  }

  const hero = HEROES[index]
  const busy = taken.includes(hero.id) && hero.id !== selected
  const active = hero.id === selected
  const holder = takenBy?.[hero.id]

  return (
    <div className="select-none space-y-4">
      <div
        className="relative overflow-hidden touch-pan-y"
        style={{ height: STAGE_H }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {HEROES.map((item, i) => {
          const offset = i - index
          if (Math.abs(offset) > 3) return null

          const clamped = Math.max(-2.2, Math.min(2.2, offset))
          const dim = Math.min(Math.abs(clamped) / 2.2, 1)
          const isActive = offset === 0

          return (
            <div
              key={item.id}
              className="absolute top-0"
              style={{
                width: CARD_W,
                left: "50%",
                zIndex: 20 - Math.round(Math.abs(clamped) * 5),
                transform: [
                  `translateX(calc(-50% + ${offset * STEP + (isActive ? drag : drag * 0.22)}px))`,
                  `translateZ(${-Math.abs(clamped) * 70}px)`,
                  `rotateY(${clamped * -18}deg)`,
                  isActive && dragging ? `rotate(${drag * 0.02}deg)` : "",
                  `scale(${1 - dim * 0.16})`,
                ]
                  .filter(Boolean)
                  .join(" "),
                opacity: 1 - dim * 0.6,
                filter: isActive
                  ? "none"
                  : `brightness(${1 - dim * 0.38}) saturate(${1 - dim * 0.5})`,
                transition: dragging
                  ? "none"
                  : "transform 520ms cubic-bezier(.2,.9,.25,1), opacity 380ms ease, filter 380ms ease",
                transformOrigin: "center top",
                willChange: "transform, opacity",
              }}
            >
              <div className="w-full [perspective:1600px]">
                <div
                  role="button"
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => {
                    if (travelled.current > 12) {
                      travelled.current = 0
                      return
                    }
                    if (!isActive) {
                      go(i)
                      return
                    }
                    setFlipped((value) => !value)
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault()
                      setFlipped((value) => !value)
                    }
                  }}
                  className={[
                    "relative w-full cursor-pointer [transform-style:preserve-3d]",
                    "transition-transform duration-[600ms] [transition-timing-function:cubic-bezier(.2,.9,.25,1)]",
                    flipped ? "[transform:rotateY(180deg)]" : "",
                  ].join(" ")}
                >
                  <CardFront
                    hero={item}
                    busy={taken.includes(item.id) && item.id !== selected}
                    active={item.id === selected}
                  />
                  <CardBack hero={item} />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => go(index - 1)}
          disabled={index === 0}
          aria-label="Предыдущий герой"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-edge text-[16px] text-bone transition hover:bg-raised disabled:opacity-25"
        >
          ‹
        </button>

        <div className="flex items-center gap-1.5">
          {HEROES.map((item, dot) => (
            <button
              key={item.id}
              type="button"
              onClick={() => go(dot)}
              aria-label={`Герой ${dot + 1}`}
              className={[
                "h-1.5 rounded-full transition-all duration-300",
                dot === index ? "w-6 bg-ice" : "w-1.5 bg-edge hover:bg-ash",
              ].join(" ")}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => go(index + 1)}
          disabled={index === total - 1}
          aria-label="Следующий герой"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-edge text-[16px] text-bone transition hover:bg-raised disabled:opacity-25"
        >
          ›
        </button>
      </div>

      {active ? (
        <p className="text-center text-[12px] text-glow">Выбран: {hero.name}</p>
      ) : busy ? (
        <p className="text-center text-[12px] text-copper">
          Занят{holder ? ` · ${holder}` : " другим игроком"}
        </p>
      ) : (
        <button
          type="button"
          onClick={() => onSelect(hero.id)}
          className="h-11 w-full rounded-[var(--radius-btn)] bg-ice text-[14px] font-medium text-deep transition hover:brightness-105"
        >
          Взять этого героя
        </button>
      )}

      <p className="text-center text-[11px] leading-relaxed text-ash">
        Свайп или стрелки — листать. Нажмите на карточку — перевернуть.
      </p>

      <p className="text-[11px] leading-relaxed text-ash">{ALCOHOL_NOTE}</p>
    </div>
  )
}

function CardFront({ hero, busy, active }: { hero: Hero; busy: boolean; active: boolean }) {
  return (
    <div
      className={[
        "relative w-full overflow-hidden rounded-[2px] [backface-visibility:hidden]",
        active ? "hero-glow" : "",
      ].join(" ")}
      style={{ aspectRatio: CARD_RATIO }}
    >
      {/* Снимок во всю карточку */}
      <div className="absolute inset-0 overflow-hidden">
        <HeroPhoto hero={hero} active={active} busy={busy} />
      </div>

      {/* Статы поверх снимка */}
      <div
        className="pointer-events-none absolute inset-x-[11%] flex items-center justify-center gap-3 rounded-[3px] bg-[#0b0f17]/74 px-2 py-1 backdrop-blur-[1.5px]"
        style={{ bottom: STATS_BOTTOM }}
      >
        <Stat icon="heart" value={hero.health} label="здоровье" />
        <Stat icon="bolt" value={hero.energy} label="энергия" />
        <Stat icon="pack" value={hero.strength} label="сила" />
      </div>

      {/* Полупрозрачная рамка снизу: имя читается на любой фотографии */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[18%]"
        style={{
          background:
            "linear-gradient(to top, rgba(243,236,221,0.94) 0%, rgba(243,236,221,0.55) 55%, transparent 100%)",
        }}
      />

      <p
        className="pointer-events-none absolute inset-x-[9%] text-center font-[family-name:var(--font-story)] text-[14px] leading-tight text-[#2a2a26] drop-shadow-[0_1px_2px_rgba(243,236,221,0.6)]"
        style={{ bottom: NAME_BOTTOM }}
      >
        {hero.name}
      </p>

      {busy ? (
        <span className="hero-stamp pointer-events-none absolute left-1/2 top-[36%] rounded-[3px] border-2 border-[#c0473a]/80 bg-[#0b0f17]/25 px-3 py-1 text-[14px] font-semibold uppercase tracking-[0.14em] text-[#e0705f] [transform:translate(-50%,-50%)]">
          занято
        </span>
      ) : null}
    </div>
  )
}

function HeroPhoto({ hero, active, busy }: { hero: Hero; active: boolean; busy: boolean }) {
  const file = PHOTO_BY_ID[hero.id]
  const [failed, setFailed] = useState(false)

  const tone = busy ? "grayscale-[0.65] brightness-[0.85]" : ""

  if (!file || failed) {
    return (
      <div
        className={[
          "flex h-full w-full items-center justify-center bg-gradient-to-b from-[#28333f] to-[#131a23]",
          process.env.NODE_ENV !== "production" ? "outline outline-2 outline-red-500" : "",
          tone,
        ].join(" ")}
        title={!file ? `Нет в PHOTO_BY_ID: ${hero.id}` : `Не загрузилось: /${file}`}
      >
        <span className="font-[family-name:var(--font-heading)] text-[46px] text-bone/25">
          {hero.name.slice(0, 1)}
        </span>
      </div>
    )
  }

  return (
    <Image
      src={`/${file}`}
      alt={hero.name}
      fill
      sizes="264px"
      draggable={false}
      onError={() => {
        console.warn("[hero-photo] нет файла:", `/${file}`, "· hero.id:", hero.id)
        setFailed(true)
      }}
      className={["object-cover object-top", active ? "hero-develop" : "", tone].join(" ")}
    />
  )
}

function Stat({
  icon,
  value,
  label,
}: {
  icon: "heart" | "bolt" | "pack"
  value: number
  label: string
}) {
  return (
    <span className="flex items-center gap-1 text-[#f0ece2]" title={label}>
      <Glyph name={icon} />
      <span className="text-[13px] tabular-nums leading-none">{value}</span>
    </span>
  )
}

function Glyph({ name }: { name: "heart" | "bolt" | "pack" }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  }

  if (name === "heart") {
    return (
      <svg viewBox="0 0 20 20" className="h-4 w-4" {...common}>
        <path d="M10 16.6C6.4 14.2 3.6 11.7 3.6 8.7a3.3 3.3 0 0 1 6.4-1 3.3 3.3 0 0 1 6.4 1c0 3-2.8 5.5-6.4 7.9Z" />
      </svg>
    )
  }

  if (name === "bolt") {
    return (
      <svg viewBox="0 0 20 20" className="h-4 w-4" {...common}>
        <path d="M11.4 2.6 4.8 11.4h4.1l-.9 6 6.6-8.8h-4.1l.9-6Z" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" {...common}>
      <path d="M7.6 6.4V5a2.4 2.4 0 0 1 4.8 0v1.4" />
      <path d="M5 6.9h10v9.6H5z" />
      <path d="M8 10.6h4v3H8z" />
    </svg>
  )
}

function CardBack({ hero }: { hero: Hero }) {
  return (
    <div
      className="absolute inset-0 w-full overflow-hidden rounded-[2px] [backface-visibility:hidden] [transform:rotateY(180deg)]"
      style={{ aspectRatio: CARD_RATIO }}
    >
      <div className="flex h-full w-full flex-col bg-[#e9e2d3] p-2.5 pb-2">
        <div className="relative flex-1 rounded-[2px] bg-[#f3ecab] p-3 shadow-[0_2px_6px_rgba(0,0,0,0.18),inset_0_-10px_14px_-12px_rgba(0,0,0,0.25)]">
          <p className="font-[family-name:var(--font-story)] text-[12px] leading-tight text-[#2a2a26]">
            {hero.weakness.name}
          </p>
          <p className="mt-0.5 line-clamp-3 text-[10px] leading-snug text-[#2a2a26]/80">
            {hero.weakness.text}
          </p>

          <p className="mt-2.5 font-[family-name:var(--font-story)] text-[12px] leading-tight text-[#2a2a26]">
            {hero.skill.name}
          </p>
          <p className="mt-0.5 line-clamp-4 text-[10px] leading-snug text-[#2a2a26]/80">
            {hero.skill.text}
          </p>
        </div>

        <p className="mt-2 flex items-center justify-center gap-1.5 rounded-[2px] bg-[#2a2a26] px-2 py-1 text-[9px] uppercase tracking-[0.06em] text-[#e9e2d3]">
          <span className="text-[10px] leading-none">{glyph(hero.startItem)}</span>
          Старт. предмет — {hero.startItem ?? "нет"}
        </p>

        <p className="mt-1 text-center text-[9px] text-[#2a2a26]/45">нажмите, чтобы вернуть</p>
      </div>
    </div>
  )
}