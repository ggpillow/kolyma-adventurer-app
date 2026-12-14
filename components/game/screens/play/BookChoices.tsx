'use client'

import type { StoryParagraph } from '@/lib/content/paragraphs'

export function BookChoices({
  choices,
  isLeader,
  onOpen,
}: {
  choices: StoryParagraph['choices']
  isLeader: boolean
  onOpen: (number: number) => void
}) {
  if (choices.length === 0) return null
  return (
    <div className="mt-6 space-y-2">
      {choices.map((choice) => (
        <button
          key={`${choice.next}-${choice.label}`}
          type="button"
          disabled={!isLeader}
          onClick={() => onOpen(choice.next)}
          className={[
            'flex w-full items-center justify-between gap-3 rounded-[12px] border px-4 py-3 text-left text-[14px] transition',
            isLeader
              ? 'border-edge bg-surface text-bone hover:border-ice/40 hover:bg-raised'
              : 'border-edge bg-surface/60 text-smoke',
          ].join(' ')}
        >
          <span>{choice.label}</span>
          <span className="text-ash shrink-0 text-[11px] tabular-nums">№{choice.next}</span>
        </button>
      ))}
      {!isLeader ? <p className="text-ash text-[11px]">Абзац открывает лидер.</p> : null}
    </div>
  )
}
