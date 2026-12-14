'use client'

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
    <div className="border-edge bg-surface/50 rounded-[var(--radius-card)] border border-dashed px-4 py-4 text-center">
      <p className="text-smoke text-[13px]">
        Абзац {number} свёрнут{ending ? ' · это концовка' : ''}
      </p>
      <button
        type="button"
        onClick={onUnfold}
        className="border-edge text-bone hover:bg-raised mt-3 h-10 rounded-[var(--radius-btn)] border px-4 text-[13px] transition"
      >
        Вернуться к тексту
      </button>
    </div>
  )
}
