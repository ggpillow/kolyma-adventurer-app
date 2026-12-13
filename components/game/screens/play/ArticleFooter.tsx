"use client"

export function ArticleFooter({
  canEnd,
  bookEnded,
  ending,
  onFold,
  onEnding,
}: {
  canEnd: boolean
  bookEnded: boolean
  ending: boolean
  onFold: () => void
  onEnding: () => void
}) {
  const ended = bookEnded && ending
  return (
    <>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={onFold}
          className="flex h-11 flex-1 items-center justify-center rounded-[var(--radius-btn)] border border-edge text-[14px] text-bone transition hover:border-ice/40 hover:bg-raised"
        >
          К вводу абзаца
        </button>
        {canEnd ? (
          <button
            type="button"
            onClick={onEnding}
            className="flex h-11 items-center justify-center rounded-[var(--radius-btn)] border border-copper/40 px-4 text-[14px] text-copper transition hover:bg-copper/10"
          >
            Концовка
          </button>
        ) : null}
      </div>
      {ended ? (
        <p className="mt-4 text-[11px] text-ash">Партия закончена. Дальше — только разговор о том, что было.</p>
      ) : null}
    </>
  )
}