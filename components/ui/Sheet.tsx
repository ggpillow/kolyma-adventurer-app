'use client'

import { useEffect, type ReactNode } from 'react'

export function Sheet({
  title,
  description,
  onClose,
  children,
}: {
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Закрыть"
        onClick={onClose}
        className="bg-deep/75 absolute inset-0 backdrop-blur-sm"
      />

      <div className="sheet-in border-edge bg-surface relative w-full max-w-md rounded-t-[20px] border p-5 sm:rounded-[20px]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-bone font-[family-name:var(--font-heading)] text-[19px] tracking-[-0.02em]">
              {title}
            </h2>
            {description ? (
              <p className="text-smoke mt-1.5 text-[13px] leading-relaxed">{description}</p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="border-edge text-smoke hover:text-bone flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border text-[13px] transition"
          >
            ✕
          </button>
        </div>

        <div className="mt-5">{children}</div>
      </div>
    </div>
  )
}
