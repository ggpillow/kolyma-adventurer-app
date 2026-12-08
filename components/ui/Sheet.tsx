"use client"

import { useEffect, type ReactNode } from "react"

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
      if (event.key === "Escape") onClose()
    }
    document.addEventListener("keydown", onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = previous
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Закрыть"
        onClick={onClose}
        className="absolute inset-0 bg-deep/75 backdrop-blur-sm"
      />

      <div className="sheet-in relative w-full max-w-md rounded-t-[20px] border border-edge bg-surface p-5 sm:rounded-[20px]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-[family-name:var(--font-heading)] text-[19px] tracking-[-0.02em] text-bone">
              {title}
            </h2>
            {description ? (
              <p className="mt-1.5 text-[13px] leading-relaxed text-smoke">{description}</p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-edge text-[13px] text-smoke transition hover:text-bone"
          >
            ✕
          </button>
        </div>

        <div className="mt-5">{children}</div>
      </div>
    </div>
  )
}