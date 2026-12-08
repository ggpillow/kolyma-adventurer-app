import { cn } from "@/lib/cn"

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
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full",
        "bg-raised text-[11px] font-medium text-smoke",
        leader ? "ring-[1.5px] ring-copper ring-offset-2 ring-offset-deep" : "ring-1 ring-edge",
      )}
      style={{ width: size, height: size }}
    >
      {initials}
    </span>
  )
}