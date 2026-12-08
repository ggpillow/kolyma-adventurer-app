"use client"

import type { Snapshot } from "@/lib/client/useTable"
import { Button } from "@/components/ui/Button"

export function EpigraphScreen({
  snapshot,
  onStart,
  onBack,
}: {
  snapshot: Snapshot
  onStart: () => void
  onBack: () => void
}) {
  const epigraph = snapshot.epigraph
  const text = epigraph?.text ?? snapshot.adventure.description
  const audioUrl = snapshot.epigraphAudioUrl

  return (
    <div className="space-y-6">
      <div>
        <p className="label-caps">Завязка</p>
        <h1 className="mt-1 font-[family-name:var(--font-heading)] text-[30px] leading-tight tracking-[-0.03em] text-bone">
          {snapshot.adventure.title}
        </h1>
      </div>

      <blockquote className="rounded-[var(--radius-card)] border border-edge bg-surface p-6 edge-cold">
        <p className="font-[family-name:var(--font-story)] text-[18px] leading-[1.72] text-bone lg:text-[20px]">
          {text}
        </p>
        {epigraph?.author ? (
          <footer className="mt-4 text-[12px] text-ash">— {epigraph.author}</footer>
        ) : null}
      </blockquote>

      <div className="rounded-[var(--radius-card)] border border-edge bg-surface p-4">
        <p className="label-caps">Слушать</p>

        {audioUrl ? (
          <audio controls src={audioUrl} className="mt-3 w-full" />
        ) : (
          <p className="mt-2 text-[13px] leading-relaxed text-ash">
            Озвучка появится позже. Пока читайте сами — за столом обычно и так читают вслух.
          </p>
        )}
      </div>

      <div className="flex gap-2">
        <Button variant="secondary" full onClick={onBack}>
          Назад
        </Button>
        <Button full onClick={onStart}>
          Начать партию
        </Button>
      </div>
    </div>
  )
}