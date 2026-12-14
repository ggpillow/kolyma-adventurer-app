'use client'

import type { Snapshot } from '@/lib/client/useTable'
import { adventureFor } from '@/lib/content/adventures'

export function PrepScreen({
  snapshot,
  onNext,
  onSkip,
}: {
  snapshot: Snapshot
  onNext: () => void
  onSkip: () => void
}) {
  const adventure = adventureFor(snapshot.adventure.slug)

  const steps = [
    {
      title: 'Поле',
      body: 'Соберите поле по схеме приключения. Стартовый тайл — рубашкой вниз, финальный — вверх.',
    },
    {
      title: 'Жетоны',
      body: `Выложите жетоны исследований, привалов (${snapshot.session.campsitesTotal}) и выхода так, как указано в приключении.`,
    },
    {
      title: 'Колоды',
      body: 'Четыре стопки тайлов по цветам. Колоды ресурсов, ценностей, событий и врагов — лицевой стороной вниз. Врагов разделите по символу опасности. Предметы — в открытую.',
    },
    {
      title: 'Герои',
      body: 'Каждый тянет вслепую карту персонажа, кладёт на планшет, выставляет здоровье и энергию жетонами и берёт стартовый предмет.',
    },
    { title: 'Жетон лидера', body: 'Передайте старшему игроку. Он ходит первым и читает завязку.' },
    { title: 'Кубики', body: 'Белый и чёрный — рядом с полем. Все броски делаются руками.' },
  ]

  return (
    <div className="space-y-5">
      <div>
        <p className="label-caps">Подготовка · памятка</p>
        <h1 className="text-bone mt-1 font-[family-name:var(--font-heading)] text-[28px] leading-tight tracking-[-0.03em]">
          {snapshot.adventure.title}
        </h1>
        {adventure ? (
          <p className="text-ash mt-1 text-[13px]">
            {adventure.tagline} · сложность {adventure.difficulty}
          </p>
        ) : null}
      </div>

      <ol className="space-y-2">
        {steps.map((step, index) => (
          <li
            key={step.title}
            className="border-edge bg-surface flex gap-4 rounded-[var(--radius-card)] border p-4"
          >
            <span className="text-ice text-[13px] font-medium tabular-nums">
              {String(index + 1).padStart(2, '0')}
            </span>
            <div>
              <p className="text-bone text-[14px]">{step.title}</p>
              <p className="text-smoke mt-1 text-[13px] leading-relaxed">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>

      {adventure ? (
        <section className="border-edge bg-surface rounded-[var(--radius-card)] border p-4">
          <p className="label-caps">Задачи привалов</p>
          <ol className="mt-2 space-y-2">
            {adventure.camps.map((task, index) => (
              <li key={index} className="text-smoke text-[13px] leading-relaxed">
                <span className="text-ash">{index + 1}.</span> {task}
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onSkip}
          className="border-edge text-bone hover:bg-raised flex h-12 flex-1 items-center justify-center rounded-[var(--radius-btn)] border text-[14px] transition"
        >
          Пропустить
        </button>
        <button
          type="button"
          onClick={onNext}
          className="bg-ice text-deep flex h-12 flex-[2] items-center justify-center rounded-[var(--radius-btn)] text-[15px] font-medium transition hover:brightness-105"
        >
          К схеме поля
        </button>
      </div>
    </div>
  )
}
