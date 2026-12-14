'use client'

import type { Snapshot } from '@/lib/client/useTable'
import { Button } from '@/components/ui/Button'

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
        <h1 className="text-bone mt-1 font-[family-name:var(--font-heading)] text-[30px] leading-tight tracking-[-0.03em]">
          {snapshot.adventure.title}
        </h1>
      </div>

      <blockquote className="border-edge bg-surface edge-cold rounded-[var(--radius-card)] border p-6">
        <p className="text-bone font-[family-name:var(--font-story)] text-[18px] leading-[1.72] lg:text-[20px]">
          {text}
        </p>
        {epigraph?.author ? (
          <footer className="text-ash mt-4 text-[12px]">— {epigraph.author}</footer>
        ) : null}
      </blockquote>

      <div className="border-edge bg-surface rounded-[var(--radius-card)] border p-4">
        <p className="label-caps">Слушать</p>

        {audioUrl ? (
          <audio controls src={audioUrl} className="mt-3 w-full" />
        ) : (
          <p className="text-ash mt-2 text-[13px] leading-relaxed">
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
