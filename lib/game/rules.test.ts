import {
  ACTIONS_PER_TURN,
  BACKPACK_BONUS,
  MAX_PLAYERS_PER_SESSION,
  MAX_TRAUMAS,
  carryingCapacity,
  clampEnergy,
  clampHealth,
  enemyDeckFor,
  enemyHealth,
  isCriticalFailureRoll,
  isEliminated,
  isExhausted,
  isSuccessRoll,
  namelessHealth,
  resolveAttack,
  tileColorFor,
} from './rules'
import {
  assertDeepEqual,
  assertEqual,
  assertFalse,
  assertTrue,
  report,
  suite,
  test,
} from '../test/runner'

suite('rules', () => {
  suite('Игровые константы', () => {
    test('MAX_TRAUMAS — три травмы до выбывания', () => {
      assertEqual(MAX_TRAUMAS, 3)
    })

    test('ACTIONS_PER_TURN — два действия за ход', () => {
      assertEqual(ACTIONS_PER_TURN, 2)
    })

    test('BACKPACK_BONUS — рюкзак добавляет три места', () => {
      assertEqual(BACKPACK_BONUS, 3)
    })

    test('MAX_PLAYERS_PER_SESSION — за столом не больше пяти', () => {
      assertEqual(MAX_PLAYERS_PER_SESSION, 5)
    })
  })

  suite('tileColorFor — цвет тайла по числу привалов', () => {
    const cases: Array<[number, string]> = [
      [-1, 'GREEN'],
      [0, 'GREEN'],
      [1, 'YELLOW'],
      [2, 'ORANGE'],
      [3, 'RED'],
      [10, 'RED'],
    ]

    for (const [campsites, expected] of cases) {
      test(`${campsites} привалов → ${expected}`, () => {
        assertEqual(tileColorFor(campsites), expected)
      })
    }
  })

  suite('enemyDeckFor — колода врагов по цвету', () => {
    const cases: Array<[string, string]> = [
      ['GREEN', 'WEAK'],
      ['YELLOW', 'WEAK'],
      ['ORANGE', 'DANGEROUS'],
      ['RED', 'DANGEROUS'],
    ]

    for (const [color, expected] of cases) {
      test(`${color} → ${expected}`, () => {
        assertEqual(enemyDeckFor(color as never), expected)
      })
    }
  })

  suite('enemyHealth — здоровье обычного врага', () => {
    const cases: Array<[number, number, number]> = [
      [2, 3, 6],
      [5, 1, 5],
      [1, 0, 0],
      [4, 5, 20],
    ]

    for (const [perPlayer, players, expected] of cases) {
      test(`${perPlayer} HP × ${players} игроков = ${expected}`, () => {
        assertEqual(enemyHealth(perPlayer, players), expected)
      })
    }
  })

  suite('namelessHealth — здоровье незваного', () => {
    const cases: Array<[number, number, number]> = [
      [4, 3, 12],
      [1, 1, 1],
      [7, 5, 35],
    ]

    for (const [lowest, players, expected] of cases) {
      test(`${lowest} HP слабейшего × ${players} игроков = ${expected}`, () => {
        assertEqual(namelessHealth(lowest, players), expected)
      })
    }
  })

  suite('carryingCapacity — рюкзак даёт +3', () => {
    const cases: Array<[number, boolean, number]> = [
      [5, false, 5],
      [5, true, 8],
      [0, false, 0],
      [0, true, 3],
      [10, true, 13],
    ]

    for (const [base, backpack, expected] of cases) {
      test(`${base} базовых, рюкзак ${backpack ? 'есть' : 'нет'} → ${expected}`, () => {
        assertEqual(carryingCapacity(base, backpack), expected)
      })
    }
  })

  suite('isExhausted — энергия закончилась', () => {
    test('энергия 1 — не истощён', () => {
      assertFalse(isExhausted(1))
    })

    test('энергия 0 — истощён', () => {
      assertTrue(isExhausted(0))
    })

    test('энергия -1 — истощён', () => {
      assertTrue(isExhausted(-1))
    })
  })

  suite('isEliminated — выбывание по здоровью или травмам', () => {
    const cases: Array<[number, number, boolean]> = [
      [5, 0, false],
      [1, 2, false],
      [0, 0, true],
      [-1, 0, true],
      [5, 3, true],
      [5, 5, true],
      [0, 3, true],
      [0, 5, true],
    ]

    for (const [health, traumas, expected] of cases) {
      test(`health=${health}, traumas=${traumas} → ${expected ? 'выбыл' : 'в игре'}`, () => {
        assertEqual(isEliminated(health, traumas), expected)
      })
    }
  })

  suite('clampHealth — ограничение здоровья', () => {
    test('ниже нуля поднимается до 0', () => {
      assertEqual(clampHealth(-5, 10), 0)
    })

    test('выше максимума срезается', () => {
      assertEqual(clampHealth(15, 10), 10)
    })

    test('внутри диапазона не изменяется', () => {
      assertEqual(clampHealth(7, 10), 7)
    })

    test('ровно 0 остаётся 0', () => {
      assertEqual(clampHealth(0, 10), 0)
    })

    test('ровно максимум остаётся максимумом', () => {
      assertEqual(clampHealth(10, 10), 10)
    })

    test('максимум 0 — всё срезается в 0', () => {
      assertEqual(clampHealth(5, 0), 0)
    })
  })

  suite('clampEnergy — ограничение энергии', () => {
    test('ниже нуля поднимается до 0', () => {
      assertEqual(clampEnergy(-2, 8), 0)
    })

    test('выше максимума срезается', () => {
      assertEqual(clampEnergy(20, 8), 8)
    })

    test('внутри диапазона не изменяется', () => {
      assertEqual(clampEnergy(4, 8), 4)
    })

    test('ровно максимум остаётся максимумом', () => {
      assertEqual(clampEnergy(8, 8), 8)
    })
  })

  suite('resolveAttack — белый кубик против чёрного', () => {
    test('белый больше — урон врагу', () => {
      assertDeepEqual(resolveAttack({ white: 6, black: 2 }), {
        damageToEnemy: 4,
        damageToCharacter: 0,
      })
    })

    test('чёрный больше — урон игроку', () => {
      assertDeepEqual(resolveAttack({ white: 2, black: 6 }), {
        damageToEnemy: 0,
        damageToCharacter: 4,
      })
    })

    test('равные значения — никто не получает урона', () => {
      assertDeepEqual(resolveAttack({ white: 4, black: 4 }), {
        damageToEnemy: 0,
        damageToCharacter: 0,
      })
    })

    test('бонус может превратить проигрыш в победу', () => {
      assertDeepEqual(resolveAttack({ white: 2, black: 4, bonus: 3 }), {
        damageToEnemy: 1,
        damageToCharacter: 0,
      })
    })

    test('бонус приводит к равенству — никто не получает урона', () => {
      assertDeepEqual(resolveAttack({ white: 2, black: 4, bonus: 2 }), {
        damageToEnemy: 0,
        damageToCharacter: 0,
      })
    })

    test('бонус недостаточен при большом отрыве', () => {
      assertDeepEqual(resolveAttack({ white: 1, black: 6, bonus: 1 }), {
        damageToEnemy: 0,
        damageToCharacter: 4,
      })
    })

    test('бонус 0 совпадает с отсутствием бонуса', () => {
      assertDeepEqual(
        resolveAttack({ white: 3, black: 5, bonus: 0 }),
        resolveAttack({ white: 3, black: 5 }),
      )
    })
  })

  suite('броски — успех и критический провал', () => {
    test('5 — успех', () => {
      assertTrue(isSuccessRoll(5))
    })

    test('6 — успех', () => {
      assertTrue(isSuccessRoll(6))
    })

    test('4 — неуспех', () => {
      assertFalse(isSuccessRoll(4))
    })

    test('1 — критический провал', () => {
      assertTrue(isCriticalFailureRoll(1))
    })

    test('2 — не провал', () => {
      assertFalse(isCriticalFailureRoll(2))
    })

    test('6 — не критический провал', () => {
      assertFalse(isCriticalFailureRoll(6))
    })
  })
})

report().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
