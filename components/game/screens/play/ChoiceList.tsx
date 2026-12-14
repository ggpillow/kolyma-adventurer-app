'use client'

import type { Choice } from './helpers'

function ChoiceRow({
  choice,
  mine,
  chosen,
  decided,
  onVote,
}: {
  choice: Choice
  mine: boolean
  chosen: boolean
  decided: boolean
  onVote: () => void
}) {
  const active = mine || chosen
  return (
    <button
      type="button"
      disabled={decided}
      onClick={onVote}
      className={[
        'border-edge flex w-full items-center gap-3 border-b px-4 py-3.5 text-left transition last:border-b-0',
        chosen ? 'bg-ice/20' : mine ? 'bg-raised' : 'bg-surface',
        decided ? 'cursor-default' : 'hover:bg-raised/60',
      ].join(' ')}
    >
      <span
        className={[
          'flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full border',
          active ? 'border-ice bg-ice' : 'border-edge',
        ].join(' ')}
      >
        {active ? (
          <svg
            viewBox="0 0 12 12"
            className="text-deep h-2.5 w-2.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M2 6.2 4.6 8.8 10 3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : null}
      </span>
      <span className={['flex-1 text-[14px]', active ? 'text-bone' : 'text-smoke'].join(' ')}>
        {choice.label}
        {choice.nextNumber ? (
          <span className="text-ash ml-1.5 text-[11px]">→ {choice.nextNumber}</span>
        ) : null}
      </span>
      {choice.votes > 0 ? (
        <span className="text-ash text-[12px] tabular-nums">{choice.votes}</span>
      ) : null}
    </button>
  )
}

export function ChoiceList({
  choices,
  myVote,
  picked,
  decided,
  onVote,
}: {
  choices: Choice[]
  myVote: string | null
  picked: string | null
  decided: boolean
  onVote: (choiceId: string) => void
}) {
  if (choices.length === 0) return null
  return (
    <div className="border-edge mt-6 overflow-hidden rounded-[12px] border">
      {choices.map((choice) => (
        <ChoiceRow
          key={choice.id}
          choice={choice}
          mine={choice.id === myVote}
          chosen={choice.id === picked}
          decided={decided}
          onVote={() => onVote(choice.id)}
        />
      ))}
    </div>
  )
}
