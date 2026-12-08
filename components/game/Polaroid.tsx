import type { ReactNode } from "react"

const TONES: [string, string][] = [
  ["#46545b", "#1b2328"],
  ["#544a3f", "#221d19"],
  ["#3f4d45", "#19211d"],
  ["#4d4148", "#211b1f"],
  ["#414a5a", "#1a1f28"],
  ["#55503f", "#24211a"],
]

function toneOf(seed: string) {
  let hash = 0
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return TONES[hash % TONES.length]
}

export function Photo({ name, imageUrl }: { name: string; imageUrl?: string | null }) {
  if (imageUrl) {
    return <img src={imageUrl} alt={name} className="h-full w-full object-cover" />
  }

  const [light, dark] = toneOf(name)

  return (
    <div
      className="relative h-full w-full"
      style={{ background: `radial-gradient(120% 90% at 50% 20%, ${light} 0%, ${dark} 100%)` }}
    >
      <svg
        viewBox="0 0 100 125"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 h-full w-full"
        aria-hidden
      >
        <circle cx="50" cy="54" r="17" fill="rgba(8,10,12,0.55)" />
        <path d="M14 125c0-24 16-40 36-40s36 16 36 40Z" fill="rgba(8,10,12,0.55)" />
      </svg>
      <div className="grain absolute inset-0" />
      <div className="absolute inset-0 shadow-[inset_0_0_24px_rgba(0,0,0,0.45)]" />
    </div>
  )
}

export function Polaroid({
  name,
  role,
  imageUrl,
  tilt = 0,
  selected = false,
  muted = false,
  stamp,
  footer,
  compact = false,
}: {
  name: string
  role: string | null
  imageUrl?: string | null
  tilt?: number
  selected?: boolean
  muted?: boolean
  stamp?: string | null
  footer?: ReactNode
  compact?: boolean
}) {
  return (
    <figure
      className={[
        "relative bg-[#ece7dd] shadow-[0_14px_28px_-14px_rgba(0,0,0,0.9)] transition duration-200",
        compact ? "p-1.5 pb-0" : "p-2 pb-0 sm:p-2.5 sm:pb-0",
        selected ? "-translate-y-1 ring-2 ring-ice ring-offset-4 ring-offset-deep" : "",
        muted ? "opacity-50 grayscale" : "",
      ].join(" ")}
      style={{ rotate: `${tilt}deg` }}
    >
      <div className="aspect-[4/5] overflow-hidden bg-[#1b2328]">
        <Photo name={name} imageUrl={imageUrl} />
      </div>

      <figcaption className={compact ? "px-0.5 pb-2 pt-1.5" : "px-1 pb-3 pt-2"}>
        <p
          className={[
            "truncate font-[family-name:var(--font-story)] italic leading-tight text-[#1d2228]",
            compact ? "text-[14px]" : "text-[16px]",
          ].join(" ")}
        >
          {name}
        </p>
        <p className="mt-0.5 truncate text-[9px] font-semibold uppercase tracking-[0.12em] text-[#6a6f72]">
          {role ?? "выживший"}
        </p>
        {footer}
      </figcaption>

      {stamp ? (
        <span className="absolute right-3 top-4 rotate-[-12deg] rounded-[3px] border-2 border-copper bg-[#ece7dd]/85 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-copper">
          {stamp}
        </span>
      ) : null}
    </figure>
  )
}

export function PolaroidThumb({
  name,
  imageUrl,
  size = 40,
}: {
  name: string
  imageUrl?: string | null
  size?: number
}) {
  return (
    <span
      className="inline-block shrink-0 bg-[#ece7dd] p-[3px] pb-[7px] shadow-[0_4px_10px_-4px_rgba(0,0,0,0.8)]"
      style={{ width: size }}
    >
      <span className="block aspect-square overflow-hidden">
        <Photo name={name} imageUrl={imageUrl} />
      </span>
    </span>
  )
}