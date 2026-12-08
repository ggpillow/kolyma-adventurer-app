"use client"

import { useEffect, useState } from "react"
import QRCode from "qrcode"

export function QrCode({ path, size = 176 }: { path: string; size?: number }) {
  const [state, setState] = useState<{ src: string; local: boolean } | null>(null)

  useEffect(() => {
    let alive = true
    const url = new URL(path, window.location.origin)
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1"

    QRCode.toDataURL(url.toString(), {
      margin: 1,
      width: size * 2,
      color: { dark: "#0b1016", light: "#ece7dd" },
    })
      .then((src) => {
        if (alive) setState({ src, local })
      })
      .catch(() => {})

    return () => {
      alive = false
    }
  }, [path, size])

  return (
    <div className="flex flex-col items-center">
      <div className="rounded-[10px] bg-[#ece7dd] p-2" style={{ width: size + 16, height: size + 16 }}>
        {state ? (
          <img src={state.src} alt="QR-код для входа в партию" width={size} height={size} />
        ) : (
          <div className="h-full w-full animate-pulse rounded bg-[#d8d2c6]" />
        )}
      </div>

      {state?.local ? (
        <p className="mt-3 max-w-[240px] text-center text-[11px] leading-relaxed text-copper">
          QR ведёт на localhost — с телефона не откроется. Откройте игру на компьютере по адресу
          «С телефона» из терминала.
        </p>
      ) : null}
    </div>
  )
}