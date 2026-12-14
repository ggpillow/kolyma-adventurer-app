'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { io, type Socket } from 'socket.io-client'
import { addSeat, getSeat, getSeats, setActiveSeat, type StoredSeat } from './storage'
import type { CraftResult } from '@/shared/events'

export type Snapshot = {
  session: {
    id: string
    code: string
    status: 'LOBBY' | 'PLAYING' | 'FINISHED' | 'ABANDONED'
    round: number
    phase: 'ADVENTURE' | 'HEROES' | 'PURSUERS'
    leaderSeat: number
    campsitesCollected: number
    campsitesTotal: number
    currentParagraphNo: number | null
  }
  adventure: {
    slug: string
    title: string
    description: string | null
    minPlayers: number
    maxPlayers: number
  }
  hints: { tileColor: string; enemyDeck: string; campsitesLeft: number }
  participants: {
    id: string
    name: string
    seat: number
    role: string
    connected: boolean
    isLeader: boolean
    characters: {
      id: string
      characterId: string
      name: string
      role: string | null
      health: number
      maxHealth: number
      energy: number
      maxEnergy: number
      traumas: number
      eliminated: boolean
      exhausted: boolean
      hasBackpack: boolean
      actionsLeft: number
      exchangeUsed: boolean
      carryingCapacity: number
      handSize: number
    }[]
    cards: {
      id: string
      kind: 'RESOURCE' | 'WATER' | 'ITEM' | 'TREASURE'
      name: string
      description: string | null
      durabilityLeft: number | null
      durabilityMax: number | null
      isBackpack: boolean
    }[]
  }[]
  paragraph: {
    number: number
    storySymbol: string | null
    title: string | null
    text: string
    choices: {
      id: string
      label: string
      nextNumber: number | null
      votes: number
      voters: string[]
    }[]
  } | null
  lastDecision?: {
    round: number
    paragraphNo: number
    choiceId: string
    decidedById: string
  } | null
  encounter: { id: string; kind: string; name: string; healthRemaining: number } | null
  pursuers: { id: string; label: string | null; locationNote: string | null }[]

  // Пока сервер их не отдаёт, экраны подготовки и завязки показывают запасной текст
  schemeNotes?: string | null
  preparations?: { id: string; title: string; body: string }[]
  epigraph?: { text: string; author: string | null } | null
  epigraphAudioUrl?: string | null
}

export type ConnectionStatus = 'idle' | 'no-seat' | 'connecting' | 'live' | 'polling' | 'offline'

type Notice = { tone: 'error' | 'ok'; text: string }

type Boot = { seats: StoredSeat[]; seat: StoredSeat | null; status: ConnectionStatus }

const FALLBACK_AFTER_MS = 4000
const POLL_EVERY_MS = 3000

export function useTable(code: string) {
  const [boot, setBoot] = useState<Boot>({ seats: [], seat: null, status: 'idle' })
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [craftResult, setCraftResult] = useState<CraftResult | null>(null)
  const [craftVersion, setCraftVersion] = useState(0)
  const socketRef = useRef<Socket | null>(null)

  const { seats, seat, status } = boot

  const patchStatus = useCallback((next: ConnectionStatus) => {
    setBoot((current) => (current.status === next ? current : { ...current, status: next }))
  }, [])

  // localStorage существует только после монтирования, поэтому читаем в эффекте
  useEffect(() => {
    const active = getSeat(code)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBoot({ seats: getSeats(code), seat: active, status: active ? 'connecting' : 'no-seat' })
  }, [code])

  const switchSeat = useCallback(
    (participantId: string) => {
      const next = setActiveSeat(code, participantId)
      if (!next) return
      setBoot((current) => ({ ...current, seat: next, status: 'connecting' }))
    },
    [code],
  )

  const addLocalSeat = useCallback(
    (newSeat: StoredSeat) => {
      addSeat(code, newSeat)
      setBoot((current) => ({ ...current, seats: getSeats(code) }))
      socketRef.current?.emit('session:sync')
    },
    [code],
  )

  const pull = useCallback(async () => {
    try {
      const response = await fetch(`/api/session/${code}`, { cache: 'no-store' })
      const data = await response.json()

      if (!response.ok) {
        setNotice({ tone: 'error', text: data?.message ?? 'Партия не найдена' })
        patchStatus('offline')
        return
      }

      setSnapshot(data as Snapshot)
    } catch {
      patchStatus('offline')
      setNotice({ tone: 'error', text: 'Сервер не отвечает' })
    }
  }, [code, patchStatus])

  useEffect(() => {
    if (!seat) return

    let pollTimer: ReturnType<typeof setInterval> | null = null

    const startPolling = () => {
      if (pollTimer) return
      patchStatus('polling')
      void pull()
      pollTimer = setInterval(() => void pull(), POLL_EVERY_MS)
    }

    const stopPolling = () => {
      if (!pollTimer) return
      clearInterval(pollTimer)
      pollTimer = null
    }

    const socket = io({ path: '/socket.io', reconnectionDelayMax: 5000, timeout: 5000 })
    socketRef.current = socket

    const fallbackTimer = setTimeout(() => {
      if (!socket.connected) startPolling()
    }, FALLBACK_AFTER_MS)

    socket.on('connect', () => {
      socket.emit('session:join', { token: seat.token })
    })

    socket.on('connect_error', (error) => {
      setNotice({ tone: 'error', text: `Нет связи с сокетом: ${error.message}` })
      startPolling()
    })

    socket.on('disconnect', () => {
      startPolling()
    })

    socket.on('state', (data: unknown) => {
      stopPolling()
      setSnapshot(data as Snapshot)
      patchStatus('live')
    })

    socket.on('game:error', (payload: { message: string }) => {
      setNotice({ tone: 'error', text: payload.message })
    })

    socket.on('notice', (payload: { message: string }) => {
      setNotice({ tone: 'ok', text: payload.message })
    })

    socket.on('craft:result', (payload: CraftResult) => {
      setCraftResult(payload)
    })

    socket.on('craft:discovered', (payload: { name: string; byId: string; byName: string }) => {
      setCraftVersion((current) => current + 1)
      if (payload.byId !== seat.participantId) {
        setNotice({ tone: 'ok', text: `${payload.byName} открыл рецепт: ${payload.name}` })
      }
    })

    return () => {
      clearTimeout(fallbackTimer)
      stopPolling()
      socket.emit('session:leave')
      socket.disconnect()
      socketRef.current = null
    }
  }, [seat, pull, patchStatus])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 4000)
    return () => clearTimeout(timer)
  }, [notice])

  const emit = useCallback((event: string, payload?: unknown) => {
    const socket = socketRef.current
    if (!socket?.connected) {
      setNotice({ tone: 'error', text: 'Нет связи с сервером партии, действие не отправлено' })
      return
    }
    socket.emit(event, payload)
  }, [])

  const clearCraftResult = useCallback(() => setCraftResult(null), [])

  return {
    seat,
    seats,
    status,
    snapshot,
    notice,
    emit,
    switchSeat,
    addLocalSeat,
    craftResult,
    clearCraftResult,
    craftVersion,
    connected: status === 'live',
    refresh: pull,
  }
}
