function MemoryItem({ text, round, fresh }: { text: string; round: number; fresh: boolean }) {
  return (
    <li>
      {fresh ? (
        <span className="bg-copper/15 text-copper mb-1 inline-block rounded-full px-2 py-0.5 text-[9px] font-semibold tracking-[0.08em] uppercase">
          круг {round}
        </span>
      ) : null}
      <p className="text-smoke font-[family-name:var(--font-story)] text-[15px] leading-[1.65]">
        {text}
      </p>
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
    <section className="border-edge bg-surface edge-cold rounded-[var(--radius-card)] border p-5">
      <div className="flex items-baseline justify-between">
        <p className="label-caps">Воспоминания</p>
        <span className="text-ash text-[11px]">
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
        <p className="text-ash mt-4 text-[12px]">Новое воспоминание придёт в следующем круге.</p>
      ) : null}
    </section>
  )
}
