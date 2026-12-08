import { cn } from "@/lib/cn"

const tones = {
  health: "bg-health",
  energy: "bg-energy",
  ice: "bg-ice",
  copper: "bg-copper",
} as const

export function Meter({
  value,
  max,
  tone = "energy",
  label,
  showNumbers = true,
  className,
}: {
  value: number
  max: number
  tone?: keyof typeof tones
  label?: string
  showNumbers?: boolean
  className?: string
}) {
  const safeMax = Math.max(1, max)
  const filled = Math.max(0, Math.min(value, safeMax))

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      {label ? (
        <span className="label-caps w-5 shrink-0 text-[10px]">{label}</span>
      ) : null}

      <div className="flex flex-1 items-center gap-[3px]">
        {Array.from({ length: safeMax }).map((_, index) => (
          <span
            key={index}
            className={cn(
              "h-[5px] flex-1 rounded-[2px] transition-colors duration-200",
              index < filled ? tones[tone] : "bg-edge",
            )}
          />
        ))}
      </div>

      {showNumbers ? (
        <span className="shrink-0 text-[12px] tabular-nums text-smoke">
          {value}/{max}
        </span>
      ) : null}
    </div>
  )
}