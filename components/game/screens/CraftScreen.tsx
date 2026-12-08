"use client"

import { useEffect, useState } from "react"
import { RESOURCES, resourceName } from "@/lib/content/resources"
import type { CraftResult } from "@/shared/events"
import { Sheet } from "@/components/ui/Sheet"

type Row = {
  key: string
  name: string
  effect: string
  ingredients: string[]
  discoveredBy: string | null
}

const MAX = 3

export function CraftScreen({
  code,
  emit,
  result,
  onResultClose,
  version,
}: {
  code: string
  emit: (event: string, payload?: unknown) => void
  result: CraftResult | null
  onResultClose: () => void
  version: number
}) {
  const [selected, setSelected] = useState<string[]>([])
  const [rows, setRows] = useState<{ recipes: Row[]; total: number; open: boolean } | null>(null)

  useEffect(() => {
    let alive = true
    fetch(`/api/session/${code}/craft`, { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        if (!alive) return
        setRows({ recipes: data.recipes ?? [], total: data.total ?? 0, open: Boolean(data.open) })
      })
      .catch(() => {
        if (alive) setRows({ recipes: [], total: 0, open: false })
      })
    return () => {
      alive = false
    }
  }, [code, version])

  function toggle(key: string) {
    setSelected((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : current.length >= MAX ? current : [...current, key],
    )
  }

  function closeResult() {
    if (result?.ok) setSelected([])
    onResultClose()
  }

  const known = rows?.recipes.filter((row) => row.discoveredBy) ?? []

  return (
    <div className="space-y-5">
      <div>
        <p className="label-caps">Крафт</p>
        <h1 className="mt-1 font-[family-name:var(--font-heading)] text-[26px] leading-tight tracking-[-0.03em] text-bone">
          Соедините ресурсы
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-smoke">
          Выберите 2–3 карты ресурсов из тех, что лежат у вас на руках. «Мусор» заменяет один недостающий ресурс.
          Создание стоит 1 единицу энергии — отметьте её на планшете.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
        {RESOURCES.map((resource) => {
          const active = selected.includes(resource.key)
          const blocked = !active && selected.length >= MAX
          return (
            <button
              key={resource.key}
              type="button"
              disabled={blocked}
              onClick={() => toggle(resource.key)}
              className={[
                "flex aspect-[3/4] flex-col justify-between rounded-[10px] border p-2 text-left transition",
                active ? "-translate-y-0.5 border-ice bg-ice/15" : "border-edge bg-surface hover:border-ice/40 hover:bg-raised",
                blocked ? "opacity-35" : "",
              ].join(" ")}
            >
              <span className="text-[10px] tabular-nums text-ash">{resource.deck > 0 ? `×${resource.deck}` : "замена"}</span>
              <span className={["text-[13px] leading-tight", active ? "text-bone" : "text-smoke"].join(" ")}>
                {resource.name}
              </span>
            </button>
          )
        })}
      </div>

      <div className="sticky bottom-20 z-10 rounded-[var(--radius-card)] border border-edge bg-deep/95 p-3 backdrop-blur lg:bottom-4">
        <div className="flex min-h-9 flex-wrap items-center gap-1.5">
          {selected.length === 0 ? (
            <span className="text-[13px] text-ash">Ничего не выбрано</span>
          ) : (
            selected.map((key, index) => (
              <span key={key} className="flex items-center gap-1.5">
                {index > 0 ? <span className="text-ash">+</span> : null}
                <span className="rounded-full border border-ice/40 bg-ice/10 px-2.5 py-1 text-[12px] text-glow">
                  {resourceName(key)}
                </span>
              </span>
            ))
          )}
        </div>

        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => setSelected([])}
            disabled={selected.length === 0}
            className="flex h-11 flex-1 items-center justify-center rounded-[var(--radius-btn)] border border-edge text-[14px] text-bone transition hover:bg-raised disabled:opacity-40"
          >
            Сбросить
          </button>
          <button
            type="button"
            onClick={() => emit("craft:attempt", { resources: selected })}
            disabled={selected.length < 2}
            className="flex h-11 flex-[2] items-center justify-center rounded-[var(--radius-btn)] bg-ice text-[15px] font-medium text-deep transition hover:brightness-105 disabled:opacity-40"
          >
            Попробовать
          </button>
        </div>
      </div>

      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <p className="label-caps">Известные рецепты</p>
          <span className="text-[11px] tabular-nums text-ash">
            {known.length} из {rows?.total ?? 16}
          </span>
        </div>

        {rows === null ? (
          <p className="label-caps animate-pulse">Загружаем</p>
        ) : known.length === 0 ? (
          <p className="rounded-[var(--radius-card)] border border-dashed border-edge bg-surface/50 px-4 py-8 text-center text-[13px] text-ash">
            Пока ни одного. Первый удачный крафт откроет рецепт всем за столом.
          </p>
        ) : (
          <ul className="space-y-2">
            {known.map((row) => (
              <li key={row.key} className="rounded-[var(--radius-card)] border border-edge bg-surface p-4 edge-cold">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[15px] text-bone">{row.name}</p>
                  <span className="shrink-0 text-[11px] text-ash">открыл(а) {row.discoveredBy}</span>
                </div>
                <p className="mt-0.5 text-[12px] text-ash">{row.effect}</p>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {row.ingredients.map((key, index) => (
                    <span key={`${key}-${index}`} className="flex items-center gap-1.5">
                      {index > 0 ? <span className="text-[12px] text-ash">+</span> : null}
                      <span className="rounded-full border border-edge bg-raised px-2.5 py-1 text-[11px] text-smoke">
                        {resourceName(key)}
                      </span>
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setSelected(row.ingredients)}
                  className="mt-3 text-[12px] text-ice transition hover:text-glow"
                >
                  Подставить в набор
                </button>
              </li>
            ))}
          </ul>
        )}

        {rows?.open && rows.recipes.some((row) => !row.discoveredBy) ? (
          <div className="mt-4 rounded-[var(--radius-card)] border border-dashed border-copper/40 bg-copper/5 p-4">
            <p className="label-caps text-copper">Таблица для проверки</p>
            <p className="mt-1 text-[11px] leading-relaxed text-ash">
              Режим демонстрации. В обычной игре список ниже скрыт — рецепты открываются только крафтом.
            </p>
            <ul className="mt-3 space-y-1.5">
              {rows.recipes.filter((row) => !row.discoveredBy).map((row) => (
                <li key={row.key} className="flex flex-wrap items-baseline gap-1.5 text-[12px] text-smoke">
                  <span className="text-bone">{row.name}</span>
                  <span className="text-ash">=</span>
                  <span>{row.ingredients.map(resourceName).join(" + ")}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {result ? (
        <Sheet
          title={result.ok ? "Получилось" : "Ничего не вышло"}
          {...(result.ok ? {} : { description: "Ресурсы остаются у вас, энергия потрачена." })}
          onClose={closeResult}
        >
          {result.ok ? (
            <div className="space-y-4">
              <div className="mx-auto w-[220px] rotate-[-1.5deg] bg-[#ece7dd] p-4 pb-5 text-center shadow-[0_14px_28px_-14px_rgba(0,0,0,0.9)]">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6a6f72]">возьмите карту</p>
                <p className="mt-2 font-[family-name:var(--font-heading)] text-[22px] leading-tight text-[#1d2228]">
                  {result.name}
                </p>
                <p className="mt-2 text-[11px] leading-snug text-[#4b5157]">{result.effect}</p>
              </div>

              <p className="text-center text-[13px] leading-relaxed text-smoke">
                Сбросьте израсходованные ресурсы и положите карту перед собой.
                <br />
                <span className={result.discovered ? "text-glow" : "text-ash"}>
                  {result.discovered ? "Рецепт открыт для всех за столом." : "Этот рецепт уже был известен."}
                </span>
              </p>
            </div>
          ) : (
            <p className="text-[13px] leading-relaxed text-smoke">{result.message}</p>
          )}

          <button
            type="button"
            onClick={closeResult}
            className="mt-4 flex h-12 w-full items-center justify-center rounded-[var(--radius-btn)] bg-ice text-[15px] font-medium text-deep transition hover:brightness-105"
          >
            {result.ok ? "Взял(а) карту" : "Понятно"}
          </button>
        </Sheet>
      ) : null}
    </div>
  )
}