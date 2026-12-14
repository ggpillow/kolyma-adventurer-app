/**
 * Тесты `tableRules` — правила диспетчера экранов.
 *
 * Секрет модуля: онбординг показывается только «в начале и не в лобби».
 * Тест фиксирует это без рендера и без socket.
 */

import {
  shouldShowOnboarding,
  tabKeyForScreen,
  SCREEN_BY_TAB,
  PHASE_LABELS,
  statusMessage,
  type Screen,
} from './tableRules'
import { suite, test, assertEqual, assertTrue, assertFalse, report } from '@/lib/test/runner'

suite('tableRules', () => {
  suite('shouldShowOnboarding — когда показывать вступление', () => {
    test('лобби выключает онбординг', () => {
      assertFalse(shouldShowOnboarding({ lobby: true, currentParagraphNo: null, intro: 'prep' }))
    })

    test('уже в приключении — онбординг не нужен', () => {
      assertFalse(shouldShowOnboarding({ lobby: false, currentParagraphNo: 5, intro: 'prep' }))
    })

    test('лобби нет, абзаца нет, intro=prep — показать', () => {
      assertTrue(shouldShowOnboarding({ lobby: false, currentParagraphNo: null, intro: 'prep' }))
    })

    test('intro=done — не показывать', () => {
      assertFalse(shouldShowOnboarding({ lobby: false, currentParagraphNo: null, intro: 'done' }))
    })

    test('середина онбординга — map и epigraph тоже показываются', () => {
      assertTrue(shouldShowOnboarding({ lobby: false, currentParagraphNo: null, intro: 'map' }))
      assertTrue(
        shouldShowOnboarding({ lobby: false, currentParagraphNo: null, intro: 'epigraph' }),
      )
    })

    test('абзац 0 — это не null, онбординг скрыт', () => {
      assertFalse(shouldShowOnboarding({ lobby: false, currentParagraphNo: 0, intro: 'prep' }))
    })
  })

  suite('tabKeyForScreen — обратный поиск', () => {
    test('каждый экран находит свой таб', () => {
      const screens: Screen[] = ['play', 'craft', 'character', 'party', 'legends', 'combat']
      for (const screen of screens) {
        const key = tabKeyForScreen(screen)
        assertEqual(SCREEN_BY_TAB[key], screen, `экран ${screen} не нашёл обратный ключ`)
      }
    })

    test('табов ровно шесть — один на экран', () => {
      assertEqual(Object.keys(SCREEN_BY_TAB).length, 6)
    })
  })

  suite('statusMessage — сообщение по статусу', () => {
    test('offline — «Сервер не отвечает»', () => {
      assertEqual(statusMessage('offline'), 'Сервер не отвечает')
    })

    test('polling — не пустая строка', () => {
      assertTrue(statusMessage('polling').length > 0)
    })

    test('connecting — не пустая строка', () => {
      assertTrue(statusMessage('connecting').length > 0)
    })

    test('неизвестный статус — не падает, возвращает строку', () => {
      assertEqual(typeof statusMessage('что-то новое'), 'string')
    })
  })

  suite('PHASE_LABELS — подписи фаз', () => {
    test('три фазы описаны', () => {
      assertEqual(Object.keys(PHASE_LABELS).length, 3)
    })

    test('каждая подпись — не пустая строка', () => {
      for (const label of Object.values(PHASE_LABELS)) {
        assertTrue(label.length > 0, 'пустая подпись фазы')
      }
    })
  })
})

report()
