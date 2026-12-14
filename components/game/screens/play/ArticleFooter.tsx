'use client'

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
          className="border-edge text-bone hover:border-ice/40 hover:bg-raised flex h-11 flex-1 items-center justify-center rounded-[var(--radius-btn)] border text-[14px] transition"
        >
          К вводу абзаца
        </button>
        {canEnd ? (
          <button
            type="button"
            onClick={onEnding}
            className="border-copper/40 text-copper hover:bg-copper/10 flex h-11 items-center justify-center rounded-[var(--radius-btn)] border px-4 text-[14px] transition"
          >
            Концовка
          </button>
        ) : null}
      </div>
      {ended ? (
        <p className="text-ash mt-4 text-[11px]">
          Партия закончена. Дальше — только разговор о том, что было.
        </p>
      ) : null}
    </>
  )
}
