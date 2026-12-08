"use client"

import type { Snapshot } from "@/lib/client/useTable"
import { Icon } from "./Icon"

const INTENTS = [
  { title: "Идёт напрямик", hint: "Не ищет обхода. Гасит свет и шум." },
  { title: "Обходит сбоку", hint: "Пропадает из виду на один ход." },
  { title: "Зовёт своих", hint: "Следующая встреча будет тяжелее." },
  { title: "Бьёт по слабому", hint: "Целится в того, у кого меньше здоровья." },
  { title: "Загоняет", hint: "Отрезает путь к отступлению." },
  { title: "Выжидает", hint: "Ход пропускает, но копит силы." },
]

function pick(seed: string, size: number) {
  let hash = 0
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return hash % size
}

export function BossIntent({
  encounter,
  round,
}: {
  encounter: NonNullable<Snapshot["encounter"]>
  round: number
}) {
  const intent = INTENTS[pick(`${encounter.id}:${round}`, INTENTS.length)]

  return (
    <section className="rounded-[var(--radius-card)] border border-copper/35 bg-copper/5 px-4 py-3">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 shrink-0 text-copper">
          <Icon name="combat" className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-[13px] text-bone">
            {encounter.name}
            <span className="text-ash"> · осталось {encounter.healthRemaining}</span>
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-smoke">
            В этот ход: <span className="text-copper">{intent.title}</span>. {intent.hint}
          </p>
          <p className="mt-1.5 text-[11px] leading-relaxed text-ash">
            Броски и фигурки — на столе. Приложение только подсказывает замысел.
          </p>
        </div>
      </div>
    </section>
  )
}