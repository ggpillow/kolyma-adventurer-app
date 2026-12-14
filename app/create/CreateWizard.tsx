'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { addSeat, saveSeat } from '@/lib/client/storage'
import {
  MAX_SEATS,
  buildPlayersPayload,
  emptyHeroMessage,
  findFirstEmptyIndex,
  type Slot,
} from './steps/wizardRules'
import { takenHeroes } from './steps/takenHelpers'
import { NameStep } from './steps/NameStep'
import { HeroStep } from './steps/HeroStep'

type StoredSeat = { token: string; participantId: string; name: string; seat?: number }
type CreateResponse = { code?: string; message?: string; participants?: StoredSeat[] } | null

async function submitSession(
  payload: ReturnType<typeof buildPlayersPayload>,
): Promise<{ ok: true; data: CreateResponse } | { ok: false; message: string }> {
  try {
    const response = await fetch('/api/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    const data = (await response.json().catch(() => null)) as CreateResponse

    if (!response.ok || !data?.code) {
      return { ok: false, message: data?.message ?? `Сервер вернул ${response.status}` }
    }

    return { ok: true, data }
  } catch {
    return { ok: false, message: 'Сервер не ответил' }
  }
}

export function CreateWizard() {
  const router = useRouter()

  const [step, setStep] = useState<'name' | 'heroes'>('name')
  const [myName, setMyName] = useState('')
  const [slots, setSlots] = useState<Slot[]>([{ id: 1, name: '', heroId: null }])
  const [nextId, setNextId] = useState(2)
  const [activeId, setActiveId] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const active = slots.find((slot) => slot.id === activeId) ?? slots[0]
  const { ids: takenIds, by: takenBy } = takenHeroes(slots, active.id, myName)

  function patchSlot(id: number, patch: Partial<Slot>) {
    setSlots((current) => current.map((slot) => (slot.id === id ? { ...slot, ...patch } : slot)))
  }

  function addSlot() {
    if (slots.length >= MAX_SEATS) return
    setSlots((current) => [...current, { id: nextId, name: '', heroId: null }])
    setActiveId(nextId)
    setNextId((value) => value + 1)
  }

  function removeSlot(id: number) {
    if (slots.length <= 1) return
    setSlots((current) => current.filter((slot) => slot.id !== id))
    if (activeId === id) setActiveId(slots[0].id)
  }

  function changeName(id: number, index: number, value: string) {
    if (index === 0) {
      setMyName(value)
      return
    }
    patchSlot(id, { name: value })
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
      const code = result.data?.code

      if (seats.length === 0 || !seats[0]?.token || !code) {
        setError('Сервер не вернул места игроков')
        return
      }

      seats.forEach((item, index) => {
        const stored = { token: item.token, participantId: item.participantId, name: item.name }
        if (index === 0) saveSeat(code, stored)
        else addSeat(code, stored)
      })

      router.push(`/table/${code}`)
    } finally {
      setBusy(false)
    }
  }

  if (step === 'name') {
    return <NameStep name={myName} onChange={setMyName} onNext={() => setStep('heroes')} />
  }

  return (
    <HeroStep
      slots={slots}
      active={active}
      myName={myName}
      canAdd={slots.length < MAX_SEATS}
      busy={busy}
      error={error}
      takenIds={takenIds}
      takenBy={takenBy}
      onFocusSlot={setActiveId}
      onChangeName={changeName}
      onAddSlot={addSlot}
      onRemoveSlot={removeSlot}
      onSelectHero={(heroId) => patchSlot(active.id, { heroId })}
      onCreate={create}
    />
  )
}
