const PHASES = [
  { key: "ADVENTURE", label: "Приключения" },
  { key: "HEROES", label: "Герои" },
  { key: "PURSUERS", label: "Преследователи" },
] as const

export function PhaseSteps({ phase }: { phase: string }) {
  const current = PHASES.findIndex((item) => item.key === phase)

  return (
    <div className="flex items-center gap-1.5">
      {PHASES.map((item, index) => (
        <div key={item.key} className="flex items-center gap-1.5">
          <span
            className={[
              "h-[3px] w-7 rounded-full transition-colors",
              index <= current ? "bg-glow" : "bg-edge",
            ].join(" ")}
          />
          <span className="sr-only">{item.label}</span>
        </div>
      ))}
      <span className="ml-2 text-[12px] text-smoke">
        {PHASES[current]?.label ?? ""}
      </span>
    </div>
  )
}