function MemoryItem({ text, round, fresh }: { text: string; round: number; fresh: boolean }) {
  return (
    <li>
      {fresh ? (
        <span className="mb-1 inline-block rounded-full bg-copper/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-copper">
          круг {round}
        </span>
      ) : null}
      <p className="font-[family-name:var(--font-story)] text-[15px] leading-[1.65] text-smoke">{text}</p>
    </li>
  )
}

export function MemoryList({
  memories,
  total,
  round,
}: {
  memories: string[]
  total: number
  round: number
}) {
  return (
    <section className="rounded-[var(--radius-card)] border border-edge bg-surface p-5 edge-cold">
      <div className="flex items-baseline justify-between">
        <p className="label-caps">Воспоминания</p>
        <span className="text-[11px] text-ash">
          {memories.length} из {total}
        </span>
      </div>
      <ol className="mt-3 space-y-4">
        {memories.map((memory, index) => (
          <MemoryItem
            key={memory}
            text={memory}
            round={round}
            fresh={round > 1 && index === memories.length - 1}
          />
        ))}
      </ol>
      {memories.length < total ? (
        <p className="mt-4 text-[12px] text-ash">Новое воспоминание придёт в следующем круге.</p>
      ) : null}
    </section>
  )
}