import { resolveAxis, pinchDragOffset, swipeDirection, reachedSwipe } from './heroGestureRules'
import { glyph } from './heroAssets'
import { suite, test, assertEqual, assertTrue, assertFalse, report } from '@/lib/test/runner'

suite('heroGestureRules > resolveAxis', () => {
  test('горизонтальное движение больше вертикального — ось x', () => {
    assertEqual(resolveAxis({ x: 0, y: 0, axis: 'none' }, 20, 5), 'x')
  })

  test('вертикальное движение больше — ось y', () => {
    assertEqual(resolveAxis({ x: 0, y: 0, axis: 'none' }, 5, 20), 'y')
  })

  test('слишком маленькое движение — ось пока неясна', () => {
    assertEqual(resolveAxis({ x: 0, y: 0, axis: 'none' }, 3, 3), 'none')
  })

  test('ось уже зафиксирована — не пересчитывается', () => {
    assertEqual(resolveAxis({ x: 0, y: 0, axis: 'x' }, 100, 100), 'x')
  })

  test('диагональ 50/50 — выбирает вертикаль (порог больше)', () => {
    assertEqual(resolveAxis({ x: 0, y: 0, axis: 'none' }, 10, 10), 'y')
  })
})

suite('heroGestureRules > pinchDragOffset', () => {
  test('в середине сдвиг не уменьшается', () => {
    assertEqual(pinchDragOffset(2, 5, 100, 0.22), 100)
  })

  test('на первом элементе, тянут вправо — сдвиг уменьшен', () => {
    assertEqual(pinchDragOffset(0, 5, 100, 0.22), 22)
  })

  test('на последнем элементе, тянут влево — сдвиг уменьшен', () => {
    assertEqual(pinchDragOffset(4, 5, -100, 0.22), -22)
  })

  test('на первом элементе, тянут влево — сдвиг не уменьшен', () => {
    assertEqual(pinchDragOffset(0, 5, -100, 0.22), -100)
  })

  test('на последнем элементе, тянут вправо — сдвиг не уменьшен', () => {
    assertEqual(pinchDragOffset(4, 5, 100, 0.22), 100)
  })
})

suite('heroGestureRules > swipeDirection', () => {
  test('сильный сдвиг влево — вперёд (1)', () => {
    assertEqual(swipeDirection(-60, 56), 1)
  })

  test('сильный сдвиг вправо — назад (-1)', () => {
    assertEqual(swipeDirection(60, 56), -1)
  })

  test('недостаточный сдвиг — остаться (0)', () => {
    assertEqual(swipeDirection(-30, 56), 0)
  })

  test('нулевой сдвиг — остаться (0)', () => {
    assertEqual(swipeDirection(0, 56), 0)
  })

  test('ровно на пороге влево — листает (граница)', () => {
    assertEqual(swipeDirection(-56, 56), 1)
  })
})

suite('heroGestureRules > reachedSwipe', () => {
  test('превышает порог — true', () => {
    assertTrue(reachedSwipe(-60, 56))
  })

  test('ниже порога — false', () => {
    assertFalse(reachedSwipe(-30, 56))
  })
})

suite('heroAssets > glyph', () => {
  test('известный предмет — глиф из таблицы', () => {
    assertEqual(glyph('Нож'), '🔪')
  })

  test('неизвестный предмет — ромб-заглушка', () => {
    assertEqual(glyph('Кирка'), '◆')
  })

  test('null — прочерк', () => {
    assertEqual(glyph(null), '—')
  })
})

report().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
