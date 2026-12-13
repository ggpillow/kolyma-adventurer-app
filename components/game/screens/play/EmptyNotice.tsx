"use client"

export function EmptyNotice({ isLeader, leaderName }: { isLeader: boolean; leaderName: string | null }) {
  const text = isLeader
    ? "Переверните тайл и введите номер с него"
    : `${leaderName ?? "Лидер"} откроет текст, когда перевернёт тайл`
  return (
    <div className="rounded-[var(--radius-card)] border border-dashed border-edge bg-surface/50 px-4 py-6 text-center">
      <p className="text-[14px] text-smoke">Абзац не открыт</p>
      <p className="mx-auto mt-1.5 max-w-xs text-[12px] leading-relaxed text-ash">{text}</p>
    </div>
  )
}