import { AROUND, hexKey, type FieldLayout, type TokenKind } from '@/lib/content/fieldMap'

const SIZE = 20
const SQRT3 = Math.sqrt(3)

// Уровни: зелёный → жёлтый → оранжевый → красный
const LEVEL_FILLS = [
  ['#5f7d3c', '#587538', '#66843f'],
  ['#8a8a3c', '#827f37', '#93913f'],
  ['#a87334', '#9e6b30', '#b07b38'],
  ['#8f4436', '#863f31', '#9a4a3a'],
]

const toPixel = (q: number, r: number) => ({ x: SIZE * SQRT3 * (q + r / 2), y: SIZE * 1.5 * r })

function corner(x: number, y: number, index: number) {
  const angle = (Math.PI / 180) * (60 * index - 30)
  return { x: x + SIZE * Math.cos(angle), y: y + SIZE * Math.sin(angle) }
}

function hexPoints(x: number, y: number) {
  return Array.from({ length: 6 }, (_, index) => {
    const point = corner(x, y, index)
    return `${point.x.toFixed(2)},${point.y.toFixed(2)}`
  }).join(' ')
}

function Glyph({ kind }: { kind: TokenKind }) {
  switch (kind) {
    case 'camp':
      return (
        <>
          <path d="M0 -7 C4 -3 5 0 5 2.5 A5 5 0 0 1 -5 2.5 C-5 -0.5 -2 -2 0 -7Z" fill="#e8873a" />
          <path
            d="M0 -1 C2 1 2.5 2.5 2.5 3.5 A2.5 2.5 0 0 1 -2.5 3.5 C-2.5 2 -1 1 0 -1Z"
            fill="#f6d36b"
          />
        </>
      )
    case 'start':
      return (
        <>
          <path d="M-7 5 L0 -6 L7 5 Z" fill="#c9b48a" stroke="#6b5a3a" strokeWidth="1" />
          <path d="M-2 5 L0 0 L2 5" fill="none" stroke="#6b5a3a" strokeWidth="1" />
        </>
      )
    case 'pursuer':
      return (
        <g stroke="#e9d7b0" strokeWidth="1.6" strokeLinecap="round" fill="none">
          <circle cx="2" cy="-6" r="1.8" fill="#e9d7b0" stroke="none" />
          <path d="M1 -3.5 L-1 1.5 M-1 1.5 L2.5 6 M-1 1.5 L-4.5 5 M0.5 -2.5 L3.5 -0.5 M0.5 -2.5 L-3 -3.5" />
        </g>
      )
    default:
      return (
        <text
          y="0.5"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="12"
          fontWeight="700"
          fill="#f0d77a"
        >
          ?
        </text>
      )
  }
}

export function FieldMap({ layout }: { layout: FieldLayout }) {
  const tileOf = new Map(layout.cells.map((cell) => [hexKey(cell), cell.tile]))
  const placed = layout.cells.map((cell) => ({ ...cell, ...toPixel(cell.q, cell.r) }))

  const xs = placed.map((cell) => cell.x)
  const ys = placed.map((cell) => cell.y)
  const pad = SIZE * 1.3
  const minX = Math.min(...xs) - pad
  const minY = Math.min(...ys) - pad
  const width = Math.max(...xs) - minX + pad
  const height = Math.max(...ys) - minY + pad

  return (
    <svg
      viewBox={`${minX} ${minY} ${width} ${height}`}
      className="h-auto w-full"
      role="img"
      aria-label="Схема поля"
    >
      {placed.map((cell) => {
        const palette = LEVEL_FILLS[cell.level]
        return (
          <polygon
            key={hexKey(cell)}
            points={hexPoints(cell.x, cell.y)}
            fill={palette[cell.tile % palette.length]}
            stroke="#2f3f20"
            strokeWidth="0.8"
          />
        )
      })}

      {placed.map((cell) =>
        AROUND.map((step, index) => {
          const neighbour = tileOf.get(hexKey({ q: cell.q + step.q, r: cell.r + step.r }))
          if (neighbour === cell.tile) return null
          const a = corner(cell.x, cell.y, index)
          const b = corner(cell.x, cell.y, (index + 1) % 6)
          return (
            <line
              key={`${hexKey(cell)}-${index}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="#1c2614"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          )
        }),
      )}

      {layout.tokens.map((token) => {
        const { x, y } = toPixel(token.q, token.r)
        return (
          <g key={`${token.kind}-${hexKey(token)}`} transform={`translate(${x} ${y})`}>
            <circle r={SIZE * 0.62} fill="#2a2416" stroke="#d8c48a" strokeWidth="1.2" />
            <g transform={`scale(${SIZE / 20})`}>
              <Glyph kind={token.kind} />
            </g>
          </g>
        )
      })}
    </svg>
  )
}
