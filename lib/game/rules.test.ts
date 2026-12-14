/**
 * Тесты `rules.ts` — первое правило игры как контракт.
 *
 * Секрет модуля (слайд 14): единицы измерения и границы. `MAX_TRAUMAS`,
 * `ACTIONS_PER_TURN` — это не «число в коде», это правило настольной игры.
 * Тест фиксирует его числом: поменяешь `MAX_TRAUMAS` на 4 — тест упадёт,
 * и это правильно: правило игры изменилось, а не реализация.
 *
 * `Math.random` в `resolveAttack` и `tileColorFor` нет — функции чистые,
 * поэтому тестируются без моков и без БД.
 */

import {
  MAX_TRAUMAS,
  ACTIONS_PER_TURN,
  BACKPACK_BONUS,
  MAX_PLAYERS_PER_SESSION,
  tileColorFor,
  enemyDeckFor,
  enemyHealth,
  namelessHealth,
  carryingCapacity,
  isExhausted,
  isEliminated,
  clampHealth,
  clampEnergy,
  resolveAttack,
  isSuccessRoll,
  isCriticalFailureRoll,
} from './rules'
import {
  suite,
  test,
  assertEqual,
  assertTrue,
  assertFalse,
  assertDeepEqual,
  assertThrows,
  report,
} from '../test/runner'

suite('rules', () => {
  suite('константы — правила настольной игры', () => {
    test('MAX_TRAUMAS = 3', () => assertEqual(MAX_TRAUMAS, 3))
    test('ACTIONS_PER_TURN = 2', () => assertEqual(ACTIONS_PER_TURN, 2))
    test('BACKPACK_BONUS = 3', () => assertEqual(BACKPACK_BONUS, 3))
    test('MAX_PLAYERS_PER_SESSION = 5', () => assertEqual(MAX_PLAYERS_PER_SESSION, 5))
  })

  suite('tileColorFor — цвет тайла по числу привалов', () => {
    test('0 привалов — GREEN', () => assertEqual(tileColorFor(0), 'GREEN'))
    test('отрицательное значение — GREEN (защита от мусора)', () =>
      assertEqual(tileColorFor(-1), 'GREEN'))
    test('1 привал — YELLOW', () => assertEqual(tileColorFor(1), 'YELLOW'))
    test('2 привала — ORANGE', () => assertEqual(tileColorFor(2), 'ORANGE'))
    test('3 привала — RED', () => assertEqual(tileColorFor(3), 'RED'))
    test('10 привалов — RED (верхняя граница не падает)', () =>
      assertEqual(tileColorFor(10), 'RED'))
  })

  suite('enemyDeckFor — колода врагов по цвету', () => {
    test('GREEN → WEAK', () => assertEqual(enemyDeckFor('GREEN'), 'WEAK'))
    test('YELLOW → WEAK', () => assertEqual(enemyDeckFor('YELLOW'), 'WEAK'))
    test('ORANGE → DANGEROUS', () => assertEqual(enemyDeckFor('ORANGE'), 'DANGEROUS'))
    test('RED → DANGEROUS', () => assertEqual(enemyDeckFor('RED'), 'DANGEROUS'))
  })

  suite('здоровье врагов — умножение на число игроков', () => {
    test('обычный враг: 2 HP × 3 игрока = 6', () => assertEqual(enemyHealth(2, 3), 6))
    test('один игрок: 5 × 1 = 5', () => assertEqual(enemyHealth(5, 1), 5))
    test('незваный: здоровье слабейшего × число игроков', () =>
      assertEqual(namelessHealth(4, 3), 12))
  })

  suite('carryingCapacity — рюкзак даёт +3', () => {
    test('без рюкзака — базовая', () => assertEqual(carryingCapacity(5, false), 5))
    test('с рюкзаком — базовая + 3', () => assertEqual(carryingCapacity(5, true), 8))
  })

  suite('isExhausted — энергия закончилась', () => {
    test('энергия 1 — не истощён', () => assertFalse(isExhausted(1)))
    test('энергия 0 — истощён', () => assertTrue(isExhausted(0)))
    test('отрицательная — истощён', () => assertTrue(isExhausted(-1)))
  })

  suite('isEliminated — выбывание по здоровью или травмам', () => {
    test('жив, травм нет', () => assertFalse(isEliminated(5, 0)))
    test('здоровье 0 — выбыл', () => assertTrue(isEliminated(0, 0)))
    test('травм 2 — ещё в игре', () => assertFalse(isEliminated(5, 2)))
    test('травм 3 (MAX) — выбыл', () => assertTrue(isEliminated(5, 3)))
    test('травм 5 — выбыл', () => assertTrue(isEliminated(5, 5)))
  })

  suite('clampHealth и clampEnergy — ограничение диапазона', () => {
    test('health: ниже нуля поднимается до 0', () => assertEqual(clampHealth(-5, 10), 0))
    test('health: выше максимума срезается', () => assertEqual(clampHealth(15, 10), 10))
    test('health: внутри диапазона — без изменений', () => assertEqual(clampHealth(7, 10), 7))
    test('energy: ниже нуля — 0', () => assertEqual(clampEnergy(-2, 8), 0))
    test('energy: выше максимума — max', () => assertEqual(clampEnergy(20, 8), 8))
  })

  suite('resolveAttack — белый и чёрный кубик', () => {
    test('белый больше — урон врагу', () =>
      assertDeepEqual(resolveAttack({ white: 6, black: 2 }), {
        damageToEnemy: 4,
        damageToCharacter: 0,
      }))

    test('чёрный больше — урон игроку', () =>
      assertDeepEqual(resolveAttack({ white: 2, black: 6 }), {
        damageToEnemy: 0,
        damageToCharacter: 4,
      }))

    test('равные — никто не получает урона', () =>
      assertDeepEqual(resolveAttack({ white: 4, black: 4 }), {
        damageToEnemy: 0,
        damageToCharacter: 0,
      }))

    test('бонус прибавляется к белому', () =>
      assertDeepEqual(resolveAttack({ white: 2, black: 4, bonus: 3 }), {
        damageToEnemy: 1,
        damageToCharacter: 0,
      }))

    test('бонус не превращает проигрыш в победу при большом отрыве', () =>
      assertDeepEqual(resolveAttack({ white: 1, black: 6, bonus: 1 }), {
        damageToEnemy: 0,
        damageToCharacter: 4,
      }))
  })

  suite('броски — успех и критический провал', () => {
    test('5 — успех', () => assertTrue(isSuccessRoll(5)))
    test('6 — успех', () => assertTrue(isSuccessRoll(6)))
    test('4 — неуспех', () => assertFalse(isSuccessRoll(4)))
    test('1 — критический провал', () => assertTrue(isCriticalFailureRoll(1)))
    test('2 — не провал', () => assertFalse(isCriticalFailureRoll(2)))
  })

  suite('контракты — мусорный вход бросает', () => {
    test('resolveAttack без аргументов — исключение', () => {
      assertThrows(() => resolveAttack(undefined as never))
    })
  })
})

report()
