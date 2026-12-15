'use client'

import Image from 'next/image'
import { useState } from 'react'
import type { Hero } from '@/lib/content/characters'
import { PHOTO_BY_ID, glyph, CARD_RATIO, STATS_BOTTOM, NAME_BOTTOM } from './heroAssets'

export function CardFront({ hero, busy, active }: { hero: Hero; busy: boolean; active: boolean }) {
  return (
    <div
      className={[
        'relative w-full overflow-hidden rounded-[2px] [backface-visibility:hidden]',
        active ? 'hero-glow' : '',
      ].join(' ')}
      style={{ aspectRatio: CARD_RATIO }}
    >
      <div className="absolute inset-0 overflow-hidden">
        <HeroPhoto hero={hero} active={active} busy={busy} />
      </div>

      <div
        className="pointer-events-none absolute inset-x-[11%] flex items-center justify-center gap-3 rounded-[3px] bg-[#0b0f17]/74 px-2 py-1 backdrop-blur-[1.5px]"
        style={{ bottom: STATS_BOTTOM }}
      >
        <Stat icon="heart" value={hero.health} label="здоровье" />
        <Stat icon="bolt" value={hero.energy} label="энергия" />
        <Stat icon="pack" value={hero.strength} label="сила" />
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[18%]"
        style={{
          background:
            'linear-gradient(to top, rgba(243,236,221,0.94) 0%, rgba(243,236,221,0.55) 55%, transparent 100%)',
        }}
      />

      <p
        className="pointer-events-none absolute inset-x-[9%] text-center font-[family-name:var(--font-story)] text-[14px] leading-tight text-[#2a2a26] drop-shadow-[0_1px_2px_rgba(243,236,221,0.6)]"
        style={{ bottom: NAME_BOTTOM }}
      >
        {hero.name}
      </p>

      {busy ? (
        <span className="hero-stamp pointer-events-none absolute top-[36%] left-1/2 [transform:translate(-50%,-50%)] rounded-[3px] border-2 border-[#c0473a]/80 bg-[#0b0f17]/25 px-3 py-1 text-[14px] font-semibold tracking-[0.14em] text-[#e0705f] uppercase">
          занято
        </span>
      ) : null}
    </div>
  )
}

export function CardBack({ hero }: { hero: Hero }) {
  return (
    <div
      className="absolute inset-0 w-full [transform:rotateY(180deg)] overflow-hidden rounded-[2px] [backface-visibility:hidden]"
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

        <p className="mt-2 flex items-center justify-center gap-1.5 rounded-[2px] bg-[#2a2a26] px-2 py-1 text-[9px] tracking-[0.06em] text-[#e9e2d3] uppercase">
          <span className="text-[10px] leading-none">{glyph(hero.startItem)}</span>
          Старт. предмет — {hero.startItem ?? 'нет'}
        </p>

        <p className="mt-1 text-center text-[9px] text-[#2a2a26]/45">нажмите, чтобы вернуть</p>
      </div>
    </div>
  )
}

function HeroPhoto({ hero, active, busy }: { hero: Hero; active: boolean; busy: boolean }) {
  const file = PHOTO_BY_ID[hero.id]
  const [failed, setFailed] = useState(false)

  const tone = busy ? 'grayscale-[0.65] brightness-[0.85]' : ''

  if (!file || failed) {
    return (
      <div
        className={[
          'flex h-full w-full items-center justify-center bg-gradient-to-b from-[#28333f] to-[#131a23]',
          process.env.NODE_ENV !== 'production' ? 'outline outline-2 outline-red-500' : '',
          tone,
        ].join(' ')}
        title={!file ? `Нет в PHOTO_BY_ID: ${hero.id}` : `Не загрузилось: /${file}`}
      >
        <span className="text-bone/25 font-[family-name:var(--font-heading)] text-[46px]">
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
        console.warn('[hero-photo] нет файла:', `/${file}`, '· hero.id:', hero.id)
        setFailed(true)
      }}
      className={['object-cover object-top', active ? 'hero-develop' : '', tone].join(' ')}
    />
  )
}

function Stat({
  icon,
  value,
  label,
}: {
  icon: 'heart' | 'bolt' | 'pack'
  value: number
  label: string
}) {
  return (
    <span className="flex items-center gap-1 text-[#f0ece2]" title={label}>
      <StatGlyph name={icon} />
      <span className="text-[13px] leading-none tabular-nums">{value}</span>
    </span>
  )
}

function StatGlyph({ name }: { name: 'heart' | 'bolt' | 'pack' }) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  }

  if (name === 'heart') {
    return (
      <svg viewBox="0 0 20 20" className="h-4 w-4" {...common}>
        <path d="M10 16.6C6.4 14.2 3.6 11.7 3.6 8.7a3.3 3.3 0 0 1 6.4-1 3.3 3.3 0 0 1 6.4 1c0 3-2.8 5.5-6.4 7.9Z" />
      </svg>
    )
  }

  if (name === 'bolt') {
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
