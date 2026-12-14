'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useTable } from '@/lib/client/useTable'
import { isLeader as checkLeader } from '@/lib/client/leader'
import { AppShell, type Tab } from '@/components/game/AppShell'
import { PartyAside } from '@/components/game/PartyAside'
import { SeatSwitcher } from '@/components/game/SeatSwitcher'
import { LobbyView } from './lobby/LobbyView'
import { PlayScreen } from '@/components/game/screens/play'
import { CharacterScreen } from '@/components/game/screens/CharacterScreen'
import { CraftScreen } from '@/components/game/screens/CraftScreen'
import { PartyScreen } from '@/components/game/screens/PartyScreen'
import { LegendsScreen } from '@/components/game/screens/LegendsScreen'
import { CombatScreen } from '@/components/game/screens/CombatScreen'
import { PrepScreen } from '@/components/game/screens/PrepScreen'
import { MapScreen } from '@/components/game/screens/MapScreen'
import { EpigraphScreen } from '@/components/game/screens/EpigraphScreen'

// ─── Типы, выведенные из useTable (без дублирования и без any) ──────

type TableState = ReturnType<typeof useTable>
type TableWithSeat = TableState & {
  seat: NonNullable<TableState['seat']>
  snapshot: NonNullable<TableState['snapshot']>
}
type SnapshotType = NonNullable<TableState['snapshot']>
type StatusType = TableState['status']

type Screen = 'play' | 'craft' | 'character' | 'party' | 'legends' | 'combat'
type Intro = 'prep' | 'map' | 'epigraph' | 'done'

// ─── Чистые хелперы (вынесены из компонента) ────────────────────────

const phaseLabels: Record<string, string> = {
  ADVENTURE: 'Приключения',
  HEROES: 'Герои',
  PURSUERS: 'Преследователи',
}

/** Соответствие key таба → screen. */
const screenByTab: Record<string, Screen> = {
  play: 'play',
  hero: 'character',
  craft: 'craft',
  table: 'party',
  legends: 'legends',
  combat: 'combat',
}

/** Ключи таб → screen, обратный поиск по screen. */
function tabKeyForScreen(screen: Screen): string {
  const found = Object.entries(screenByTab).find(([, value]) => value === screen)
  if (!found) return 'play'
  return found[0]
}

/** Человекочитаемое сообщение для статуса соединения. */
function statusMessage(status: StatusType): string {
  if (status === 'offline') return 'Сервер не отвечает'
  if (status === 'polling') return 'Обновляем напрямую'
  return 'Подключаемся'
}

/** Список табов зависит от наличия активной встречи. */
function buildTabs(hasEncounter: boolean): Tab[] {
  const base: Tab[] = [
    { key: 'play', label: 'Абзац', icon: 'paragraph' },
    { key: 'hero', label: 'Герой', icon: 'hero' },
    { key: 'craft', label: 'Крафт', icon: 'craft' },
    { key: 'table', label: 'Стол', icon: 'table' },
    { key: 'legends', label: 'Сказания', icon: 'legend' },
  ]
  if (!hasEncounter) return base
  return [...base, { key: 'combat', label: 'Бой', icon: 'combat', alert: true }]
}

/** Заголовок и метаданные для AppShell. */
function buildHeader(code: string, status: StatusType, snapshot: SnapshotType) {
  return {
    code,
    status,
    phaseLabel: phaseLabels[snapshot.session.phase] ?? '',
    meta: `круг ${snapshot.session.round} · привал ${snapshot.session.campsitesCollected}/${snapshot.session.campsitesTotal}`,
  }
}

/** Показывать ли онбординг (prep → map → epigraph). */
function shouldShowOnboarding(params: {
  lobby: boolean
  currentParagraphNo: number | null
  intro: Intro
}): boolean {
  if (params.lobby) return false
  if (params.currentParagraphNo !== null) return false
  return params.intro !== 'done'
}

