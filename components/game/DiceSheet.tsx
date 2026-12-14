'use client'

import { useState } from 'react'
import { Sheet } from '@/components/ui/Sheet'
import { Button } from '@/components/ui/Button'

const FACES = [1, 2, 3, 4, 5, 6]

function faceClass(params: { chosen: boolean; active: boolean }): string {
  const base =
    'flex h-11 items-center justify-center rounded-[10px] border text-[15px] tabular-nums transition'
  if (params.chosen) return `${base} border-ice bg-ice/15 text-bone`
  if (params.active) return `${base} border-edge bg-raised text-bone`
  return `${base} border-edge bg-surface text-smoke hover:border-ice/40`
}

function nextActiveAfterPick(values: (number | null)[], current: number): number {
  const free = values.findIndex((value) => value === null)
  if (free === -1) return current
  return free
}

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

  function pick(row: number, face: number) {
    const next = [...values]
    next[row] = face
    setValues(next)
    setActive(nextActiveAfterPick(next, row))
  }

  function submit() {
    onSubmit(values.map((value) => value ?? 1))
  }

  return (
    <Sheet title={title} description={description} onClose={onCancel}>
      <div className="space-y-4">
        {labels.map((label, row) => (
          <div key={label}>
            <div className="mb-2 flex items-center justify-between">
              <span className="label-caps">{label}</span>
              <span className="text-bone text-[13px] tabular-nums">{values[row] ?? '—'}</span>
            </div>

            <div className="grid grid-cols-6 gap-1.5">
              {FACES.map((face) => (
                <button
                  key={face}
                  type="button"
                  onClick={() => pick(row, face)}
                  className={faceClass({ chosen: values[row] === face, active: active === row })}
                >
                  {face}
                </button>
              ))}
            </div>
          </div>
        ))}

        <div className="flex gap-2 pt-1">
          <Button variant="secondary" full onClick={onCancel}>
            Отмена
          </Button>
          <Button full disabled={!ready} onClick={submit}>
            Подтвердить
          </Button>
        </div>
      </div>
    </Sheet>
  )
}
