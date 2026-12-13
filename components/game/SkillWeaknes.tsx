export function SkillWeakness({
  skillName,
  skillText,
  weaknessName,
  weaknessText,
}: {
  skillName: string
  skillText: string
  weaknessName: string
  weaknessText: string
}) {
  return (
    <section className="grid gap-2 sm:grid-cols-2">
      <div className="rounded-[12px] border border-ice/25 bg-ice/5 px-4 py-3">
        <p className="label-caps text-glow">Умение · {skillName}</p>
        <p className="mt-1 text-[13px] leading-relaxed text-smoke">{skillText}</p>
      </div>
      <div className="rounded-[12px] border border-copper/30 bg-copper/5 px-4 py-3">
        <p className="label-caps text-copper">Слабость · {weaknessName}</p>
        <p className="mt-1 text-[13px] leading-relaxed text-smoke">{weaknessText}</p>
      </div>
    </section>
  )
}