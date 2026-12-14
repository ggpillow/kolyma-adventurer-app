'use client'

import type { Snapshot } from '@/lib/client/useTable'
import { BOSSES } from '@/lib/content/bestiary'
import { Icon } from './Icon'

const INTENTS = [
  { title: 'Идёт напрямик', hint: 'не ищет обхода, гасит свет и шум' },
  { title: 'Обходит сбоку', hint: 'пропадает из виду на один ход' },
  { title: 'Бьёт по слабому', hint: 'целится в того, у кого меньше здоровья' },
  { title: 'Загоняет', hint: 'отрезает путь к отступлению' },
  { title: 'Выжидает', hint: 'ход пропускает, но копит силы' },
]

function pick(seed: string, size: number) {
  let hash = 0
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return hash % size
}

export function BossCard({
  adventureSlug,
  encounter,
  round,
  players,
}: {
  adventureSlug: string
  encounter: NonNullable<Snapshot['encounter']>
  round: number
  players: number
}) {
  const boss =
    BOSSES.find((item) => item.name === encounter.name) ??
    BOSSES.find((item) => item.slug === adventureSlug) ??
    null

  const intent = INTENTS[pick(`${encounter.id}:${round}`, INTENTS.length)]

  const health = boss
    ? boss.healthNumbers.perPlayer
      ? boss.healthNumbers.perPlayer * players
      : boss.healthNumbers.base
        ? boss.healthNumbers.base
        : null
    : null

  return (
    <section className="border-copper/35 bg-copper/5 rounded-[var(--radius-card)] border p-4">
      <div className="flex items-start gap-3">
        <span className="text-copper mt-0.5 shrink-0">
          <Icon name="combat" className="h-5 w-5" />
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-bone text-[14px]">
            {encounter.name}
            <span className="text-ash"> · осталось {encounter.healthRemaining}</span>
          </p>

          {boss ? (
            <>
              <p className="text-smoke mt-1 text-[12px] leading-relaxed">{boss.short}</p>
              <p className="text-ash mt-1.5 text-[11px]">
                Урон {boss.damage}
                {health ? ` · здоровье ${health}` : ''}
                {boss.healthRule ? ` · ${boss.healthRule}` : ''}
              </p>
              <p className="text-ash mt-1.5 text-[11px] leading-relaxed">Особое: {boss.special}</p>
            </>
          ) : null}

          <p className="text-smoke mt-2 text-[12px] leading-relaxed">
            В этот ход: <span className="text-copper">{intent.title}</span> — {intent.hint}.
          </p>
          <p className="text-ash mt-1 text-[11px]">Кубики и жетоны здоровья — на столе.</p>
        </div>
      </div>
    </section>
  )
}
