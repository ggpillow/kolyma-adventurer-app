'use client'

import { useEffect, useState } from 'react'
import { Sheet } from '@/components/ui/Sheet'
import { CharacterPicker, PickFromTableNote, type CharacterOption } from './CharacterPicker'
import type { StoredSeat } from '@/lib/client/storage'

export function AddLocalPlayerSheet({
  code,
  onClose,
  onAdded,
}: {
  code: string
  onClose: () => void
  onAdded: (seat: StoredSeat) => void
}) {
  const [name, setName] = useState('')
  const [characterId, setCharacterId] = useState('')
  const [characters, setCharacters] = useState<CharacterOption[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true

    fetch(`/api/characters?code=${code}`, { cache: 'no-store' })
      .then((response) => response.json())
      .then((data) => {
        if (alive) setCharacters(data.characters ?? [])
      })
      .catch(() => {
        if (!alive) return
        setCharacters([])
        setError('Не удалось загрузить героев')
      })

    return () => {
      alive = false
    }
  }, [code])

  async function submit() {
    if (!name.trim()) {
      setError('Введите имя игрока')
      return
    }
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
        setError(data?.message ?? 'Не удалось добавить игрока')
        setBusy(false)
        return
      }

      onAdded({ token: data.token, participantId: data.participantId, name: name.trim() })
      onClose()
    } catch {
      setError('Сервер не отвечает')
      setBusy(false)
    }
  }

  return (
    <Sheet
      title="Игрок на этом устройстве"
      description="Для тех, кто играет без телефона: устройство передают по кругу"
      onClose={onClose}
    >
      <div className="-mx-1 max-h-[58dvh] space-y-4 overflow-y-auto px-1 pb-1">
        <div>
          <label htmlFor="local-name" className="label-caps">
            Имя игрока
          </label>
          <input
            id="local-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={24}
            autoComplete="off"
            placeholder="Как его зовут за столом"
            className="border-edge bg-raised text-bone placeholder:text-ash/70 focus:border-ice mt-2 h-12 w-full rounded-[12px] border px-4 text-[15px] transition outline-none"
          />
        </div>

        <PickFromTableNote />

        {characters === null ? (
          <p className="label-caps animate-pulse">Загружаем героев</p>
        ) : (
          <CharacterPicker characters={characters} value={characterId} onChange={setCharacterId} />
        )}
      </div>

      {error ? <p className="text-copper mt-3 text-[13px]">{error}</p> : null}

      <button
        type="button"
        onClick={() => void submit()}
        disabled={busy || !characterId || !name.trim()}
        className="bg-ice text-deep mt-4 flex h-12 w-full items-center justify-center rounded-[var(--radius-btn)] text-[15px] font-medium transition hover:brightness-105 disabled:opacity-40"
      >
        {busy ? 'Добавляем…' : 'Добавить за стол'}
      </button>
    </Sheet>
  )
}
