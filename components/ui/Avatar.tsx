import { cn } from '@/lib/cn'

export function Avatar({
  name,
  leader,
  size = 32,
}: {
  name: string
  leader?: boolean
  size?: number
}) {
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full',
        'bg-raised text-smoke text-[11px] font-medium',
        leader ? 'ring-copper ring-offset-deep ring-[1.5px] ring-offset-2' : 'ring-edge ring-1',
      )}
      style={{ width: size, height: size }}
    >
      {initials}
    </span>
  )
}
