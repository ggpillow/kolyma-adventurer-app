'use client'

import type { Slot } from './wizardRules'

export function SlotRow({
  slot,
  index,
  isActive,
  myName,
  canRemove,
  onFocus,
  onChangeName,
  onRemove,
  onSelectHero,
}: {
  slot: Slot
  index: number
  isActive: boolean
  myName: string
  canRemove: boolean
  onFocus: () => void
  onChangeName: (value: string) => void
  onRemove: () => void
  onSelectHero: () => void
}) {
  return (
    <li
      className={[
        'bg-surface rounded-[var(--radius-card)] border p-3 transition',
        isActive ? 'border-ice/60' : 'border-edge',
      ].join(' ')}
    >
      <div className="flex items-center gap-2">
        <span className="text-ash w-5 shrink-0 text-center text-[12px] tabular-nums">
          {index + 1}
        </span>

        <input
          value={index === 0 ? myName : slot.name}
          onFocus={onFocus}
          onChange={(event) => onChangeName(event.target.value.slice(0, 24))}
          placeholder={index === 0 ? 'Ваше имя' : `Имя игрока ${index + 1}`}
          autoComplete="off"
          className="border-edge bg-raised text-bone placeholder:text-ash/70 focus:border-ice h-10 min-w-0 flex-1 rounded-[10px] border px-3 text-[14px] transition outline-none"
        />

        {canRemove ? (
          <button
            type="button"
            onClick={onRemove}
            title="Убрать"
            className="border-edge text-smoke hover:bg-raised flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border text-[16px] leading-none transition"
          >
            ×
          </button>
        ) : null}
      </div>

      <button
        type="button"
        onClick={onSelectHero}
        className={[
          'mt-2 flex w-full items-center gap-2 rounded-[10px] border px-3 py-2 text-left transition',
          slot.heroId
            ? 'border-edge bg-raised'
            : 'border-edge bg-surface/40 hover:border-ice/40 border-dashed',
        ].join(' ')}
      >
        <span className="text-bone flex-1 text-[13px]">
          {slot.heroId ? 'Герой выбран · нажмите, чтобы сменить' : 'Выбрать героя'}
        </span>
        <span className="text-ash shrink-0 text-[11px]">→</span>
      </button>
    </li>
  )
}
