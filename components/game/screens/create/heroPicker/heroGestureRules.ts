/**
 * Логика жестов и карусели — без React.
 * Секрет модуля: как считается «сдвиг у края» и «по какой оси жест».
 */

export type Axis = 'none' | 'x' | 'y'
export type GestureOrigin = { x: number; y: number; axis: Axis }

export function resolveAxis(origin: GestureOrigin, clientX: number, clientY: number): Axis {
  if (origin.axis !== 'none') return origin.axis

  const dx = Math.abs(clientX - origin.x)
  const dy = Math.abs(clientY - origin.y)

  if (dx > dy && dx > 6) return 'x'
  if (dy > 8) return 'y'
  return 'none'
}

export function pinchDragOffset(index: number, total: number, dx: number, edge: number): number {
  const atEdge = (index === 0 && dx > 0) || (index === total - 1 && dx < 0)

  return atEdge ? dx * edge : dx
}

/** Направление перелистывания: -1 назад, 1 вперёд, 0 — остаться. */
export function swipeDirection(drag: number, swipe: number): -1 | 0 | 1 {
  if (drag <= -swipe) return 1
  if (drag >= swipe) return -1
  return 0
}

export function reachedSwipe(drag: number, swipe: number): boolean {
  return swipeDirection(drag, swipe) !== 0
}
