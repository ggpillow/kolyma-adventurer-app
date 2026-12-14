export function Field({
  label,
  value,
  onChange,
  placeholder,
  maxLength,
  inputMode,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  maxLength?: number
  inputMode?: 'text' | 'numeric'
}) {
  return (
    <label className="block">
      <span className="label-caps mb-2.5 block">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        inputMode={inputMode}
        className={[
          'border-edge bg-raised h-12 w-full rounded-[var(--radius-btn)] border px-4',
          'text-bone placeholder:text-ash text-[15px]',
          'focus:border-ice transition outline-none',
        ].join(' ')}
      />
    </label>
  )
}
