'use client'

import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

interface QrState {
  src: string
  local: boolean
}

function isLocalHost(path: string): boolean {
  const url = new URL(path, window.location.origin)
  return url.hostname === 'localhost' || url.hostname === '127.0.0.1'
}

async function renderQr(path: string, size: number): Promise<{ src: string; local: boolean }> {
  const url = new URL(path, window.location.origin)
  const src = await QRCode.toDataURL(url.toString(), {
    margin: 1,
    width: size * 2,
    color: { dark: '#0b1016', light: '#ece7dd' },
  })
  return { src, local: isLocalHost(path) }
}

export function QrCode({ path, size = 176 }: { path: string; size?: number }) {
  const [state, setState] = useState<QrState | null>(null)

  useEffect(() => {
    let alive = true
    renderQr(path, size)
      .then((next) => {
        if (alive) setState(next)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [path, size])

  return (
    <div className="flex flex-col items-center">
      <div
        className="rounded-[10px] bg-[#ece7dd] p-2"
        style={{ width: size + 16, height: size + 16 }}
      >
        {state ? (
          /* eslint-disable-next-line @next/next/no-img-element -- QR генерируется на клиенте как data-URL, next/image не оптимизирует */
          <img src={state.src} alt="QR-код для входа в партию" width={size} height={size} />
        ) : (
          <div className="h-full w-full animate-pulse rounded bg-[#d8d2c6]" />
        )}
      </div>

      {state && state.local ? <LocalWarning /> : null}
    </div>
  )
}

function LocalWarning() {
  return (
    <p className="text-copper mt-3 max-w-[240px] text-center text-[11px] leading-relaxed">
      QR ведёт на localhost — с телефона не откроется. Откройте игру на компьютере по адресу «С
      телефона» из терминала.
    </p>
  )
}
