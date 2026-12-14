/**
 * Тесты `craftPlan.ts` — планирование крафта как отдельный расчёт.
 *
 * Секрет модуля (слайд 14): правило покрытия. Наружу — `CraftPlan
 * { consume, missing }`; как именно «Мусор» подменяет недостающее — дело
 * модуля. Тест фиксирует три обещания:
 *
 *   1. хватает ресурсов — `missing = 0`, в `consume` ровно столько карт;
 *   2. не хватает — `missing` честно считает дыру;
 *   3. «Мусор» закрывает дыру по одной карте за единицу недостачи.
 *
 * Функция чистая: без БД, без `Date`, без `Math.random`. Карты — литералы.
 */

import { planCraft, type HandCard, type Ingredient } from './craftPlan'
import { suite, test, assertEqual, assertDeepEqual, report } from '../test/runner'

const card = (id: string, resourceId: string | null): HandCard => ({ id, resourceId })

suite('craftPlan', () => {
  suite('полный набор — missing = 0', () => {
    test('один ингредиент, одна карта', () => {
      const hand = [card('c1', 'wood')]
      const ingredients: Ingredient[] = [{ resourceId: 'wood', quantity: 1 }]
      const plan = planCraft(hand, ingredients, null)

      assertEqual(plan.missing, 0)
      assertDeepEqual(plan.consume, ['c1'])
    })

    test('два ингредиента, три карты — все нужные в consume', () => {
      const hand = [card('c1', 'wood'), card('c2', 'stone'), card('c3', 'wood')]
      const ingredients: Ingredient[] = [
        { resourceId: 'wood', quantity: 2 },
        { resourceId: 'stone', quantity: 1 },
      ]
      const plan = planCraft(hand, ingredients, null)

      assertEqual(plan.missing, 0)
      assertEqual(plan.consume.length, 3)
      assertDeepEqual([...plan.consume].sort(), ['c1', 'c2', 'c3'])
    })

    test('лишние карты в руке не попадают в consume', () => {
      const hand = [card('c1', 'wood'), card('c2', 'wood'), card('c3', 'iron')]
      const ingredients: Ingredient[] = [{ resourceId: 'wood', quantity: 1 }]
      const plan = planCraft(hand, ingredients, null)

      assertEqual(plan.consume.length, 1)
      assertEqual(plan.missing, 0)
    })
  })

  suite('нехватка без «Мусора» — missing > 0', () => {
    test('одной карты не хватает — missing = 1', () => {
      const hand = [card('c1', 'wood')]
      const ingredients: Ingredient[] = [{ resourceId: 'wood', quantity: 2 }]
      const plan = planCraft(hand, ingredients, null)

      assertEqual(plan.missing, 1)
      assertDeepEqual(plan.consume, ['c1'])
    })

    test('ресурса вообще нет — missing равно всей потребности', () => {
      const plan = planCraft([], [{ resourceId: 'wood', quantity: 3 }], null)
      assertEqual(plan.missing, 3)
      assertDeepEqual(plan.consume, [])
    })

    test('нехватка по двум ингредиентам суммируется', () => {
      const hand = [card('c1', 'wood')]
      const ingredients: Ingredient[] = [
        { resourceId: 'wood', quantity: 2 },
        { resourceId: 'stone', quantity: 1 },
      ]
      const plan = planCraft(hand, ingredients, null)

      assertEqual(plan.missing, 2)
      assertDeepEqual(plan.consume, ['c1'])
    })
  })

  suite('«Мусор» закрывает дыру', () => {
    test('одна карта «Мусора» закрывает недостачу в 1', () => {
      const hand = [card('c1', 'wood'), card('j1', 'trash')]
      const ingredients: Ingredient[] = [{ resourceId: 'wood', quantity: 2 }]
      const plan = planCraft(hand, ingredients, 'trash')

      assertEqual(plan.missing, 0)
      assertDeepEqual([...plan.consume].sort(), ['c1', 'j1'])
    })

    test('«Мусора» не хватает — остаток уходит в missing', () => {
      const hand = [card('j1', 'trash')]
      const ingredients: Ingredient[] = [{ resourceId: 'wood', quantity: 3 }]
      const plan = planCraft(hand, ingredients, 'trash')

      assertEqual(plan.missing, 2)
      assertDeepEqual(plan.consume, ['j1'])
    })

    test('«Мусор» не тратится, если дыры нет', () => {
      const hand = [card('c1', 'wood'), card('j1', 'trash')]
      const ingredients: Ingredient[] = [{ resourceId: 'wood', quantity: 1 }]
      const plan = planCraft(hand, ingredients, 'trash')

      assertEqual(plan.missing, 0)
      assertDeepEqual(plan.consume, ['c1'], '«Мусор» израсходован без нужды')
    })

    test('«Мусор» с jokerResourceId = null не используется', () => {
      const hand = [card('c1', 'wood'), card('j1', 'trash')]
      const ingredients: Ingredient[] = [{ resourceId: 'wood', quantity: 2 }]
      const plan = planCraft(hand, ingredients, null)

      assertEqual(plan.missing, 1)
      assertDeepEqual(plan.consume, ['c1'])
    })
  })

  suite('крайние случаи — не падает', () => {
    test('пустая рука и пустые ингредиенты — пустой план', () => {
      const plan = planCraft([], [], null)
      assertEqual(plan.missing, 0)
      assertDeepEqual(plan.consume, [])
    })

    test('карта с resourceId = null игнорируется как ресурс', () => {
      const hand = [card('c1', null)]
      const plan = planCraft(hand, [{ resourceId: 'wood', quantity: 1 }], null)

      assertEqual(plan.missing, 1)
      assertDeepEqual(plan.consume, [])
    })

    test('ингредиент с quantity = 0 не требует карт', () => {
      const hand = [card('c1', 'wood')]
      const plan = planCraft(hand, [{ resourceId: 'wood', quantity: 0 }], null)

      assertEqual(plan.missing, 0)
      assertDeepEqual(plan.consume, [])
    })

    test('одна карта не используется дважды', () => {
      const hand = [card('c1', 'wood')]
      const ingredients: Ingredient[] = [
        { resourceId: 'wood', quantity: 1 },
        { resourceId: 'wood', quantity: 1 },
      ]
      const plan = planCraft(hand, ingredients, null)

      assertEqual(plan.missing, 1)
      assertDeepEqual(plan.consume, ['c1'], 'карта ушла в два ингредиента')
    })
  })
})

report()
