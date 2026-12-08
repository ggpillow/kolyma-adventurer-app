"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { saveSeat } from "@/lib/client/storage"
import { HeroPicker } from "@/components/create/HeroPicker"

export default function JoinPage() {
  const router = useRouter()

  const [code, setCode] = useState("")
  const [name, setName] = useState("")
  const [heroId, setHeroId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const fromLink = new URLSearchParams(window.location.search).get("code")
    if (!fromLink) return

    // setState в колбэке, а не синхронно в теле эффекта — иначе React 19 ругается
    const id = window.setTimeout(() => setCode(fromLink.toUpperCase().slice(0, 6)), 0)
    return () => window.clearTimeout(id)
  }, [])

  async function submit() {
    setError(null)

    if (code.trim().length < 4) return setError("Введите код партии")
    if (!name.trim()) return setError("Введите имя")
    if (!heroId) return setError("Выберите героя")

    setBusy(true)

    try {
      const response = await fetch(`/api/session/${code.trim().toUpperCase()}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), heroId }),
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        setError(data?.message ?? `Сервер вернул ${response.status}`)
        return
      }

      if (!data?.token || !data?.participantId) {
        setError("Сервер не вернул место игрока")
        return
      }

      saveSeat(data.code, {
        token: data.token,
        participantId: data.participantId,
        name: name.trim(),
      })

      router.push(`/table/${data.code}`)
    } catch {
      setError("Сервер не ответил")
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl space-y-5 px-4 py-8 pb-28 lg:px-6">
      <div>
        <p className="label-caps">Присоединиться</p>
        <h1 className="mt-1 font-[family-name:var(--font-heading)] text-[28px] leading-tight tracking-[-0.03em] text-bone">
          Вход по коду
        </h1>
      </div>

      <div className="space-y-2">
        <input
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase().slice(0, 6))}
          placeholder="КОД"
          autoComplete="off"
          className="h-14 w-full rounded-[12px] border border-edge bg-raised text-center text-[26px] tabular-nums tracking-[0.2em] text-bone outline-none transition focus:border-ice"
        />
        <input
          value={name}
          onChange={(event) => setName(event.target.value.slice(0, 24))}
          placeholder="Ваше имя"
          autoComplete="off"
          className="h-11 w-full rounded-[12px] border border-edge bg-raised px-4 text-[15px] text-bone outline-none transition focus:border-ice"
        />
      </div>

      <div>
        <p className="label-caps">Герой</p>
        <div className="mt-2">
          <HeroPicker taken={[]} selected={heroId} onSelect={setHeroId} />
        </div>
      </div>

      {error ? (
        <p className="rounded-[10px] border border-copper/40 bg-copper/10 px-3 py-2 text-[12px] leading-relaxed text-copper">
          {error}
        </p>
      ) : null}

      {heroId ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-edge bg-deep/95 px-4 pb-5 pt-3 backdrop-blur">
          <div className="mx-auto max-w-2xl">
            <button
              type="button"
              disabled={busy}
              onClick={submit}
              className="h-12 w-full rounded-[var(--radius-btn)] bg-ice text-[15px] font-medium text-deep transition hover:brightness-105 disabled:opacity-40"
            >
              {busy ? "Вхожу…" : "Войти в партию"}
            </button>
          </div>
        </div>
      ) : (
        <p className="pb-6 text-center text-[11px] leading-relaxed text-ash">
          Выберите героя — появится кнопка входа
        </p>
      )}
    </main>
  )
}