import {
  findFirstEmptyIndex,
  emptyHeroMessage,
  playerName,
  buildPlayersPayload,
  type Slot,
} from './wizardRules'
import { suite, test, assertEqual, assertDeepEqual, report } from '@/lib/test/runner'

const slot = (id: number, name: string, heroId: string | null): Slot => ({ id, name, heroId })

suite('wizardRules', () => {
  suite('findFirstEmptyIndex', () => {
    test('первый слот без героя', () => {
      const slots = [slot(1, 'Аня', 'convict'), slot(2, '', null)]
      assertEqual(findFirstEmptyIndex(slots), 1)
    })

    test('все выбраны — -1', () => {
      assertEqual(findFirstEmptyIndex([slot(1, 'Аня', 'convict')]), -1)
    })
  })

  suite('playerName', () => {
    test('первый слот с именем — оно и берётся', () => {
      assertEqual(playerName(slot(1, 'Аня', null), 0, 'Аня'), 'Аня')
    })

    test('первый слот — имя из myName, slot.name игнорируется', () => {
      assertEqual(playerName(slot(1, 'Другое', null), 0, 'Аня'), 'Аня')
    })

    test('первый слот без имени — «Игрок 1»', () => {
      assertEqual(playerName(slot(1, '', null), 0, '  '), 'Игрок 1')
    })

    test('myName не строка — не падает, даёт «Игрок 1»', () => {
      assertEqual(playerName(slot(1, '', null), 0, undefined as never), 'Игрок 1')
    })

    test('второй слот без имени — «Игрок 2»', () => {
      assertEqual(playerName(slot(2, '', null), 1, 'Аня'), 'Игрок 2')
    })

    test('slot.name не строка — не падает, даёт «Игрок 2»', () => {
      const broken = { id: 2, name: undefined as never, heroId: null }
      assertEqual(playerName(broken, 1, 'Аня'), 'Игрок 2')
    })
  })

  suite('buildPlayersPayload', () => {
    test('структура совпадает с ожиданием сервера', () => {
      const slots = [slot(1, 'Аня', 'convict'), slot(2, '', 'fisher')]
      assertDeepEqual(buildPlayersPayload(slots, 'Аня'), {
        players: [
          { name: 'Аня', heroId: 'convict' },
          { name: 'Игрок 2', heroId: 'fisher' },
        ],
      })
    })
  })

  suite('emptyHeroMessage', () => {
    test('0 — «себе», остальные — по номеру', () => {
      assertEqual(emptyHeroMessage(0), 'Сначала выберите героя себе')
      assertEqual(emptyHeroMessage(2), 'Выберите героя для игрока 3')
    })
  })
})

report()
