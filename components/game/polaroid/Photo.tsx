'use client'

import { toneGradient } from './tone'

export function Photo({ name, imageUrl }: { name: string; imageUrl?: string | null }) {
  if (imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element -- доменное фото из хранилища, Next/Image не подходит
    return <img src={imageUrl} alt={name} className="h-full w-full object-cover" />
  }

  const gradient = toneGradient(name)

  return (
    <div className="relative h-full w-full" style={{ background: gradient }}>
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
