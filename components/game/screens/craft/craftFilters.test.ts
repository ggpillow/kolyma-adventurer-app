import {
  knownRecipes,
  hiddenRecipes,
  recipeProgressLabel,
  toggleSelection,
  MAX_INGREDIENTS,
  type CraftRow,
} from './craftFilters'
import { suite, test, assertEqual, assertDeepEqual, report } from '@/lib/test/runner'

const row = (key: string, discoveredBy: string | null): CraftRow => ({
  key,
  name: key,
  effect: '',
  ingredients: [],
  discoveredBy,
})

suite('craftFilters', () => {
  suite('knownRecipes и hiddenRecipes', () => {
    test('пустой вход — пустые массивы', () => {
      assertDeepEqual(knownRecipes(null), [])
      assertDeepEqual(hiddenRecipes(null), [])
    })

    test('делятся по discoveredBy', () => {
      const rows = {
        recipes: [row('a', 'Аня'), row('b', null), row('c', 'Боря')],
        total: 3,
        open: false,
      }
      assertDeepEqual(
        knownRecipes(rows).map((r) => r.key),
        ['a', 'c'],
      )
      assertDeepEqual(
        hiddenRecipes(rows).map((r) => r.key),
        ['b'],
      )
    })
  })

  suite('recipeProgressLabel', () => {
    test('«1 из 16» при total = 16', () => {
      assertEqual(
        recipeProgressLabel({ recipes: [row('a', 'Аня')], total: 16, open: false }),
        '1 из 16',
      )
    })

    test('null — «0 из 16» (дефолт)', () => {
      assertEqual(recipeProgressLabel(null), '0 из 16')
    })

    test('rows без total — дефолт 16', () => {
      assertEqual(
        recipeProgressLabel({ recipes: [row('a', 'Аня')], total: undefined as never, open: false }),
        '1 из 16',
      )
    })
  })

  suite('toggleSelection', () => {
    test('добавляет новый ключ', () => {
      assertDeepEqual(toggleSelection([], 'wood'), ['wood'])
    })

    test('убирает существующий', () => {
      assertDeepEqual(toggleSelection(['wood', 'stone'], 'wood'), ['stone'])
    })

    test('не превышает лимит', () => {
      const full = Array.from({ length: MAX_INGREDIENTS }, (_, i) => `r${i}`)
      assertDeepEqual(toggleSelection(full, 'extra'), full)
    })

    test('входной массив не мутируется', () => {
      const source = ['wood']
      toggleSelection(source, 'stone')
      assertDeepEqual(source, ['wood'], 'входной массив изменён')
    })
  })
})

report()
