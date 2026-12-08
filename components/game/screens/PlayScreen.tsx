"use client"

import { useRef, useState } from "react"
import type { Snapshot } from "@/lib/client/useTable"
import { leaderOf } from "@/lib/client/leader"
import { adventureFor } from "@/lib/content/adventures"
import { isEnding, storyParagraph, type StoryParagraph } from "@/lib/content/paragraphs"
import { Icon } from "@/components/game/Icon"
import { EndingPicker } from "@/components/game/EndingPicker"

type Emit = (event: string, payload?: unknown) => void

export function PlayScreen({ snapshot, meId, emit }: { snapshot: Snapshot; meId: string; emit: Emit }) {
  const leader = leaderOf(snapshot)
  const isLeader = leader?.id === meId

  const dbParagraph = snapshot.paragraph
  const number = dbParagraph?.number ?? snapshot.session.currentParagraphNo
  const book: StoryParagraph | null = dbParagraph || number === null ? null : storyParagraph(number)

  const { campsitesCollected: collected, campsitesTotal: total, round } = snapshot.session
  const adventure = adventureFor(snapshot.adventure.slug)

  const [folded, setFolded] = useState<number | null>(null)
  const [redecide, setRedecide] = useState(false)
  const [voteFor, setVoteFor] = useState<{ paragraph: number; choiceId: string } | null>(null)
  const [choosingEnding, setChoosingEnding] = useState(false)
  const tileInput = useRef<HTMLInputElement>(null)

  const hasText = Boolean(dbParagraph || book)
  const reading = hasText && number !== null && folded !== number
  const ending = isEnding(number)

  const serverVote = dbParagraph?.choices.find((choice) => choice.voters.includes(meId))?.id ?? null
  const myVote =
    serverVote ?? (voteFor && dbParagraph && voteFor.paragraph === dbParagraph.number ? voteFor.choiceId : null)

  const decision = snapshot.lastDecision
  const decided =
    Boolean(dbParagraph && decision && decision.paragraphNo === dbParagraph.number) && !redecide
  const picked =
    decision && dbParagraph && decision.paragraphNo === dbParagraph.number ? decision.choiceId : null

  const textLines = dbParagraph ? dbParagraph.text.split(/\n+/) : (book?.text ?? "").split(/\n+/)
  const title = dbParagraph?.title ?? book?.title ?? null

  function vote(choiceId: string) {
    if (decided || !dbParagraph) return
    setVoteFor({ paragraph: dbParagraph.number, choiceId })
    emit("vote:cast", { choiceId })
  }

  function openNumber(value: number) {
    emit("paragraph:open", { paragraphNo: value })
    setFolded(null)
    setRedecide(false)
    if (tileInput.current) tileInput.current.value = ""
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 rounded-[var(--radius-card)] border border-edge bg-surface px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="text-copper">
            <Icon name="token" className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] text-bone">
              {isLeader ? "Жетон у вас" : `Лидер: ${leader?.name ?? "—"}`}
            </p>
            <p className="text-[11px] text-ash">
              круг {round}
              {adventure ? ` · ${adventure.title}` : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1" title={`Привалы ${collected}/${total}`}>
          {Array.from({ length: total }).map((_, index) => (
            <span key={index} className={index < collected ? "text-copper" : "text-edge"}>
              <Icon name="campfire" className="h-5 w-5" />
            </span>
          ))}
        </div>
      </div>

      {reading ? (
        <article className="rounded-[var(--radius-card)] border border-edge bg-surface p-5 edge-cold lg:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="label-caps">Абзац {number}</span>
            {ending ? (
              <span className="rounded-full border border-copper/40 bg-copper/10 px-2 py-0.5 text-[11px] text-copper">
                концовка
              </span>
            ) : null}
            {dbParagraph?.storySymbol ? (
              <span className="rounded-full border border-edge bg-raised px-2 py-0.5 text-[11px] text-smoke">
                {dbParagraph.storySymbol}
              </span>
            ) : null}
          </div>

          {title ? (
            <h2 className="mt-2 font-[family-name:var(--font-heading)] text-[22px] tracking-[-0.02em] text-bone">
              {title}
            </h2>
          ) : null}

          <div className="mt-3 max-w-[68ch] space-y-3">
            {textLines
              .map((line) => line.trim())
              .filter(Boolean)
              .map((line, index) => (
                <p
                  key={index}
                  className="indent-6 font-[family-name:var(--font-story)] text-[17px] leading-[1.72] text-bone lg:text-[19px]"
                >
                  {line}
                </p>
              ))}
          </div>

          {dbParagraph && dbParagraph.choices.length > 0 ? (
            <div className="mt-6 overflow-hidden rounded-[12px] border border-edge">
              {dbParagraph.choices.map((choice) => {
                const mine = choice.id === myVote
                const chosen = choice.id === picked

                return (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={decided}
                    onClick={() => vote(choice.id)}
                    className={[
                      "flex w-full items-center gap-3 border-b border-edge px-4 py-3.5 text-left transition last:border-b-0",
                      chosen ? "bg-ice/20" : mine ? "bg-raised" : "bg-surface",
                      decided ? "cursor-default" : "hover:bg-raised/60",
                    ].join(" ")}
                  >
                    <span
                      className={[
                        "flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full border",
                        mine || chosen ? "border-ice bg-ice" : "border-edge",
                      ].join(" ")}
                    >
                      {mine || chosen ? (
                        <svg
                          viewBox="0 0 12 12"
                          className="h-2.5 w-2.5 text-deep"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="M2 6.2 4.6 8.8 10 3.2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : null}
                    </span>

                    <span className={["flex-1 text-[14px]", mine || chosen ? "text-bone" : "text-smoke"].join(" ")}>
                      {choice.label}
                      {choice.nextNumber ? (
                        <span className="ml-1.5 text-[11px] text-ash">→ {choice.nextNumber}</span>
                      ) : null}
                    </span>

                    {choice.votes > 0 ? (
                      <span className="text-[12px] tabular-nums text-ash">{choice.votes}</span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          ) : null}

          {dbParagraph && isLeader && dbParagraph.choices.length > 0 ? (
            <div className="mt-4">
              {decided && picked ? (
                <button
                  type="button"
                  onClick={() => setRedecide(true)}
                  className="h-10 rounded-[var(--radius-btn)] border border-edge px-4 text-[13px] text-smoke transition hover:bg-raised"
                >
                  Изменить решение
                </button>
              ) : (
                <>
                  <p className="label-caps mb-2">Решение лидера</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {dbParagraph.choices.map((choice) => (
                      <button
                        key={choice.id}
                        type="button"
                        onClick={() => {
                          emit("decision:make", { choiceId: choice.id })
                          setRedecide(false)
                        }}
                        className="flex min-h-11 items-center justify-center rounded-[var(--radius-btn)] bg-ice px-3 text-center text-[14px] font-medium text-deep transition hover:brightness-105"
                      >
                        {choice.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          ) : null}

          {dbParagraph && !isLeader && dbParagraph.choices.length > 0 ? (
            <p className="mt-4 text-[12px] text-ash">
              {decided ? `Решил: ${leader?.name ?? "лидер"}.` : `Решает ${leader?.name ?? "лидер"} после голосования.`}
            </p>
          ) : null}

          {book && book.choices.length > 0 ? (
            <div className="mt-6 space-y-2">
              {book.choices.map((choice) => (
                <button
                  key={`${choice.next}-${choice.label}`}
                  type="button"
                  disabled={!isLeader}
                  onClick={() => openNumber(choice.next)}
                  className={[
                    "flex w-full items-center justify-between gap-3 rounded-[12px] border px-4 py-3 text-left text-[14px] transition",
                    isLeader
                      ? "border-edge bg-surface text-bone hover:border-ice/40 hover:bg-raised"
                      : "border-edge bg-surface/60 text-smoke",
                  ].join(" ")}
                >
                  <span>{choice.label}</span>
                  <span className="shrink-0 text-[11px] tabular-nums text-ash">№{choice.next}</span>
                </button>
              ))}
              {!isLeader ? <p className="text-[11px] text-ash">Абзац открывает лидер.</p> : null}
            </div>
          ) : null}

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => setFolded(number)}
              className="flex h-11 flex-1 items-center justify-center rounded-[var(--radius-btn)] border border-edge text-[14px] text-bone transition hover:border-ice/40 hover:bg-raised"
            >
              К вводу абзаца
            </button>

            {isLeader && adventure && adventure.endings.length > 0 ? (
              <button
                type="button"
                onClick={() => setChoosingEnding(true)}
                className="flex h-11 items-center justify-center rounded-[var(--radius-btn)] border border-copper/40 px-4 text-[14px] text-copper transition hover:bg-copper/10"
              >
                Концовка
              </button>
            ) : null}
          </div>

          {book && book.choices.length === 0 && ending ? (
            <p className="mt-4 text-[11px] text-ash">Партия закончена. Дальше — только разговор о том, что было.</p>
          ) : null}
        </article>
      ) : null}

      {choosingEnding && adventure ? (
        <section className="rounded-[var(--radius-card)] border border-edge bg-surface p-4 lg:p-5">
          <EndingPicker
            adventure={adventure}
            isLeader={isLeader}
            onOpen={openNumber}
            onClose={() => setChoosingEnding(false)}
          />
        </section>
      ) : null}

      {!reading && !choosingEnding ? (
        <>
          {number !== null ? (
            <div className="rounded-[var(--radius-card)] border border-dashed border-edge bg-surface/50 px-4 py-4 text-center">
              <p className="text-[13px] text-smoke">
                Абзац {number} свёрнут{ending ? " · это концовка" : ""}
              </p>
              <button
                type="button"
                onClick={() => setFolded(null)}
                className="mt-3 h-10 rounded-[var(--radius-btn)] border border-edge px-4 text-[13px] text-bone transition hover:bg-raised"
              >
                Вернуться к тексту
              </button>
            </div>
          ) : (
            <div className="rounded-[var(--radius-card)] border border-dashed border-edge bg-surface/50 px-4 py-6 text-center">
              <p className="text-[14px] text-smoke">Абзац не открыт</p>
              <p className="mx-auto mt-1.5 max-w-xs text-[12px] leading-relaxed text-ash">
                {isLeader
                  ? "Переверните тайл и введите номер с него"
                  : `${leader?.name ?? "Лидер"} откроет текст, когда перевернёт тайл`}
              </p>
            </div>
          )}

          {isLeader ? (
            <section className="rounded-[var(--radius-card)] border border-edge bg-surface p-4 lg:p-5">
              <p className="label-caps">Номер с тайла</p>

              <form
                className="mt-2 flex flex-col gap-2 sm:flex-row"
                onSubmit={(event) => {
                  event.preventDefault()
                  const value = tileInput.current?.value ?? ""
                  const parsed = Number(value)
                  if (!value || Number.isNaN(parsed)) return
                  openNumber(parsed)
                }}
              >
                <input
                  ref={tileInput}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  enterKeyHint="go"
                  autoComplete="off"
                  placeholder="—"
                  aria-label="Номер абзаца"
                  onChange={(event) => {
                    event.target.value = event.target.value.replace(/\D/g, "").slice(0, 4)
                  }}
                  className="h-14 w-full rounded-[12px] border border-edge bg-raised text-center text-[26px] tabular-nums tracking-[0.16em] text-bone outline-none transition placeholder:tracking-normal placeholder:text-ash/60 focus:border-ice sm:flex-1"
                />
                <button
                  type="submit"
                  className="flex h-14 items-center justify-center rounded-[var(--radius-btn)] bg-ice px-6 text-[15px] font-medium text-deep transition hover:brightness-105 sm:w-36"
                >
                  Открыть
                </button>
              </form>

              <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
                <button
                  type="button"
                  onClick={() => emit("campsite:mark", { delta: 1 })}
                  disabled={collected >= total}
                  className="flex h-11 items-center justify-center gap-2 rounded-[var(--radius-btn)] border border-edge text-[14px] text-bone transition hover:border-copper/50 hover:bg-raised disabled:opacity-40"
                >
                  <Icon name="campfire" className="h-4 w-4 text-copper" />
                  Привал найден · {collected}/{total}
                </button>
                <button
                  type="button"
                  onClick={() => emit("campsite:mark", { delta: -1 })}
                  disabled={collected <= 0}
                  title="Отменить последний привал"
                  className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-btn)] border border-edge text-[16px] text-smoke transition hover:bg-raised disabled:opacity-40"
                >
                  −
                </button>
              </div>

              {adventure && adventure.endings.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setChoosingEnding(true)}
                  className="mt-3 flex h-10 w-full items-center justify-center rounded-[var(--radius-btn)] border border-copper/40 text-[13px] text-copper transition hover:bg-copper/10"
                >
                  Перейти к концовке
                </button>
              ) : null}
            </section>
          ) : null}
        </>
      ) : null}
    </div>
  )
}