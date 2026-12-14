'use client'

export function NameStep({
  name,
  onChange,
  onNext,
}: {
  name: string
  onChange: (value: string) => void
  onNext: () => void
}) {
  return (
    <div className="relative mx-auto w-full max-w-2xl px-4 pb-24 lg:px-6">
      <div className="space-y-6 pt-2">
        <div>
          <p className="label-caps">Новая партия</p>
          <h1 className="text-bone mt-1 font-[family-name:var(--font-heading)] text-[28px] leading-tight tracking-[-0.03em]">
            Как вас зовут
          </h1>
        </div>

        <input
          value={name}
          onChange={(event) => onChange(event.target.value.slice(0, 24))}
          placeholder="Ваше имя"
          autoComplete="off"
          autoFocus
          onKeyDown={(event) => {
            if (event.key === 'Enter') onNext()
          }}
          className="border-edge bg-raised text-bone placeholder:text-ash/70 focus:border-ice h-14 w-full rounded-[12px] border px-4 text-[16px] transition outline-none"
        />
      </div>

      <div className="border-edge bg-deep/95 fixed inset-x-0 bottom-0 z-30 border-t px-4 pt-3 pb-5 backdrop-blur">
        <div className="mx-auto max-w-2xl">
          <button
            type="button"
            onClick={onNext}
            className="bg-ice text-deep h-12 w-full rounded-[var(--radius-btn)] text-[15px] font-medium transition hover:brightness-105"
          >
            Дальше
          </button>
        </div>
      </div>
    </div>
  )
}
