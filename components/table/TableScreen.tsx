"use client"

import { useState } from "react"
import Link from "next/link"
import { useTable } from "@/lib/client/useTable"
import { isLeader as checkLeader } from "@/lib/client/leader"
import { AppShell, type Tab } from "@/components/game/AppShell"
import { PartyAside } from "@/components/game/PartyAside"
import { SeatSwitcher } from "@/components/game/SeatSwitcher"
import { LobbyView } from "./LobbyView"
import { PlayScreen } from "@/components/game/screens/PlayScreen"
import { CharacterScreen } from "@/components/game/screens/CharacterScreen"
import { CraftScreen } from "@/components/game/screens/CraftScreen"
import { PartyScreen } from "@/components/game/screens/PartyScreen"
import { LegendsScreen } from "@/components/game/screens/LegendsScreen"
import { CombatScreen } from "@/components/game/screens/CombatScreen"
import { PrepScreen } from "@/components/game/screens/PrepScreen"
import { MapScreen } from "@/components/game/screens/MapScreen"
import { EpigraphScreen } from "@/components/game/screens/EpigraphScreen"

type Screen = "play" | "craft" | "character" | "party" | "legends" | "combat"
type Intro = "prep" | "map" | "epigraph" | "done"

const phaseLabel: Record<string, string> = {
  ADVENTURE: "Приключения",
  HEROES: "Герои",
  PURSUERS: "Преследователи",
}

export function TableScreen({ code }: { code: string }) {
  const {
    seat,
    seats,
    status,
    snapshot,
    notice,
    emit,
    switchSeat,
    addLocalSeat,
    craftResult,
    clearCraftResult,
    craftVersion,
    refresh,
  } = useTable(code)
  const [screen, setScreen] = useState<Screen>("play")
  const [intro, setIntro] = useState<Intro>("prep")

  if (status === "no-seat") {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
        <p className="label-caps">Партия {code}</p>
        <h1 className="mt-3 font-[family-name:var(--font-heading)] text-[28px] tracking-[-0.03em]">Место не найдено</h1>
        <p className="mt-3 text-[14px] text-smoke">Этот браузер не входил в партию. Войдите по коду заново.</p>
        <Link
          href={`/join?code=${code}`}
          className="mt-7 flex h-12 w-full items-center justify-center rounded-[var(--radius-btn)] bg-ice text-[15px] font-medium text-deep"
        >
          Войти
        </Link>
      </main>
    )
  }

  if (!seat || !snapshot) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center px-6 text-center">
        <p className="label-caps animate-pulse">Партия {code}</p>
        <p className="mt-4 text-[15px] text-smoke">
          {status === "offline" ? "Сервер не отвечает" : status === "polling" ? "Обновляем напрямую" : "Подключаемся"}
        </p>
        {notice ? (
          <p className="mt-4 rounded-[10px] border border-copper/40 bg-copper/10 px-3 py-2 text-[13px] text-copper">
            {notice.text}
          </p>
        ) : null}
        <button
          type="button"
          onClick={() => void refresh()}
          className="mt-7 h-11 rounded-[var(--radius-btn)] border border-edge px-5 text-[14px] text-bone transition hover:bg-raised"
        >
          Переподключиться
        </button>
      </main>
    )
  }

  const meId = seat.participantId
  const leader = checkLeader(snapshot, meId)
  const lobby = snapshot.session.status === "LOBBY"
  const onboarding = !lobby && snapshot.session.currentParagraphNo === null && intro !== "done"
  const localIds = seats.map((item) => item.participantId)

  const header = {
    code,
    status,
    phaseLabel: phaseLabel[snapshot.session.phase] ?? "",
    meta: `круг ${snapshot.session.round} · привал ${snapshot.session.campsitesCollected}/${snapshot.session.campsitesTotal}`,
  }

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

  const toast = notice ? (
    <div className="fixed inset-x-4 bottom-24 z-30 mx-auto max-w-sm lg:bottom-6">
      <div
        className={[
          "rounded-[var(--radius-card)] border px-4 py-3 text-[13px]",
          notice.tone === "error" ? "border-copper/45 bg-copper/10 text-copper" : "border-ice/35 bg-ice/10 text-glow",
        ].join(" ")}
      >
        {notice.text}
      </div>
    </div>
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
        <LobbyView snapshot={snapshot} meId={meId} localIds={localIds} emit={emit} onLocalAdded={addLocalSeat} />
        {toast}
      </AppShell>
    )
  }

  if (onboarding) {
    return (
      <AppShell {...header} tabs={[]} active={intro} onSelect={() => {}} extra={switcher}>
        {intro === "prep" ? (
          <PrepScreen snapshot={snapshot} onNext={() => setIntro("map")} onSkip={() => setIntro("done")} />
        ) : null}
        {intro === "map" ? (
          <MapScreen snapshot={snapshot} onNext={() => setIntro("epigraph")} onBack={() => setIntro("prep")} />
        ) : null}
        {intro === "epigraph" ? (
          <EpigraphScreen snapshot={snapshot} onStart={() => setIntro("done")} onBack={() => setIntro("map")} />
        ) : null}
        {toast}
      </AppShell>
    )
  }

  const tabs: Tab[] = [
    { key: "play", label: "Абзац", icon: "paragraph" },
    { key: "hero", label: "Герой", icon: "hero" },
    { key: "craft", label: "Крафт", icon: "craft" },
    { key: "table", label: "Стол", icon: "table" },
    { key: "legends", label: "Сказания", icon: "legend" },
    ...(snapshot.encounter ? [{ key: "combat", label: "Бой", icon: "combat" as const, alert: true }] : []),
  ]

  // Ключи вкладок отличаются от имён экранов: «Герой» ведёт на character, «Стол» на party
  const screenOf: Record<string, Screen> = {
    play: "play",
    hero: "character",
    craft: "craft",
    table: "party",
    legends: "legends",
    combat: "combat",
  }

  const activeKey =
    tabs.find((tab) => screenOf[tab.key] === screen)?.key ?? "play"

  return (
    <AppShell
      {...header}
      tabs={tabs}
      active={activeKey}
      onSelect={(key) => setScreen(screenOf[key] ?? "play")}
      extra={switcher}
      aside={activeKey === "play" ? <PartyAside snapshot={snapshot} meId={meId} /> : null}
    >
      {screen === "play" ? <PlayScreen key={meId} snapshot={snapshot} meId={meId} emit={emit} /> : null}

      {screen === "character" ? <CharacterScreen snapshot={snapshot} meId={meId} code={code} /> : null}

      {screen === "craft" ? (
        <CraftScreen
          code={code}
          emit={emit}
          result={craftResult}
          onResultClose={clearCraftResult}
          version={craftVersion}
        />
      ) : null}

      {screen === "party" ? <PartyScreen snapshot={snapshot} meId={meId} emit={emit} /> : null}

      {screen === "legends" ? <LegendsScreen snapshot={snapshot} /> : null}

      {screen === "combat" ? (
        <CombatScreen snapshot={snapshot} meId={meId} isLeader={leader} emit={emit} />
      ) : null}

      {toast}
    </AppShell>
  )
}