// ─── Подкомпоненты для возвратов ────────────────────────────────────

function NoSeatView({ code }: { code: string }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
      <p className="label-caps">Партия {code}</p>
      <h1 className="mt-3 font-[family-name:var(--font-heading)] text-[28px] tracking-[-0.03em]">
        Место не найдено
      </h1>
      <p className="text-smoke mt-3 text-[14px]">
        Этот браузер не входил в партию. Войдите по коду заново.
      </p>
      <Link
        href={`/join?code=${code}`}
        className="bg-ice text-deep mt-7 flex h-12 w-full items-center justify-center rounded-[var(--radius-btn)] text-[15px] font-medium"
      >
        Войти
      </Link>
    </main>
  )
}

function ConnectingView({
  code,
  status,
  notice,
  onRefresh,
}: {
  code: string
  status: StatusType
  notice: TableState['notice']
  onRefresh: () => void
}) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center px-6 text-center">
      <p className="label-caps animate-pulse">Партия {code}</p>
      <p className="text-smoke mt-4 text-[15px]">{statusMessage(status)}</p>
      {notice ? (
        <p className="border-copper/40 bg-copper/10 text-copper mt-4 rounded-[10px] border px-3 py-2 text-[13px]">
          {notice.text}
        </p>
      ) : null}
      <button
        type="button"
        onClick={onRefresh}
        className="border-edge text-bone hover:bg-raised mt-7 h-11 rounded-[var(--radius-btn)] border px-5 text-[14px] transition"
      >
        Переподключиться
      </button>
    </main>
  )
}

function Toast({ notice }: { notice: TableState['notice'] }) {
  if (!notice) return null
  const isError = notice.tone === 'error'
  const className = isError
    ? 'border-copper/45 bg-copper/10 text-copper'
    : 'border-ice/35 bg-ice/10 text-glow'
  return (
    <div className="fixed inset-x-4 bottom-24 z-30 mx-auto max-w-sm lg:bottom-6">
      <div className={`rounded-[var(--radius-card)] border px-4 py-3 text-[13px] ${className}`}>
        {notice.text}
      </div>
    </div>
  )
}

function IntroScreen({
  intro,
  snapshot,
  setIntro,
}: {
  intro: Intro
  snapshot: SnapshotType
  setIntro: (next: Intro) => void
}) {
  if (intro === 'prep') {
    return (
      <PrepScreen
        snapshot={snapshot}
        onNext={() => setIntro('map')}
        onSkip={() => setIntro('done')}
      />
    )
  }
  if (intro === 'map') {
    return (
      <MapScreen
        snapshot={snapshot}
        onNext={() => setIntro('epigraph')}
        onBack={() => setIntro('prep')}
      />
    )
  }
  if (intro === 'epigraph') {
    return (
      <EpigraphScreen
        snapshot={snapshot}
        onStart={() => setIntro('done')}
        onBack={() => setIntro('map')}
      />
    )
  }
  return null
}

function ActiveScreen({
  screen,
  code,
  snapshot,
  meId,
  leader,
  emit,
  craftResult,
  clearCraftResult,
  craftVersion,
}: {
  screen: Screen
  code: string
  snapshot: SnapshotType
  meId: string
  leader: boolean
  emit: TableState['emit']
  craftResult: TableState['craftResult']
  clearCraftResult: TableState['clearCraftResult']
  craftVersion: number
}) {
  if (screen === 'play') {
    return <PlayScreen key={meId} snapshot={snapshot} meId={meId} emit={emit} />
  }
  if (screen === 'character') {
    return <CharacterScreen snapshot={snapshot} meId={meId} code={code} />
  }
  if (screen === 'craft') {
    return (
      <CraftScreen
        code={code}
        emit={emit}
        result={craftResult}
        onResultClose={clearCraftResult}
        version={craftVersion}
      />
    )
  }
  if (screen === 'party') {
    return <PartyScreen snapshot={snapshot} meId={meId} emit={emit} />
  }
  if (screen === 'legends') {
    return <LegendsScreen snapshot={snapshot} />
  }
  return <CombatScreen snapshot={snapshot} meId={meId} isLeader={leader} emit={emit} />
}

