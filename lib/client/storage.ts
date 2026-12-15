export type StoredSeat = {
  token: string
  participantId: string
  name?: string
}

type Store = { active: string | null; seats: StoredSeat[] }

const EMPTY: Store = { active: null, seats: [] }

const normalize = (code: string) => code.trim().toUpperCase()
const keyOf = (code: string) => `kolyma:seats:${normalize(code)}`
const legacyKeyOf = (code: string) => `kolyma:seat:${normalize(code)}`

function isBrowser(): boolean {
  return typeof window !== 'undefined'
}

/** Оставляет только записи с непустыми token и participantId. */
function sanitizeSeats(value: unknown): StoredSeat[] {
  if (!Array.isArray(value)) return []

  return value.filter(
    (seat): seat is StoredSeat =>
      typeof seat === 'object' &&
      seat !== null &&
      typeof (seat as StoredSeat).token === 'string' &&
      (seat as StoredSeat).token.length > 0 &&
      typeof (seat as StoredSeat).participantId === 'string' &&
      (seat as StoredSeat).participantId.length > 0,
  )
}

function read(code: string): Store {
  if (!isBrowser()) return EMPTY

  try {
    const raw = window.localStorage.getItem(keyOf(code))
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && 'seats' in parsed) {
        return {
          active: typeof (parsed as Store).active === 'string' ? (parsed as Store).active : null,
          seats: sanitizeSeats((parsed as Store).seats),
        }
      }
    }

    const legacy = window.localStorage.getItem(legacyKeyOf(code))
    if (legacy) {
      const seat: unknown = JSON.parse(legacy)
      const [first] = sanitizeSeats([seat])
      if (first) return { active: first.participantId, seats: [first] }
    }
  } catch {
    // повреждённая запись — считаем, что мест нет
  }

  return EMPTY
}

function write(code: string, store: Store): void {
  if (!isBrowser()) return
  window.localStorage.setItem(keyOf(code), JSON.stringify(store))
}

/** Сохраняет место, заменяя прежнее с тем же participantId. */
function upsertSeat(code: string, seat: StoredSeat, makeActive: boolean): void {
  const store = read(code)
  write(code, {
    active: makeActive ? seat.participantId : (store.active ?? seat.participantId),
    seats: [...store.seats.filter((item) => item.participantId !== seat.participantId), seat],
  })
}

export function getSeats(code: string): StoredSeat[] {
  return read(code).seats
}

export function getSeat(code: string): StoredSeat | null {
  const store = read(code)
  return store.seats.find((seat) => seat.participantId === store.active) ?? store.seats[0] ?? null
}

/** Новое место становится активным: после создания или входа по коду. */
export function saveSeat(code: string, seat: StoredSeat): void {
  upsertSeat(code, seat, true)
}

/** Ещё один игрок на этом устройстве, активный не меняется. */
export function addSeat(code: string, seat: StoredSeat): void {
  upsertSeat(code, seat, false)
}

export function setActiveSeat(code: string, participantId: string): StoredSeat | null {
  if (!isBrowser()) return null
  const store = read(code)
  const seat = store.seats.find((item) => item.participantId === participantId)
  if (!seat) return null
  write(code, { ...store, active: participantId })
  return seat
}

export function clearSeat(code: string): void {
  if (!isBrowser()) return
  window.localStorage.removeItem(keyOf(code))
  window.localStorage.removeItem(legacyKeyOf(code))
}
