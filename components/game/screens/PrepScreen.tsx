"use client"

import type { Snapshot } from "@/lib/client/useTable"
import { adventureFor } from "@/lib/content/adventures"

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
    { title: "Поле", body: "Соберите поле по схеме приключения. Стартовый тайл — рубашкой вниз, финальный — вверх." },
    { title: "Жетоны", body: `Выложите жетоны исследований, привалов (${snapshot.session.campsitesTotal}) и выхода так, как указано в приключении.` },
    { title: "Колоды", body: "Четыре стопки тайлов по цветам. Колоды ресурсов, ценностей, событий и врагов — лицевой стороной вниз. Врагов разделите по символу опасности. Предметы — в открытую." },
    { title: "Герои", body: "Каждый тянет вслепую карту персонажа, кладёт на планшет, выставляет здоровье и энергию жетонами и берёт стартовый предмет." },
    { title: "Жетон лидера", body: "Передайте старшему игроку. Он ходит первым и читает завязку." },
    { title: "Кубики", body: "Белый и чёрный — рядом с полем. Все броски делаются руками." },
  ]

  return (
    <div className="space-y-5">
      <div>
        <p className="label-caps">Подготовка · памятка</p>
        <h1 className="mt-1 font-[family-name:var(--font-heading)] text-[28px] leading-tight tracking-[-0.03em] text-bone">
          {snapshot.adventure.title}
        </h1>
        {adventure ? <p className="mt-1 text-[13px] text-ash">{adventure.tagline} · сложность {adventure.difficulty}</p> : null}
      </div>

      <ol className="space-y-2">
        {steps.map((step, index) => (
          <li key={step.title} className="flex gap-4 rounded-[var(--radius-card)] border border-edge bg-surface p-4">
            <span className="text-[13px] font-medium tabular-nums text-ice">{String(index + 1).padStart(2, "0")}</span>
            <div>
              <p className="text-[14px] text-bone">{step.title}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-smoke">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>

      {adventure ? (
        <section className="rounded-[var(--radius-card)] border border-edge bg-surface p-4">
          <p className="label-caps">Задачи привалов</p>
          <ol className="mt-2 space-y-2">
            {adventure.camps.map((task, index) => (
              <li key={index} className="text-[13px] leading-relaxed text-smoke">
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
          className="flex h-12 flex-1 items-center justify-center rounded-[var(--radius-btn)] border border-edge text-[14px] text-bone transition hover:bg-raised"
        >
          Пропустить
        </button>
        <button
          type="button"
          onClick={onNext}
          className="flex h-12 flex-[2] items-center justify-center rounded-[var(--radius-btn)] bg-ice text-[15px] font-medium text-deep transition hover:brightness-105"
        >
          К схеме поля
        </button>
      </div>
    </div>
  )
}