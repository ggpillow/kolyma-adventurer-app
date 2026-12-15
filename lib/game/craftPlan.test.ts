import { planCraft, type HandCard, type Ingredient } from './craftPlan'
import { suite, test, assertEqual, assertDeepEqual, assertTrue, report } from '../test/runner'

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

    test('порядок consume — по порядку карт в руке', () => {
      const hand = [card('c3', 'wood'), card('c1', 'wood'), card('c2', 'wood')]
      const ingredients: Ingredient[] = [{ resourceId: 'wood', quantity: 2 }]
      const plan = planCraft(hand, ingredients, null)

      assertDeepEqual(plan.consume, ['c3', 'c1'])
    })

    test('порядок consume — по порядку ингредиентов', () => {
      const hand = [card('c1', 'wood'), card('c2', 'stone')]
      const ingredients: Ingredient[] = [
        { resourceId: 'stone', quantity: 1 },
        { resourceId: 'wood', quantity: 1 },
      ]
      const plan = planCraft(hand, ingredients, null)

      assertDeepEqual(plan.consume, ['c2', 'c1'])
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

    test('несколько «Мусора» — берётся ровно столько, сколько нужно', () => {
      const hand = [card('j1', 'trash'), card('j2', 'trash'), card('j3', 'trash')]
      const ingredients: Ingredient[] = [{ resourceId: 'wood', quantity: 2 }]
      const plan = planCraft(hand, ingredients, 'trash')

      assertEqual(plan.missing, 0)
      assertDeepEqual(plan.consume, ['j1', 'j2'])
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

  suite('jokerResourceId совпадает с реальным ресурсом — фиксируем поведение', () => {
    test('если карт хватает, джокер не трогается', () => {
      const hand = [card('c1', 'wood')]
      const ingredients: Ingredient[] = [{ resourceId: 'wood', quantity: 1 }]
      const plan = planCraft(hand, ingredients, 'wood')

      assertEqual(plan.missing, 0)
      assertDeepEqual(plan.consume, ['c1'])
    })

    test('при дефиците по одному ресурсу остаток другого уходит как джокер', () => {
      const hand = [card('c1', 'wood'), card('c2', 'wood')]
      const ingredients: Ingredient[] = [
        { resourceId: 'wood', quantity: 1 },
        { resourceId: 'stone', quantity: 2 },
      ]
      const plan = planCraft(hand, ingredients, 'wood')

      assertEqual(plan.missing, 1)
      assertDeepEqual(plan.consume, ['c1', 'c2'])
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

    test('карта с пустым resourceId тоже игнорируется', () => {
      const hand = [card('c1', '')]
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

    test('ингредиент с отрицательным quantity не ломает результат', () => {
      const hand = [card('c1', 'wood'), card('c2', 'wood')]
      const plan = planCraft(hand, [{ resourceId: 'wood', quantity: -1 }], null)

      assertEqual(plan.missing, 0)
      assertDeepEqual(plan.consume, [], 'отрицательное количество не забирает карты')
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

    test('один вход не мутируется при расчёте', () => {
      const hand = [card('c1', 'wood')]
      const ingredients: Ingredient[] = [{ resourceId: 'wood', quantity: 2 }]
      const handCopy = JSON.parse(JSON.stringify(hand))
      const ingredientsCopy = JSON.parse(JSON.stringify(ingredients))

      planCraft(hand, ingredients, 'trash')

      assertDeepEqual(hand, handCopy)
      assertDeepEqual(ingredients, ingredientsCopy)
    })
  })
})

report()
