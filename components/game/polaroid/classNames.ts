export function figureClass(params: {
  compact: boolean
  selected: boolean
  muted: boolean
}): string {
  const parts = [
    'relative bg-[#ece7dd] shadow-[0_14px_28px_-14px_rgba(0,0,0,0.9)] transition duration-200',
  ]
  if (params.compact) parts.push('p-1.5 pb-0')
  else parts.push('p-2 pb-0 sm:p-2.5 sm:pb-0')
  if (params.selected) parts.push('-translate-y-1 ring-2 ring-ice ring-offset-4 ring-offset-deep')
  if (params.muted) parts.push('opacity-50 grayscale')
  return parts.join(' ')
}

export function captionClass(compact: boolean): string {
  if (compact) return 'px-0.5 pb-2 pt-1.5'
  return 'px-1 pb-3 pt-2'
}

export function nameClass(compact: boolean): string {
  const base = 'truncate font-[family-name:var(--font-story)] italic leading-tight text-[#1d2228]'
  if (compact) return `${base} text-[14px]`
  return `${base} text-[16px]`
}

export function roleLabel(role: string | null): string {
  if (role) return role
  return 'выживший'
}
