'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ALCOHOL_NOTE, HEROES } from '@/lib/content/characters'
import { CARD_W, STEP, SWIPE, STAGE_H, EDGE_SHRINK } from './heroAssets'
import {
  resolveAxis,
  pinchDragOffset,
  swipeDirection,
  type GestureOrigin,
} from './heroGestureRules'
import { CardFront, CardBack } from './HeroCard'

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

  const start = useRef<GestureOrigin | null>(null)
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
      if (event.key === 'ArrowLeft') go(index - 1)
      else if (event.key === 'ArrowRight') go(index + 1)
      else if (event.key === 'Escape') setFlipped(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, go])

  function onPointerDown(event: React.PointerEvent) {
    start.current = { x: event.clientX, y: event.clientY, axis: 'none' }
    travelled.current = 0
  }

  function onPointerMove(event: React.PointerEvent) {
    const origin = start.current
    if (!origin) return

    origin.axis = resolveAxis(origin, event.clientX, event.clientY)
    if (origin.axis !== 'x') return

    const dx = event.clientX - origin.x
    setDrag(pinchDragOffset(index, total, dx, EDGE_SHRINK))
    travelled.current = Math.abs(dx)
  }

  function onPointerUp() {
    const origin = start.current
    start.current = null

    if (!origin || origin.axis !== 'x') {
      setDrag(0)
      return
    }

    const direction = swipeDirection(drag, SWIPE)
    if (direction === 1) go(index + 1)
    else if (direction === -1) go(index - 1)
    else setDrag(0)
  }

  const hero = HEROES[index]
  const busy = taken.includes(hero.id) && hero.id !== selected
  const active = hero.id === selected
  const holder = takenBy?.[hero.id]

  return (
    <div className="space-y-4 select-none">
      <div
        className="relative touch-pan-y overflow-hidden"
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
                left: '50%',
                zIndex: 20 - Math.round(Math.abs(clamped) * 5),
                transform: [
                  `translateX(calc(-50% + ${offset * STEP + (isActive ? drag : drag * 0.22)}px))`,
                  `translateZ(${-Math.abs(clamped) * 70}px)`,
                  `rotateY(${clamped * -18}deg)`,
                  isActive && dragging ? `rotate(${drag * 0.02}deg)` : '',
                  `scale(${1 - dim * 0.16})`,
                ]
                  .filter(Boolean)
                  .join(' '),
                opacity: 1 - dim * 0.6,
                filter: isActive
                  ? 'none'
                  : `brightness(${1 - dim * 0.38}) saturate(${1 - dim * 0.5})`,
                transition: dragging
                  ? 'none'
                  : 'transform 520ms cubic-bezier(.2,.9,.25,1), opacity 380ms ease, filter 380ms ease',
                transformOrigin: 'center top',
                willChange: 'transform, opacity',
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
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      setFlipped((value) => !value)
                    }
                  }}
                  className={[
                    'relative w-full cursor-pointer [transform-style:preserve-3d]',
                    'transition-transform duration-[600ms] [transition-timing-function:cubic-bezier(.2,.9,.25,1)]',
                    flipped ? '[transform:rotateY(180deg)]' : '',
                  ].join(' ')}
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
          className="border-edge text-bone hover:bg-raised flex h-10 w-10 items-center justify-center rounded-full border text-[16px] transition disabled:opacity-25"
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
                'h-1.5 rounded-full transition-all duration-300',
                dot === index ? 'bg-ice w-6' : 'bg-edge hover:bg-ash w-1.5',
              ].join(' ')}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => go(index + 1)}
          disabled={index === total - 1}
          aria-label="Следующий герой"
          className="border-edge text-bone hover:bg-raised flex h-10 w-10 items-center justify-center rounded-full border text-[16px] transition disabled:opacity-25"
        >
          ›
        </button>
      </div>

      {active ? (
        <p className="text-glow text-center text-[12px]">Выбран: {hero.name}</p>
      ) : busy ? (
        <p className="text-copper text-center text-[12px]">
          Занят{holder ? ` · ${holder}` : ' другим игроком'}
        </p>
      ) : (
        <button
          type="button"
          onClick={() => onSelect(hero.id)}
          className="bg-ice text-deep h-11 w-full rounded-[var(--radius-btn)] text-[14px] font-medium transition hover:brightness-105"
        >
          Взять этого героя
        </button>
      )}

      <p className="text-ash text-center text-[11px] leading-relaxed">
        Свайп или стрелки — листать. Нажмите на карточку — перевернуть.
      </p>

      <p className="text-ash text-[11px] leading-relaxed">{ALCOHOL_NOTE}</p>
    </div>
  )
}
