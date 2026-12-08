"use client"

import { useState } from "react"
import { Sheet } from "@/components/ui/Sheet"
import { Button } from "@/components/ui/Button"

const FACES = [1, 2, 3, 4, 5, 6]

export function DiceSheet({
  title,
  description,
  labels,
  onCancel,
  onSubmit,
}: {
  title: string
  description?: string
  labels: string[]
  onCancel: () => void
  onSubmit: (values: number[]) => void
}) {
  const [values, setValues] = useState<(number | null)[]>(() => labels.map(() => null))
  const [active, setActive] = useState(0)

  const ready = values.every((value) => value !== null)

  function pick(face: number) {
    const next = [...values]
    next[active] = face
    setValues(next)

    const free = next.findIndex((value) => value === null)
    setActive(free === -1 ? active : free)
  }

  return (
    <Sheet title={title} description={description} onClose={onCancel}>
      <div className="space-y-4">
        {labels.map((label, row) => (
          <div key={label}>
            <div className="mb-2 flex items-center justify-between">
              <span className="label-caps">{label}</span>
              <span className="text-[13px] tabular-nums text-bone">
                {values[row] ?? "—"}
              </span>
            </div>

            <div className="grid grid-cols-6 gap-1.5">
              {FACES.map((face) => {
                const chosen = values[row] === face
                return (
                  <button
                    key={face}
                    type="button"
                    onClick={() => {
                      setActive(row)
                      const next = [...values]
                      next[row] = face
                      setValues(next)
                      const free = next.findIndex((value) => value === null)
                      if (free !== -1) setActive(free)
                    }}
                    className={[
                      "flex h-11 items-center justify-center rounded-[10px] border text-[15px] tabular-nums transition",
                      chosen
                        ? "border-ice bg-ice/15 text-bone"
                        : active === row
                          ? "border-edge bg-raised text-bone"
                          : "border-edge bg-surface text-smoke hover:border-ice/40",
                    ].join(" ")}
                  >
                    {face}
                  </button>
                )
              })}
            </div>
          </div>
        ))}

        <div className="flex gap-2 pt-1">
          <Button variant="secondary" full onClick={onCancel}>
            Отмена
          </Button>
          <Button
            full
            disabled={!ready}
            onClick={() => onSubmit(values.map((value) => value ?? 1))}
          >
            Подтвердить
          </Button>
        </div>
      </div>
    </Sheet>
  )
}