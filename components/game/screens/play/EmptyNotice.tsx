'use client'

export function EmptyNotice({
  isLeader,
  leaderName,
}: {
  isLeader: boolean
  leaderName: string | null
}) {
  const text = isLeader
    ? 'Переверните тайл и введите номер с него'
    : `${leaderName ?? 'Лидер'} откроет текст, когда перевернёт тайл`
  return (
    <div className="border-edge bg-surface/50 rounded-[var(--radius-card)] border border-dashed px-4 py-6 text-center">
      <p className="text-smoke text-[14px]">Абзац не открыт</p>
      <p className="text-ash mx-auto mt-1.5 max-w-xs text-[12px] leading-relaxed">{text}</p>
    </div>
  )
}
