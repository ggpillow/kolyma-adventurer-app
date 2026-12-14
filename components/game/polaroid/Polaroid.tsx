'use client'

import type { ReactNode } from 'react'
import { Photo } from './Photo'
import { captionClass, figureClass, nameClass, roleLabel } from './classNames'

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
  const figureClassName = figureClass({ compact, selected, muted })
  const footerNode = stamp ? <Stamp text={stamp} /> : null

  return (
    <figure className={figureClassName} style={{ rotate: `${tilt}deg` }}>
      <div className="aspect-[4/5] overflow-hidden bg-[#1b2328]">
        <Photo name={name} imageUrl={imageUrl} />
      </div>
      <figcaption className={captionClass(compact)}>
        <p className={nameClass(compact)}>{name}</p>
        <p className="mt-0.5 truncate text-[9px] font-semibold tracking-[0.12em] text-[#6a6f72] uppercase">
          {roleLabel(role)}
        </p>
        {footer}
      </figcaption>
      {footerNode}
    </figure>
  )
}

function Stamp({ text }: { text: string }) {
  return (
    <span className="border-copper text-copper absolute top-4 right-3 rotate-[-12deg] rounded-[3px] border-2 bg-[#ece7dd]/85 px-1.5 py-0.5 text-[10px] font-bold tracking-[0.12em] uppercase">
      {text}
    </span>
  )
}
