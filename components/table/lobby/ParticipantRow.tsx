import { PolaroidThumb } from '@/components/game/polaroid'

export function ParticipantRow({
  name,
  heroName,
  heroRole,
  connected,
  isCreator,
  local,
}: {
  name: string
  heroName: string | null
  heroRole: string | null
  connected: boolean
  isCreator: boolean
  local: boolean
}) {
  const heroLine = heroName ? `${heroName} · ${heroRole ?? 'выживший'}` : 'герой не выбран'

  return (
    <div className="border-edge flex items-center gap-3 border-b px-4 py-3 last:border-b-0">
      <PolaroidThumb name={heroName ?? name} size={40} />
      <div className="min-w-0 flex-1">
        <p className="text-bone flex items-center gap-2 truncate text-[14px]">
          {name}
          {isCreator ? (
            <span className="bg-copper/15 text-copper rounded-full px-1.5 py-0.5 text-[9px] font-semibold tracking-[0.08em] uppercase">
              лидер
            </span>
          ) : null}
        </p>
        <p className="text-ash truncate text-[12px]">{heroLine}</p>
      </div>
      {local ? (
        <span className="text-glow shrink-0 text-[11px]">это устройство</span>
      ) : (
        <span
          className={['h-1.5 w-1.5 shrink-0 rounded-full', connected ? 'bg-glow' : 'bg-edge'].join(
            ' ',
          )}
          title={connected ? 'в сети' : 'не в сети'}
        />
      )}
    </div>
  )
}
