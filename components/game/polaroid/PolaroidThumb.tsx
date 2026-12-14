'use client'

import { Photo } from './Photo'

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
