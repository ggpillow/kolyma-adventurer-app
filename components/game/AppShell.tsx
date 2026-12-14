'use client'

import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'
import { Ornament } from './Ornament'
import type { ConnectionStatus } from '@/lib/client/useTable'

export type Tab = { key: string; label: string; icon: IconName; alert?: boolean }

export function AppShell({
  code,
  status,
  phaseLabel,
  meta,
  tabs,
  active,
  onSelect,
  aside,
  extra,
  children,
}: {
  code: string
  status: ConnectionStatus
  phaseLabel: string
  meta: string
  tabs: Tab[]
  active: string
  onSelect: (key: string) => void
  aside?: ReactNode
  extra?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="relative min-h-dvh">
      <Ornament />

      <header className="border-edge bg-deep/85 sticky top-0 z-20 border-b backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-3 px-4 lg:h-16 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="border-edge text-smoke flex h-7 items-center rounded-[7px] border px-2 text-[11px] font-medium tracking-[0.08em]">
              {code}
            </span>
            <span className="text-ash hidden text-[12px] sm:inline">{phaseLabel}</span>
          </div>

          {tabs.length > 0 ? (
            <nav className="border-edge bg-surface/60 mx-auto hidden items-center gap-1 rounded-[12px] border p-1 lg:flex">
              {tabs.map((tab) => {
                const current = tab.key === active
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => onSelect(tab.key)}
                    className={[
                      'relative flex items-center gap-2 rounded-[9px] px-3 py-2 text-[13px] transition',
                      current ? 'bg-raised text-bone' : 'text-smoke hover:text-bone',
                    ].join(' ')}
                  >
                    <Icon name={tab.icon} className="h-4 w-4" />
                    {tab.label}
                    {tab.alert ? <span className="bg-copper h-1.5 w-1.5 rounded-full" /> : null}
                  </button>
                )
              })}
            </nav>
          ) : null}

          <div className="text-ash ml-auto flex shrink-0 items-center gap-3 text-[12px]">
            {extra}
            <span className="hidden sm:inline">{meta}</span>
            <span
              className={[
                'h-1.5 w-1.5 rounded-full',
                status === 'live' ? 'bg-glow' : 'bg-copper',
              ].join(' ')}
              title={status === 'live' ? 'На связи' : 'Нет живого соединения'}
            />
          </div>
        </div>
      </header>

      <main
        className={[
          'mx-auto w-full max-w-[1240px] px-4 pt-5 lg:px-8 lg:pt-8 lg:pb-14',
          tabs.length > 0 ? 'pb-28' : 'pb-10',
        ].join(' ')}
      >
        {aside ? (
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_312px] lg:items-start lg:gap-8">
            <div key={active} className="screen-in min-w-0">
              {children}
            </div>
            <aside className="hidden lg:sticky lg:top-24 lg:block">{aside}</aside>
          </div>
        ) : (
          <div key={active} className="screen-in mx-auto w-full max-w-3xl">
            {children}
          </div>
        )}
      </main>

      {tabs.length > 0 ? (
        <nav className="border-edge bg-deep/95 fixed inset-x-0 bottom-0 z-20 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-md">
            {tabs.map((tab) => {
              const current = tab.key === active
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => onSelect(tab.key)}
                  className={[
                    'relative flex h-16 flex-1 flex-col items-center justify-center gap-1 transition',
                    current ? 'text-ice' : 'text-ash',
                  ].join(' ')}
                >
                  <Icon name={tab.icon} className="h-[19px] w-[19px]" />
                  <span className="text-[10px] tracking-[0.02em]">{tab.label}</span>
                  <span
                    className={[
                      'absolute bottom-1.5 h-[3px] w-6 rounded-full',
                      current ? 'bg-ice' : 'bg-transparent',
                    ].join(' ')}
                  />
                  {tab.alert ? (
                    <span className="bg-copper absolute top-2 right-1/2 h-1.5 w-1.5 translate-x-4 rounded-full" />
                  ) : null}
                </button>
              )
            })}
          </div>
        </nav>
      ) : null}
    </div>
  )
}
