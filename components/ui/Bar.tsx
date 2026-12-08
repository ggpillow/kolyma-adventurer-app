export function Bar({
  value,
  max,
  tone = "copper",
}: {
  value: number
  max: number
  tone?: "copper" | "ice"
}) {
  const percent = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100))

  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-edge">
      <div
        className={tone === "copper" ? "h-full bg-copper" : "h-full bg-ice"}
        style={{ width: `${percent}%` }}
        role="progressbar"
        aria-valuenow={value}
        aria-valuemax={max}
      />
    </div>
  )
}