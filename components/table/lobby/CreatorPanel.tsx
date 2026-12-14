'use client'

import { useState } from 'react'
import { getSeat } from '@/lib/client/storage'
import { STORIES, initialSlug, validateLobby, submitLobbyAdventure } from './lobbyRules'

export function CreatorPanel({ code, onStart }: { code: string; onStart: () => void }) {
  const [slug, setSlug] = useState<string>(initialSlug())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function begin() {
    setError(null)

    const validationError = validateLobby(slug, code)
    if (validationError) {
      setError(validationError)
      return
    }

    const seat = getSeat(code)
    if (!seat?.token) return

    setBusy(true)
    try {
      const result = await submitLobbyAdventure(code, seat.token, slug)
      if (!result.ok) {
        setError(result.message)
        return
      }
      onStart()
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="space-y-2">
      <p className="label-caps">Сюжет</p>

      <ul className="space-y-2">
        {STORIES.map((story) => (
          <li key={story.slug}>
            <button
              type="button"
              onClick={() => setSlug(story.slug)}
              className={[
                'w-full rounded-[var(--radius-card)] border px-4 py-3 text-left transition',
                story.slug === slug
                  ? 'border-ice bg-ice/10'
                  : 'border-edge bg-surface hover:border-ice/40 hover:bg-raised',
              ].join(' ')}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-bone text-[15px]">{story.title}</p>
                <span className="bg-ice/15 text-glow shrink-0 rounded-full px-2 py-0.5 text-[10px] tracking-[0.06em] uppercase">
                  {story.difficultyLabel}
                </span>
              </div>
              <p className="text-smoke mt-1 text-[12px] leading-relaxed">{story.tagline}</p>
              <p className="text-ash mt-1 text-[11px]">
                {story.minPlayers}–{story.maxPlayers} игроков · привалов {story.campsiteCount}
              </p>
            </button>
          </li>
        ))}
      </ul>

      {error ? (
        <p className="border-copper/40 bg-copper/10 text-copper rounded-[10px] border px-3 py-2 text-[12px] leading-relaxed">
          {error}
        </p>
      ) : null}

      <button
        type="button"
        onClick={begin}
        disabled={busy || !slug}
        className="bg-ice text-deep disabled:bg-raised disabled:text-ash h-[52px] w-full rounded-[var(--radius-btn)] text-[15px] font-medium transition hover:brightness-105"
      >
        {busy ? 'Начинаем…' : 'Начать партию'}
      </button>

      <p className="text-ash text-[11px] leading-relaxed">
        Один за столом — тоже партия: остальные смогут подключиться позже по коду.
      </p>
    </section>
  )
}
