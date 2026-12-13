"use client"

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
          <span className="rounded-full border border-copper/40 bg-copper/10 px-2 py-0.5 text-[11px] text-copper">
            концовка
          </span>
        ) : null}
        {storySymbol ? (
          <span className="rounded-full border border-edge bg-raised px-2 py-0.5 text-[11px] text-smoke">
            {storySymbol}
          </span>
        ) : null}
      </div>
      {title ? (
        <h2 className="mt-2 font-[family-name:var(--font-heading)] text-[22px] tracking-[-0.02em] text-bone">
          {title}
        </h2>
      ) : null}
      <div className="mt-3 max-w-[68ch] space-y-3">
        {lines.map((line, i) => (
          <p
            key={i}
            className="indent-6 font-[family-name:var(--font-story)] text-[17px] leading-[1.72] text-bone lg:text-[19px]"
          >
            {line}
          </p>
        ))}
      </div>
    </>
  )
}