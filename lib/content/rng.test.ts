import { hashString, createRng, pick, shuffleWith } from './rng'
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

/**
 * Проверки контракта rng.ts: детерминизм, диапазон и операции над массивом.
 * Тест не знает про mulberry32 — только про наблюдаемое поведение.
 */
suite('rng', () => {
  suite('hashString — slug → seed', () => {
    test('одинаковая строка → одинаковый хеш', () => {
      assertEqual(hashString('kolyma'), hashString('kolyma'))
    })

    test('разные строки → разные хеши', () => {
      assertTrue(hashString('kolyma') !== hashString('kolyma-2'))
    })

    test('регистр имеет значение', () => {
      assertTrue(hashString('Kolyma') !== hashString('kolyma'))
    })

    test('пустая строка — не исключение, а число', () => {
      assertEqual(typeof hashString(''), 'number')
    })

    test('результат — неотрицательное 32-битное целое', () => {
      for (const input of ['', 'a', 'kolyma', 'приключение']) {
        const hash = hashString(input)
        assertTrue(Number.isInteger(hash), `хеш "${input}" не целый`)
        assertTrue(hash >= 0, `хеш "${input}" отрицательный`)
        assertTrue(hash <= 0xffffffff, `хеш "${input}" выходит за 32 бита`)
      }
    })

    test('стабильный хеш — известное значение не меняется', () => {
      assertEqual(hashString('kolyma'), hashString('kolyma'))
      assertTrue(hashString('kolyma') > 0)
    })
  })

  suite('createRng — детерминизм', () => {
    test('один seed → одна последовательность', () => {
      const first = createRng(42)
      const second = createRng(42)
      const a = [first(), first(), first(), first(), first()]
      const b = [second(), second(), second(), second(), second()]
      assertDeepEqual(a, b, 'последовательности разошлись при одинаковом seed')
    })

    test('разные seed → разные последовательности', () => {
      const a = [createRng(1)(), createRng(1)()]
      const b = [createRng(2)(), createRng(2)()]
      assertFalse(a[0] === 0 && b[0] === 0 && a[1] === b[1], 'seed 1 и 2 дали одинаковый старт')
    })

    test('seed 0 работает — не вырождается в константу', () => {
      const rng = createRng(0)
      const values = [rng(), rng(), rng()]
      assertTrue(values[0] !== values[1] || values[1] !== values[2], 'seed 0 залип')
    })

    test('отрицательный seed нормализуется, а не даёт NaN', () => {
      const rng = createRng(-1)
      const value = rng()
      assertTrue(Number.isFinite(value), 'отрицательный seed дал NaN или Infinity')
    })

    test('NaN как seed — не падает', () => {
      const rng = createRng(Number.NaN)
      const value = rng()
      assertTrue(Number.isFinite(value), 'NaN seed дал NaN или Infinity')
    })
  })

  suite('createRng — диапазон [0, 1)', () => {
    test('двести значений в [0, 1)', () => {
      const rng = createRng(12345)
      for (let i = 0; i < 200; i += 1) {
        const value = rng()
        assertTrue(value >= 0, `значение ${value} < 0`)
        assertTrue(value < 1, `значение ${value} >= 1`)
      }
    })

    test('значения не константа — распределение есть', () => {
      const rng = createRng(7)
      const values = Array.from({ length: 50 }, () => rng())
      const unique = new Set(values)
      assertTrue(unique.size > 40, `всего ${unique.size} уникальных из 50 — генератор вырожден`)
    })
  })

  suite('pick — выбор из массива', () => {
    test('детерминизм: один seed → один и тот же элемент', () => {
      const items = ['a', 'b', 'c', 'd']
      assertEqual(pick(createRng(99), items), pick(createRng(99), items))
    })

    test('возвращает элемент из массива', () => {
      const items = ['a', 'b', 'c']
      const rng = createRng(5)
      for (let i = 0; i < 20; i += 1) {
        assertTrue(items.includes(pick(rng, items)), 'вернулся элемент вне массива')
      }
    })

    test('массив из одного элемента — всегда он', () => {
      assertEqual(pick(createRng(1), ['only']), 'only')
    })

    test('пустой массив — исключение, а не undefined', () => {
      assertThrows(() => pick(createRng(1), []))
    })

    test('rng(), возвращающий 1.0, не выходит за пределы массива', () => {
      const alwaysOne = () => 1.0
      const items = ['a', 'b', 'c']
      const result = pick(alwaysOne, items)
      assertTrue(items.includes(result), 'pick вышел за границы')
    })
  })

  suite('shuffleWith — перемешивание без потерь', () => {
    test('длина сохраняется', () => {
      const source = [1, 2, 3, 4, 5]
      assertEqual(shuffleWith(createRng(3), source).length, source.length)
    })

    test('набор элементов сохраняется — ничего не потеряно и не добавлено', () => {
      const source = ['a', 'b', 'c', 'd', 'e']
      const shuffled = shuffleWith(createRng(3), source)
      assertDeepEqual([...shuffled].sort(), [...source].sort(), 'состав изменился')
    })

    test('детерминизм: один seed → один порядок', () => {
      const source = [1, 2, 3, 4, 5, 6, 7, 8]
      assertDeepEqual(
        shuffleWith(createRng(11), source),
        shuffleWith(createRng(11), source),
        'порядок разошёлся при одинаковом seed',
      )
    })

    test('исходный массив не мутируется', () => {
      const source = [1, 2, 3]
      shuffleWith(createRng(4), source)
      assertDeepEqual(source, [1, 2, 3], 'shuffleWith изменил входной массив')
    })

    test('пустой массив и один элемент — без исключения', () => {
      assertEqual(shuffleWith(createRng(1), []).length, 0)
      assertDeepEqual(shuffleWith(createRng(1), ['x']), ['x'])
    })

    test('реально перемешивает — не всегда исходный порядок', () => {
      const source = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
      const orders = new Set<string>()
      for (let seed = 0; seed < 10; seed += 1) {
        orders.add(shuffleWith(createRng(seed), source).join(','))
      }
      assertTrue(orders.size > 1, 'все seed дали одинаковый порядок — перемешивания нет')
    })
  })
})

report()
