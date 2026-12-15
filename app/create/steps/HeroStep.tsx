'use client'

import { HeroPicker } from '@/components/game/screens/create/heroPicker/HeroPicker'
import type { Slot } from './wizardRules'
import { SlotRow } from './SlotRow'

export function HeroStep({
  slots,
  active,
  myName,
  canAdd,
  busy,
  error,
  takenIds,
  takenBy,
  onFocusSlot,
  onChangeName,
  onAddSlot,
  onRemoveSlot,
  onSelectHero,
  onCreate,
}: {
  slots: Slot[]
  active: Slot
  myName: string
  canAdd: boolean
  busy: boolean
  error: string | null
  takenIds: string[]
  takenBy: Record<string, string>
  onFocusSlot: (id: number) => void
  onChangeName: (id: number, index: number, value: string) => void
  onAddSlot: () => void
  onRemoveSlot: (id: number) => void
  onSelectHero: (heroId: string) => void
  onCreate: () => void
}) {
  const activeIndex = slots.findIndex((slot) => slot.id === active.id)

  return (
    <div className="relative mx-auto w-full max-w-2xl px-4 pb-28 lg:px-6">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-20 hidden lg:block"
        style={{
          background:
            'radial-gradient(ellipse 78% 68% at 50% 42%, transparent 42%, rgba(5,8,13,0.62) 100%)',
        }}
      />

      <div className="space-y-6 pt-2">
        <div>
          <p className="label-caps">Новая партия</p>
          <h1 className="text-bone mt-1 font-[family-name:var(--font-heading)] text-[28px] leading-tight tracking-[-0.03em]">
            Кто за столом
          </h1>
        </div>

        <section className="space-y-2">
          <ul className="space-y-2">
            {slots.map((slot, index) => (
              <SlotRow
                key={slot.id}
                slot={slot}
                index={index}
                isActive={slot.id === active.id}
                myName={myName}
                canRemove={slots.length > 1}
                onFocus={() => onFocusSlot(slot.id)}
                onChangeName={(value) => onChangeName(slot.id, index, value)}
                onRemove={() => onRemoveSlot(slot.id)}
                onSelectHero={() => onFocusSlot(slot.id)}
              />
            ))}
          </ul>

          <button
            type="button"
            onClick={onAddSlot}
            disabled={!canAdd}
            className="border-edge text-smoke hover:border-ice/40 hover:bg-raised h-11 w-full rounded-[var(--radius-btn)] border border-dashed text-[13px] transition disabled:opacity-40"
          >
            + Добавить игрока на этом устройстве
          </button>
        </section>

        <section className="space-y-2">
          <p className="label-caps">
            Герой ·{' '}
            {activeIndex === 0
              ? myName.trim() || 'вы'
              : active.name.trim() || `игрок ${activeIndex + 1}`}
          </p>

          <HeroPicker
            taken={takenIds}
            takenBy={takenBy}
            selected={active.heroId}
            onSelect={onSelectHero}
          />
        </section>

        {error ? (
          <p className="border-copper/40 bg-copper/10 text-copper rounded-[10px] border px-3 py-2 text-[12px] leading-relaxed">
            {error}
          </p>
        ) : null}
      </div>

      {slots[0]?.heroId ? (
        <div className="border-edge bg-deep/95 fixed inset-x-0 bottom-0 z-30 border-t px-4 pt-3 pb-5 backdrop-blur">
          <div className="mx-auto max-w-2xl">
            <button
              type="button"
              disabled={busy}
              onClick={onCreate}
              className="bg-ice text-deep h-12 w-full rounded-[var(--radius-btn)] text-[15px] font-medium transition hover:brightness-105 disabled:opacity-40"
            >
              {busy ? 'Создаю партию…' : 'Пригласить игроков'}
            </button>
            <p className="text-ash mt-1.5 text-center text-[10px] leading-relaxed">
              Откроется код и QR — остальные зайдут с телефонов
            </p>
          </div>
        </div>
      ) : (
        <p className="text-ash pb-6 text-center text-[11px] leading-relaxed">
          Выберите героя — появится кнопка приглашения
        </p>
      )}
    </div>
  )
}
