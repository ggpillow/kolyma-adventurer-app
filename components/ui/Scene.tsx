export function Scene() {
  return (
    <div className="grain absolute inset-0" aria-hidden>
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 80% at 20% 10%, #1c2a33 0%, transparent 55%),' +
            'radial-gradient(100% 70% at 80% 0%, #22323a 0%, transparent 50%),' +
            'linear-gradient(180deg, #131c24 0%, #0e161d 45%, #080c11 100%)',
        }}
      />
      {/* Силуэт берега */}
      <svg
        className="absolute inset-x-0 bottom-0 h-[38%] w-full"
        viewBox="0 0 1200 400"
        preserveAspectRatio="none"
      >
        <path
          d="M0 400 L0 250 C120 210 220 260 320 230 C440 195 520 250 640 235 C760 220 860 265 980 240 C1080 220 1140 250 1200 235 L1200 400 Z"
          fill="#0a1116"
        />
        <path
          d="M0 400 L0 300 C140 275 260 305 380 285 C520 262 620 300 760 288 C900 276 1040 305 1200 285 L1200 400 Z"
          fill="#070b0f"
        />
      </svg>
      {/* Мягкий свет */}
      <div className="absolute inset-x-0 top-0 h-[45%] bg-[radial-gradient(60%_100%_at_50%_0%,rgba(183,209,205,0.10),transparent_70%)]" />
    </div>
  )
}
