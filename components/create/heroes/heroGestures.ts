/**
 * Логика жестов и карусели — без React.
 *
 * Секрет модуля: как считается «сдвиг у края» и «по какой оси жест».
 * Тест проверяет числами, без pointer-событий.
 */

export const CARD_W = 264
export const STEP = 172
export const SWIPE = 56
export const STAGE_H = 340
export const EDGE_SHRINK = 0.22

export type Axis = 'none' | 'x' | 'y'

export function resolveAxis(
  origin: { x: number; y: number; axis: Axis },
  point: { clientX: number; clientY: number },
): Axis {
  if (origin.axis !== 'none') return origin.axis

  const dx = Math.abs(point.clientX - origin.x)
  const dy = Math.abs(point.clientY - origin.y)

  if (dx > dy && dx > 6) return 'x'
  if (dy > 8) return 'y'
  return 'none'
}

export function pinchDragOffset(index: number, total: number, dx: number, edge: number): number {
  const atEdge = (index === 0 && dx > 0) || (index === total - 1 && dx < 0)
  return atEdge ? dx * edge : dx
}

/** Направление перелистывания по величине сдвига: -1 назад, 1 вперёд, 0 — остаться */
export function swipeDirection(drag: number, swipe: number): -1 | 0 | 1 {
  if (drag <= -swipe) return 1
  if (drag >= swipe) return -1
  return 0
}
