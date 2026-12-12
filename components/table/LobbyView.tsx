"use client"

import { useState } from "react"
import type { Snapshot } from "@/lib/client/useTable"
import type { StoredSeat } from "@/lib/client/storage"
import { getSeat } from "@/lib/client/storage"
import { ADVENTURES } from "@/lib/content/adventures"
import { PolaroidThumb } from "@/components/game/Polaroid"
import { QrCode } from "@/components/game/QrCode"
import { AddLocalPlayerSheet } from "@/components/game/AddLocalPlayerSheet"

const STORIES = ADVENTURES.filter((item) => item.status !== "wip")

export function LobbyView({
  snapshot,
  meId,
  localIds,
  emit,
  onLocalAdded,
  refresh,
}: {
  snapshot: Snapshot
  meId: string
  localIds: string[]
  emit: (event: string, payload?: unknown) => void
  onLocalAdded: (seat: StoredSeat) => void
  refresh?: () => void | Promise<void>
}) {
  const [adding, setAdding] = useState(false)
  const [slug, setSlug] = useState<string>(STORIES[0]?.slug ?? "")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const code = snapshot.session.code
  const participants = snapshot.participants
  const me = participants.find((participant) => participant.id === meId)
  const creator = participants.find((participant) => participant.role === "CREATOR")
  const isCreator = me?.role === "CREATOR"

  const count = participants.length
  const max = snapshot.adventure.maxPlayers
  const full = count >= max
  const emptySlots = Math.max(0, max - count)

  async function begin() {
    setError(null)

    if (!slug) return setError("Выберите сюжет")

    const seat = getSeat(code)
    if (!seat?.token) return setError("Это устройство не привязано к месту — войдите по коду заново")

    setBusy(true)

    try {
      const response = await fetch(`/api/session/${code}/adventure`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: seat.token, slug }),
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        setError(data?.message ?? `Сервер вернул ${response.status}`)
        return
      }

      await refresh?.()
      emit("session:start")
    } catch {
      setError("Сервер не ответил")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="label-caps">Сбор за столом</p>
        <h1 className="mt-1 font-[family-name:var(--font-heading)] text-[28px] leading-tight tracking-[-0.03em] text-bone lg:text-[32px]">
          {snapshot.adventure.title}
        </h1>
      </div>

      <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
        <section className="flex flex-col items-center rounded-[var(--radius-card)] border border-edge bg-surface p-5 edge-cold">
          <p className="label-caps">Код партии</p>
          <p className="mt-2 font-[family-name:var(--font-heading)] text-[40px] leading-none tracking-[0.18em] text-bone">
            {code}
          </p>

          <div className="mt-5">
            <QrCode path={`/join?code=${code}`} />
          </div>

          <p className="mt-4 max-w-[240px] text-center text-[12px] leading-relaxed text-ash">
            Наведите камеру телефона. Остальные заходят по коду и выбирают своего героя.
          </p>
        </section>

        <div className="space-y-4">
          <section className="overflow-hidden rounded-[var(--radius-card)] border border-edge bg-surface edge-cold">
            <div className="flex items-center justify-between border-b border-edge px-4 py-3">
              <p className="label-caps">За столом</p>
              <p className="text-[11px] tabular-nums text-ash">
                {count} из {max}
              </p>
            </div>

            {participants.map((participant) => {
              const hero = participant.characters[0]
              const local = localIds.includes(participant.id)

              return (
                <div
                  key={participant.id}
                  className="flex items-center gap-3 border-b border-edge px-4 py-3 last:border-b-0"
                >
                  <PolaroidThumb name={hero?.name ?? participant.name} size={40} />

                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 truncate text-[14px] text-bone">
                      {participant.name}
                      {participant.role === "CREATOR" ? (
                        <span className="rounded-full bg-copper/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-copper">
                          лидер
                        </span>
                      ) : null}
                    </p>
                    <p className="truncate text-[12px] text-ash">
                      {hero ? `${hero.name} · ${hero.role ?? "выживший"}` : "герой не выбран"}
                    </p>
                  </div>

                  {local ? (
                    <span className="shrink-0 text-[11px] text-glow">это устройство</span>
                  ) : (
                    <span
                      className={[
                        "h-1.5 w-1.5 shrink-0 rounded-full",
                        participant.connected ? "bg-glow" : "bg-edge",
                      ].join(" ")}
                      title={participant.connected ? "в сети" : "не в сети"}
                    />
                  )}
                </div>
              )
            })}

            {Array.from({ length: emptySlots }).map((_, index) => (
              <div
                key={`empty-${index}`}
                className="flex items-center gap-3 border-t border-dashed border-edge px-4 py-3"
              >
                <span className="flex h-[40px] w-10 shrink-0 items-center justify-center rounded-[2px] border border-dashed border-edge text-[14px] text-ash">
                  +
                </span>
                <p className="text-[13px] text-ash">Свободное место</p>
              </div>
            ))}
          </section>

          {isCreator ? (
            <>
              <button
                type="button"
                onClick={() => setAdding(true)}
                disabled={full}
                className="flex h-11 w-full items-center justify-center rounded-[var(--radius-btn)] border border-edge text-[13px] text-bone transition hover:border-ice/40 hover:bg-raised disabled:opacity-40"
              >
                Добавить игрока на это устройство
              </button>

              <section className="space-y-2">
                <p className="label-caps">Сюжет</p>

                <ul className="space-y-2">
                  {STORIES.map((story) => {
                    const active = story.slug === slug

                    return (
                      <li key={story.slug}>
                        <button
                          type="button"
                          onClick={() => setSlug(story.slug)}
                          className={[
                            "w-full rounded-[var(--radius-card)] border px-4 py-3 text-left transition",
                            active
                              ? "border-ice bg-ice/10"
                              : "border-edge bg-surface hover:border-ice/40 hover:bg-raised",
                          ].join(" ")}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-[15px] text-bone">{story.title}</p>
                            <span className="shrink-0 rounded-full bg-ice/15 px-2 py-0.5 text-[10px] uppercase tracking-[0.06em] text-glow">
                              {story.difficultyLabel}
                            </span>
                          </div>
                          <p className="mt-1 text-[12px] leading-relaxed text-smoke">{story.tagline}</p>
                          <p className="mt-1 text-[11px] text-ash">
                            {story.minPlayers}–{story.maxPlayers} игроков · привалов {story.campsiteCount}
                          </p>
                        </button>
                      </li>
                    )
                  })}
                </ul>

                {error ? (
                  <p className="rounded-[10px] border border-copper/40 bg-copper/10 px-3 py-2 text-[12px] leading-relaxed text-copper">
                    {error}
                  </p>
                ) : null}

                <button
                  type="button"
                  onClick={begin}
                  disabled={busy || !slug}
                  className="h-13 w-full rounded-[var(--radius-btn)] bg-ice text-[15px] font-medium text-deep transition hover:brightness-105 disabled:bg-raised disabled:text-ash"
                  style={{ height: 52 }}
                >
                  {busy ? "Начинаем…" : "Начать партию"}
                </button>

                <p className="text-[11px] leading-relaxed text-ash">
                  Один за столом — тоже партия: остальные смогут подключиться позже по коду.
                </p>
              </section>
            </>
          ) : (
            <section className="rounded-[var(--radius-card)] border border-edge bg-surface px-4 py-6 text-center">
              <p className="text-[14px] text-bone">Ждём начала</p>
              <p className="mx-auto mt-1.5 max-w-xs text-[12px] leading-relaxed text-ash">
                {creator?.name ?? "Создатель"} выбирает сюжет. Как только он нажмёт «Начать»,
                у всех откроется подготовка к игре.
              </p>
            </section>
          )}
        </div>
      </div>

      {adding ? (
        <AddLocalPlayerSheet code={code} onClose={() => setAdding(false)} onAdded={onLocalAdded} />
      ) : null}
    </div>
  )
}