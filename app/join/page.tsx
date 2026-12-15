'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { saveSeat } from '@/lib/client/storage'
import { HeroPicker } from '@/components/game/screens/create/heroPicker/HeroPicker'

/** Тело POST /api/session/[code]/join */
type JoinBody = {
  name: string
  heroId: string
}

/** Ответ сервера */
type JoinResponse = {
  code?: string
  token?: string
  participantId?: string
  seat?: number
  message?: string
} | null

/** Валидация формы. Возвращает текст ошибки или null, если всё ок. */
function validateJoinForm(code: string, name: string, heroId: string | null): string | null {
  if (code.trim().length < 4) return 'Введите код партии'
  if (!name.trim()) return 'Введите имя'
  if (!heroId) return 'Выберите героя'
  return null
}

/** Выполняет POST /join. Либо ok+data, либо сообщение об ошибке. */
async function submitJoin(
  code: string,
  body: JoinBody,
): Promise<{ ok: true; data: JoinResponse } | { ok: false; message: string }> {
  try {
    const response = await fetch(`/api/session/${code.trim().toUpperCase()}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    const data = (await response.json().catch(() => null)) as JoinResponse

    if (!response.ok) {
      return { ok: false, message: data?.message ?? `Сервер вернул ${response.status}` }
    }

    if (!data?.token || !data?.participantId) {
      return { ok: false, message: 'Сервер не вернул место игрока' }
    }

    return { ok: true, data }
  } catch {
    return { ok: false, message: 'Сервер не ответил' }
  }
}

/** Сохраняет токен устройства в localStorage. Возвращает код партии для навигации. */
function persistSeat(data: JoinResponse, name: string): string | null {
  if (!data?.code || !data.token || !data.participantId) return null

  saveSeat(data.code, {
    token: data.token,
    participantId: data.participantId,
    name: name.trim(),
  })
  return data.code
}

export default function JoinPage() {
  const router = useRouter()

  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [heroId, setHeroId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const fromLink = new URLSearchParams(window.location.search).get('code')
    if (!fromLink) return

    // setState в колбэке, а не синхронно в теле эффекта — иначе React 19 ругается
    const id = window.setTimeout(() => setCode(fromLink.toUpperCase().slice(0, 6)), 0)
    return () => window.clearTimeout(id)
  }, [])

  async function submit() {
    setError(null)

    const validationError = validateJoinForm(code, name, heroId)
    if (validationError) {
      setError(validationError)
      return
    }

    setBusy(true)
    try {
      const result = await submitJoin(code, { name: name.trim(), heroId: heroId! })
      if (!result.ok) {
        setError(result.message)
        return
      }

      const targetCode = persistSeat(result.data, name)
      if (!targetCode) {
        setError('Сервер не вернул место игрока')
        return
      }

      router.push(`/table/${targetCode}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl space-y-5 px-4 py-8 pb-28 lg:px-6">
      <div>
        <p className="label-caps">Присоединиться</p>
        <h1 className="text-bone mt-1 font-[family-name:var(--font-heading)] text-[28px] leading-tight tracking-[-0.03em]">
          Вход по коду
        </h1>
      </div>

      <div className="space-y-2">
        <input
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase().slice(0, 6))}
          placeholder="КОД"
          autoComplete="off"
          className="border-edge bg-raised text-bone focus:border-ice h-14 w-full rounded-[12px] border text-center text-[26px] tracking-[0.2em] tabular-nums transition outline-none"
        />
        <input
          value={name}
          onChange={(event) => setName(event.target.value.slice(0, 24))}
          placeholder="Ваше имя"
          autoComplete="off"
          className="border-edge bg-raised text-bone focus:border-ice h-11 w-full rounded-[12px] border px-4 text-[15px] transition outline-none"
        />
      </div>

      <div>
        <p className="label-caps">Герой</p>
        <div className="mt-2">
          <HeroPicker taken={[]} selected={heroId} onSelect={setHeroId} />
        </div>
      </div>

      {error ? (
        <p className="border-copper/40 bg-copper/10 text-copper rounded-[10px] border px-3 py-2 text-[12px] leading-relaxed">
          {error}
        </p>
      ) : null}

      {heroId ? (
        <div className="border-edge bg-deep/95 fixed inset-x-0 bottom-0 z-30 border-t px-4 pt-3 pb-5 backdrop-blur">
          <div className="mx-auto max-w-2xl">
            <button
              type="button"
              disabled={busy}
              onClick={submit}
              className="bg-ice text-deep h-12 w-full rounded-[var(--radius-btn)] text-[15px] font-medium transition hover:brightness-105 disabled:opacity-40"
            >
              {busy ? 'Вхожу…' : 'Войти в партию'}
            </button>
          </div>
        </div>
      ) : (
        <p className="text-ash pb-6 text-center text-[11px] leading-relaxed">
          Выберите героя — появится кнопка входа
        </p>
      )}
    </main>
  )
}