// ─── Основной компонент-диспетчер ───────────────────────────────────

export function TableScreen({ code }: { code: string }) {
  const table = useTable(code)
  const [screen, setScreen] = useState<Screen>('play')
  const [intro, setIntro] = useState<Intro>('prep')

  if (table.status === 'no-seat') {
    return <NoSeatView code={code} />
  }

  if (!table.seat || !table.snapshot) {
    return (
      <ConnectingView
        code={code}
        status={table.status}
        notice={table.notice}
        onRefresh={() => void table.refresh()}
      />
    )
  }

  return (
    <TableBody
      code={code}
      table={table as TableWithSeat}
      screen={screen}
      setScreen={setScreen}
      intro={intro}
      setIntro={setIntro}
    />
  )
}

// ─── Внутренний компонент с гарантированными seat+snapshot ──────────

function TableBody({
  code,
  table,
  screen,
  setScreen,
  intro,
  setIntro,
}: {
  code: string
  table: TableWithSeat
  screen: Screen
  setScreen: (s: Screen) => void
  intro: Intro
  setIntro: (i: Intro) => void
}) {
  const {
    seat,
    seats,
    snapshot,
    notice,
    emit,
    switchSeat,
    addLocalSeat,
    craftResult,
    clearCraftResult,
    craftVersion,
  } = table

  const meId = seat.participantId
  const leader = checkLeader(snapshot, meId)
  const lobby = snapshot.session.status === 'LOBBY'
  const onboarding = shouldShowOnboarding({
    lobby,
    currentParagraphNo: snapshot.session.currentParagraphNo,
    intro,
  })
  const localIds = seats.map((item) => item.participantId)
  const header = buildHeader(code, table.status, snapshot)

  const switcher =
    seats.length > 1 ? (
      <SeatSwitcher
        seats={seats}
        activeId={meId}
        participants={snapshot.participants}
        leaderSeat={snapshot.session.leaderSeat}
        onSwitch={switchSeat}
      />
    ) : null

  if (lobby) {
    return (
      <AppShell
        {...header}
        phaseLabel="Сбор за столом"
        meta={`${snapshot.participants.length} из ${snapshot.adventure.maxPlayers}`}
        tabs={[]}
        active="lobby"
        onSelect={() => {}}
      >
        <LobbyView
          snapshot={snapshot}
          meId={meId}
          localIds={localIds}
          emit={emit}
          onLocalAdded={addLocalSeat}
        />
        <Toast notice={notice} />
      </AppShell>
    )
  }

  if (onboarding) {
    return (
      <AppShell {...header} tabs={[]} active={intro} onSelect={() => {}} extra={switcher}>
        <IntroScreen intro={intro} snapshot={snapshot} setIntro={setIntro} />
        <Toast notice={notice} />
      </AppShell>
    )
  }

  const tabs = buildTabs(Boolean(snapshot.encounter))
  const activeKey = tabKeyForScreen(screen)

  return (
    <AppShell
      {...header}
      tabs={tabs}
      active={activeKey}
      onSelect={(key) => setScreen(screenByTab[key] ?? 'play')}
      extra={switcher}
      aside={activeKey === 'play' ? <PartyAside snapshot={snapshot} meId={meId} /> : null}
    >
      <ActiveScreen
        screen={screen}
        code={code}
        snapshot={snapshot}
        meId={meId}
        leader={leader}
        emit={emit}
        craftResult={craftResult}
        clearCraftResult={clearCraftResult}
        craftVersion={craftVersion}
      />
      <Toast notice={notice} />
    </AppShell>
  )
}
