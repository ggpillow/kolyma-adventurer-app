"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { addSeat, saveSeat } from "@/lib/client/storage"
import { HeroPicker } from "@/components/create/HeroPicker"

type Slot = { id: number; name: string; heroId: string | null }

/** Ответ сервера — участник сессии */
type StoredSeat = {
  token: string
  participantId: string
  name: string
  seat?: number
}

type CreateResponse = {
  code?: string
  message?: string
  participants?: StoredSeat[]
} | null

const MAX_SEATS = 5

/** Первый слот без героя. -1 — все выбраны. */
function findFirstEmptyIndex(slots: Slot[]): number {
  return slots.findIndex((slot) => !slot.heroId)
}

/** Сообщение об ошибке «пустой герой» по индексу слота. */
function emptyHeroMessage(index: number): string {
  return index === 0
    ? "Сначала выберите героя себе"
    : `Выберите героя для игрока ${index + 1}`
}

/** Имя игрока: указанное, иначе «Игрок N». */
function playerName(slot: Slot, index: number, myName: string): string {
  if (index === 0) return myName.trim() || "Игрок 1"
  return slot.name.trim() || `Игрок ${index + 1}`
}

/** Тело запроса POST /api/session */
function buildPlayersPayload(slots: Slot[], myName: string) {
  return {
    players: slots.map((slot, index) => ({
      name: playerName(slot, index, myName),
      heroId: slot.heroId,
    })),
  }
}

/** Отправляет запрос на создание партии. */
async function submitSession(
  payload: ReturnType<typeof buildPlayersPayload>,
): Promise<{ ok: true; data: CreateResponse } | { ok: false; message: string }> {
  try {
    const response = await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })

    const data = (await response.json().catch(() => null)) as CreateResponse

    if (!response.ok || !data?.code) {
      return { ok: false, message: data?.message ?? `Сервер вернул ${response.status}` }
    }

    return { ok: true, data }
  } catch {
    return { ok: false, message: "Сервер не ответил" }
  }
}

