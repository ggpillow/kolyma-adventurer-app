'use client'

export function ParagraphText({
  number,
  ending,
  storySymbol,
  title,
  lines,
}: {
  number: number
  ending: boolean
  storySymbol: string | null
  title: string | null
  lines: string[]
}) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span className="label-caps">Абзац {number}</span>
        {ending ? (
          <span className="border-copper/40 bg-copper/10 text-copper rounded-full border px-2 py-0.5 text-[11px]">
            концовка
          </span>
        ) : null}
        {storySymbol ? (
          <span className="border-edge bg-raised text-smoke rounded-full border px-2 py-0.5 text-[11px]">
            {storySymbol}
          </span>
        ) : null}
      </div>
      {title ? (
        <h2 className="text-bone mt-2 font-[family-name:var(--font-heading)] text-[22px] tracking-[-0.02em]">
          {title}
        </h2>
      ) : null}
      <div className="mt-3 max-w-[68ch] space-y-3">
        {lines.map((line, i) => (
          <p
            key={i}
            className="text-bone indent-6 font-[family-name:var(--font-story)] text-[17px] leading-[1.72] lg:text-[19px]"
          >
            {line}
          </p>
        ))}
      </div>
    </>
  )
}
