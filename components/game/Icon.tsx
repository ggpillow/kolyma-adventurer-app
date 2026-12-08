import type { ReactNode } from "react"

export type IconName =
  | "paragraph"
  | "hero"
  | "craft"
  | "table"
  | "combat"
  | "token"
  | "campfire"
  | "legend"

const paths: Record<IconName, ReactNode> = {
  paragraph: (
    <>
      <path d="M4 5.5c2.6-1 5.2-.8 8 1 2.8-1.8 5.4-2 8-1V19c-2.6-1-5.2-.8-8 1-2.8-1.8-5.4-2-8-1Z" />
      <path d="M12 6.5V20" />
    </>
  ),
  hero: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c0-3.6 3.1-6.5 7-6.5s7 2.9 7 6.5" />
    </>
  ),
  craft: (
    <>
      <path d="M14.5 4.5 19.5 9.5" />
      <path d="M13 6l3-3 5 5-3 3Z" />
      <path d="M14.5 9.5 5 19l-1-1 9.5-9.5" />
      <path d="M4 7l3-3 2 2-3 3Z" />
      <path d="M8 8l8 8" />
    </>
  ),
  table: (
    <>
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="3.8" r="1.6" />
      <circle cx="20.2" cy="12" r="1.6" />
      <circle cx="12" cy="20.2" r="1.6" />
      <circle cx="3.8" cy="12" r="1.6" />
    </>
  ),
  combat: (
    <>
      <path d="M12 3.2 19 7v5.6c0 4-2.9 7.2-7 8.2-4.1-1-7-4.2-7-8.2V7l7-3.8Z" />
      <path d="M9 12h6" />
      <path d="M12 9v6" />
    </>
  ),
  token: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m12 7.6 1.3 2.8 3 .3-2.3 2 .7 3L12 14.2l-2.7 1.5.7-3-2.3-2 3-.3Z" />
    </>
  ),
  campfire: (
    <>
      <path d="M12 3.5c2.2 3 4 4.6 4 7.6a4 4 0 0 1-8 0c0-2 1.8-3.4 4-7.6Z" />
      <path d="M5 20.5 19 17" />
      <path d="M19 20.5 5 17" />
    </>
  ),
  legend: (
    <>
      <path d="M5 4.5h9a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3Z" />
      <path d="M17 7.5h2V20" />
      <path d="M8.5 9h5M8.5 12.5h5" />
    </>
  ),
}

export function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {paths[name]}
    </svg>
  )
}