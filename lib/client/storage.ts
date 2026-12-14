export type StoredSeat = {
  token: string
  participantId: string
  name?: string
}

type Store = { active: string | null; seats: StoredSeat[] }

const normalize = (code: string) => code.trim().toUpperCase()
const keyOf = (code: string) => `kolyma:seats:${normalize(code)}`
const legacyKeyOf = (code: string) => `kolyma:seat:${normalize(code)}`

function read(code: string): Store {
  if (typeof window === 'undefined') return { active: null, seats: [] }

  try {
    const raw = window.localStorage.getItem(keyOf(code))
    if (raw) {
      const parsed = JSON.parse(raw) as Store
      if (Array.isArray(parsed?.seats)) return parsed
    }

    const legacy = window.localStorage.getItem(legacyKeyOf(code))
    if (legacy) {
      const seat = JSON.parse(legacy) as StoredSeat
      if (seat?.token) return { active: seat.participantId, seats: [seat] }
    }
  } catch {
    // повреждённая запись — считаем, что мест нет
  }

  return { active: null, seats: [] }
}

function write(code: string, store: Store) {
  window.localStorage.setItem(keyOf(code), JSON.stringify(store))
}

export function getSeats(code: string): StoredSeat[] {
  return read(code).seats
}

export function getSeat(code: string): StoredSeat | null {
  const store = read(code)
  return store.seats.find((seat) => seat.participantId === store.active) ?? store.seats[0] ?? null
}

/** Новое место становится активным: после создания или входа по коду */
export function saveSeat(code: string, seat: StoredSeat) {
  if (typeof window === 'undefined') return
  const store = read(code)
  write(code, {
    active: seat.participantId,
    seats: [...store.seats.filter((item) => item.participantId !== seat.participantId), seat],
  })
}

export const setSeat = saveSeat

/** Ещё один игрок на этом устройстве, активный не меняется */
export function addSeat(code: string, seat: StoredSeat) {
  if (typeof window === 'undefined') return
  const store = read(code)
  write(code, {
    active: store.active ?? seat.participantId,
    seats: [...store.seats.filter((item) => item.participantId !== seat.participantId), seat],
  })
}

export function setActiveSeat(code: string, participantId: string): StoredSeat | null {
  if (typeof window === 'undefined') return null
  const store = read(code)
  const seat = store.seats.find((item) => item.participantId === participantId)
  if (!seat) return null
  write(code, { ...store, active: participantId })
  return seat
}

export function clearSeat(code: string) {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(keyOf(code))
  window.localStorage.removeItem(legacyKeyOf(code))
}
