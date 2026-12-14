import { cn } from '@/lib/cn'
import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'quiet'
type Size = 'sm' | 'md' | 'lg'

const variants: Record<Variant, string> = {
  primary:
    'bg-ice text-deep font-medium hover:brightness-105 active:brightness-95 disabled:bg-edge disabled:text-ash',
  secondary:
    'border border-edge text-bone hover:bg-raised active:bg-surface disabled:text-ash disabled:border-edge/60',
  quiet: 'text-smoke hover:text-bone disabled:text-ash/50',
}

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3 text-[13px] rounded-[10px]',
  md: 'h-11 px-4 text-[14px]',
  lg: 'h-12 px-6 text-[15px]',
}

export function Button({
  variant = 'primary',
  size = 'md',
  full,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: Size
  full?: boolean
}) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-[var(--radius-btn)]',
        'transition-[filter,background-color,border-color,color] duration-150',
        'select-none disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        full && 'w-full',
        className,
      )}
      {...props}
    />
  )
}
