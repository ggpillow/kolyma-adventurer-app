'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  CharacterPicker,
  PickFromTableNote,
  type CharacterOption,
} from '@/components/game/CharacterPicker'
import { saveSeat } from '@/lib/client/storage'

const inputClass =
  'mt-2 h-12 w-full rounded-[12px] border border-edge bg-surface px-4 text-[15px] text-bone outline-none transition placeholder:text-ash/70 focus:border-ice'

export function JoinForm({ initialCode }: { initialCode: string }) {
  const router = useRouter()

  const [step, setStep] = useState(0)
  const [code, setCode] = useState(initialCode)
  const [name, setName] = useState('')
  const [characterId, setCharacterId] = useState('')

  const [characters, setCharacters] = useState<CharacterOption[]>([])
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function loadCharacters() {
    const clean = code.trim().toUpperCase()

    if (clean.length < 4) {
      setError('Код партии — пять символов')
      return
    }
    if (!name.trim()) {
      setError('Введите имя')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/characters?code=${clean}`, { cache: 'no-store' })
      const data = await response.json()

      if (!response.ok) {
        setError(data?.message ?? 'Партия не найдена')
        return
      }

      setCode(clean)
      setCharacters(data.characters ?? [])
      setStep(1)
      window.scrollTo({ top: 0 })
    } catch {
      setError('Сервер не отвечает')
    } finally {
      setLoading(false)
    }
  }

  async function join() {
    if (!characterId) {
      setError('Выберите героя')
      return
    }

    setBusy(true)
    setError(null)

    try {
      const response = await fetch(`/api/session/${code}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), characterId }),
      })
      const data = await response.json()

      if (!response.ok) {
        setError(data?.message ?? 'Не удалось войти')
        setBusy(false)
        return
      }

      const finalCode = data.code ?? code
      saveSeat(finalCode, {
        token: data.token,
        participantId: data.participantId,
        name: name.trim(),
      })
      router.push(`/table/${finalCode}`)
    } catch {
      setError('Сервер не отвечает')
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-5 pt-6 lg:px-8">
      <Link href="/" className="label-caps hover:text-bone">
        ← На главную
      </Link>

      <h1 className="text-bone mt-5 font-[family-name:var(--font-heading)] text-[30px] leading-tight tracking-[-0.03em]">
        {step === 0 ? 'Вход по коду' : 'Ваш герой'}
      </h1>

      {step === 0 ? (
        <section className="mt-6 flex-1 space-y-4">
          <div>
            <label htmlFor="code" className="label-caps">
              Код партии
            </label>
            <input
              id="code"
              value={code}
              onChange={(event) =>
                setCode(
                  event.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, '')
                    .slice(0, 5),
                )
              }
              autoCapitalize="characters"
              autoComplete="off"
              placeholder="ACDEF"
              className={`${inputClass} text-center text-[22px] tracking-[0.24em]`}
              style={{ height: 56 }}
            />
          </div>

          <div>
            <label htmlFor="join-name" className="label-caps">
              Ваше имя
            </label>
            <input
              id="join-name"
              value={name}
              autoFocus={Boolean(initialCode)}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') void loadCharacters()
              }}
              maxLength={24}
              autoComplete="off"
              placeholder="Как вас зовут за столом"
              className={inputClass}
            />
          </div>

          <p className="text-ash text-center text-[12px]">Код показывает тот, кто создал партию.</p>
        </section>
      ) : (
        <section className="mt-4 flex-1 space-y-4">
          <p className="text-smoke text-[13px]">
            Партия <span className="text-bone">{code}</span> · {name.trim()}
          </p>
          <PickFromTableNote />
          <CharacterPicker characters={characters} value={characterId} onChange={setCharacterId} />
        </section>
      )}

      <div className="border-edge bg-deep/95 sticky bottom-0 -mx-5 mt-6 border-t px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+16px)] backdrop-blur lg:-mx-8 lg:px-8">
        {error ? <p className="text-copper mb-2 text-[13px]">{error}</p> : null}

        {step === 0 ? (
          <button
            type="button"
            onClick={() => void loadCharacters()}
            disabled={loading}
            className="bg-ice text-deep flex h-12 w-full items-center justify-center rounded-[var(--radius-btn)] text-[15px] font-medium transition hover:brightness-105 disabled:opacity-40"
          >
            {loading ? 'Ищем партию…' : 'Дальше'}
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setError(null)
                setStep(0)
              }}
              className="border-edge text-bone hover:bg-raised flex h-12 flex-1 items-center justify-center rounded-[var(--radius-btn)] border text-[14px] transition"
            >
              Назад
            </button>
            <button
              type="button"
              onClick={() => void join()}
              disabled={busy || !characterId}
              className="bg-ice text-deep flex h-12 flex-[2] items-center justify-center rounded-[var(--radius-btn)] text-[15px] font-medium transition hover:brightness-105 disabled:opacity-40"
            >
              {busy ? 'Входим…' : 'Войти в партию'}
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
