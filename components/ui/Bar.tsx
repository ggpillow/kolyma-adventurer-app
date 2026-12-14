export function Bar({
  value,
  max,
  tone = 'copper',
}: {
  value: number
  max: number
  tone?: 'copper' | 'ice'
}) {
  const percent = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100))

  return (
    <div className="bg-edge h-1.5 w-full overflow-hidden rounded-full">
      <div
        className={tone === 'copper' ? 'bg-copper h-full' : 'bg-ice h-full'}
        style={{ width: `${percent}%` }}
        role="progressbar"
        aria-valuenow={value}
        aria-valuemax={max}
      />
    </div>
  )
}
