"use client"

export function FoldedNotice({
  number,
  ending,
  onUnfold,
}: {
  number: number
  ending: boolean
  onUnfold: () => void
}) {
  return (
    <div className="rounded-[var(--radius-card)] border border-dashed border-edge bg-surface/50 px-4 py-4 text-center">
      <p className="text-[13px] text-smoke">
        Абзац {number} свёрнут{ending ? " · это концовка" : ""}
      </p>
      <button
        type="button"
        onClick={onUnfold}
        className="mt-3 h-10 rounded-[var(--radius-btn)] border border-edge px-4 text-[13px] text-bone transition hover:bg-raised"
      >
        Вернуться к тексту
      </button>
    </div>
  )
}