export function CreateWizard() {
  const router = useRouter()

  const [step, setStep] = useState<"name" | "heroes">("name")
  const [myName, setMyName] = useState("")
  const [slots, setSlots] = useState<Slot[]>([{ id: 1, name: "", heroId: null }])
  const [nextId, setNextId] = useState(2)
  const [activeId, setActiveId] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const active = slots.find((slot) => slot.id === activeId) ?? slots[0]
  const myHero = slots[0].heroId

  const others = slots.filter((slot) => slot.id !== active.id && slot.heroId)
  const takenIds = others.map((slot) => slot.heroId as string)
  const takenBy = Object.fromEntries(
    others.map((slot) => {
      const index = slots.findIndex((item) => item.id === slot.id)
      const label = index === 0 ? myName.trim() || "вы" : slot.name.trim() || `Игрок ${index + 1}`
      return [slot.heroId as string, label]
    }),
  )

  function patchSlot(id: number, patch: Partial<Slot>) {
    setSlots((current) => current.map((slot) => (slot.id === id ? { ...slot, ...patch } : slot)))
  }

  function addSlot() {
    if (slots.length >= MAX_SEATS) return
    setSlots((current) => [...current, { id: nextId, name: "", heroId: null }])
    setActiveId(nextId)
    setNextId((value) => value + 1)
  }

  function removeSlot(id: number) {
    if (slots.length <= 1) return
    setSlots((current) => current.filter((slot) => slot.id !== id))
    if (activeId === id) setActiveId(slots[0].id)
  }

  async function create() {
    setError(null)

    const empty = findFirstEmptyIndex(slots)
    if (empty !== -1) {
      setActiveId(slots[empty].id)
      setError(emptyHeroMessage(empty))
      return
    }

    setBusy(true)
    try {
      const result = await submitSession(buildPlayersPayload(slots, myName))

      if (!result.ok) {
        setError(result.message)
        return
      }

      const seats = result.data?.participants ?? []
      if (seats.length === 0 || !seats[0]?.token) {
        setError("Сервер не вернул места игроков")
        return
      }

      seats.forEach((item, index) => {
        const stored = { token: item.token, participantId: item.participantId, name: item.name }
        if (index === 0) saveSeat(result.data!.code!, stored)
        else addSeat(result.data!.code!, stored)
      })

      router.push(`/table/${result.data!.code}`)
    } finally {
      setBusy(false)
    }
  }

  if (step === "name") {
    return (
      <div className="relative mx-auto w-full max-w-2xl px-4 pb-24 lg:px-6">
        <div className="space-y-6 pt-2">
          <div>
            <p className="label-caps">Новая партия</p>
            <h1 className="mt-1 font-[family-name:var(--font-heading)] text-[28px] leading-tight tracking-[-0.03em] text-bone">
              Как вас зовут
            </h1>
          </div>

          <input
            value={myName}
            onChange={(event) => setMyName(event.target.value.slice(0, 24))}
            placeholder="Ваше имя"
            autoComplete="off"
            autoFocus
            onKeyDown={(event) => {
              if (event.key === "Enter") setStep("heroes")
            }}
            className="h-14 w-full rounded-[12px] border border-edge bg-raised px-4 text-[16px] text-bone outline-none transition placeholder:text-ash/70 focus:border-ice"
          />
        </div>

        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-edge bg-deep/95 px-4 pb-5 pt-3 backdrop-blur">
          <div className="mx-auto max-w-2xl">
            <button
              type="button"
              onClick={() => setStep("heroes")}
              className="h-12 w-full rounded-[var(--radius-btn)] bg-ice text-[15px] font-medium text-deep transition hover:brightness-105"
            >
              Дальше
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="relative mx-auto w-full max-w-2xl px-4 pb-28 lg:px-6">
      {/* Виньетка по краям на компьютере */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-20 hidden lg:block"
        style={{
          background:
            "radial-gradient(ellipse 78% 68% at 50% 42%, transparent 42%, rgba(5,8,13,0.62) 100%)",
        }}
      />

      <div className="space-y-6 pt-2">
        <div>
          <p className="label-caps">Новая партия</p>
          <h1 className="mt-1 font-[family-name:var(--font-heading)] text-[28px] leading-tight tracking-[-0.03em] text-bone">
            Кто за столом
          </h1>
        </div>

        <section className="space-y-2">
          <ul className="space-y-2">
            {slots.map((slot, index) => {
              const isActive = slot.id === active.id

              return (
                <li
                  key={slot.id}
                  className={[
                    "rounded-[var(--radius-card)] border bg-surface p-3 transition",
                    isActive ? "border-ice/60" : "border-edge",
                  ].join(" ")}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-5 shrink-0 text-center text-[12px] tabular-nums text-ash">
                      {index + 1}
                    </span>

                    <input
                      value={index === 0 ? myName : slot.name}
                      onFocus={() => setActiveId(slot.id)}
                      onChange={(event) => {
                        const value = event.target.value.slice(0, 24)
                        if (index === 0) {
                          setMyName(value)
                          return
                        }
                        patchSlot(slot.id, { name: value })
                      }}
                      placeholder={index === 0 ? "Ваше имя" : `Имя игрока ${index + 1}`}
                      autoComplete="off"
                      className="h-10 min-w-0 flex-1 rounded-[10px] border border-edge bg-raised px-3 text-[14px] text-bone outline-none transition placeholder:text-ash/70 focus:border-ice"
                    />

                    {slots.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => removeSlot(slot.id)}
                        title="Убрать"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-edge text-[16px] leading-none text-smoke transition hover:bg-raised"
                      >
                        ×
                      </button>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveId(slot.id)}
                    className={[
                      "mt-2 flex w-full items-center gap-2 rounded-[10px] border px-3 py-2 text-left transition",
                      slot.heroId
                        ? "border-edge bg-raised"
                        : "border-dashed border-edge bg-surface/40 hover:border-ice/40",
                    ].join(" ")}
                  >
                    <span className="flex-1 text-[13px] text-bone">
                      {slot.heroId ? "Герой выбран · нажмите, чтобы сменить" : "Выбрать героя"}
                    </span>
                    <span className="shrink-0 text-[11px] text-ash">→</span>
                  </button>
                </li>
              )
            })}
          </ul>

          <button
            type="button"
            onClick={addSlot}
            disabled={slots.length >= MAX_SEATS}
            className="h-11 w-full rounded-[var(--radius-btn)] border border-dashed border-edge text-[13px] text-smoke transition hover:border-ice/40 hover:bg-raised disabled:opacity-40"
          >
            + Добавить игрока на этом устройстве
          </button>
        </section>

        <section className="space-y-2">
          <p className="label-caps">
            Герой ·{" "}
            {active.id === slots[0].id
              ? myName.trim() || "вы"
              : active.name.trim() || `игрок ${slots.findIndex((s) => s.id === active.id) + 1}`}
          </p>

          <HeroPicker
            taken={takenIds}
            takenBy={takenBy}
            selected={active.heroId}
            onSelect={(heroId) => patchSlot(active.id, { heroId })}
          />
        </section>

        {error ? (
          <p className="rounded-[10px] border border-copper/40 bg-copper/10 px-3 py-2 text-[12px] leading-relaxed text-copper">
            {error}
          </p>
        ) : null}
      </div>

      {myHero ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-edge bg-deep/95 px-4 pb-5 pt-3 backdrop-blur">
          <div className="mx-auto max-w-2xl">
            <button
              type="button"
              disabled={busy}
              onClick={create}
              className="h-12 w-full rounded-[var(--radius-btn)] bg-ice text-[15px] font-medium text-deep transition hover:brightness-105 disabled:opacity-40"
            >
              {busy ? "Создаю партию…" : "Пригласить игроков"}
            </button>
            <p className="mt-1.5 text-center text-[10px] leading-relaxed text-ash">
              Откроется код и QR — остальные зайдут с телефонов
            </p>
          </div>
        </div>
      ) : (
        <p className="pb-6 text-center text-[11px] leading-relaxed text-ash">
          Выберите героя — появится кнопка приглашения
        </p>
      )}
    </div>
  )
}