import { equal, match, throws } from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

import {
  assertDeepEqual,
  assertEqual,
  assertFalse,
  assertRejects,
  assertThrows,
  assertTrue,
  report,
  suite,
  test,
} from './runner'

interface Scenario {
  name: string
  expectedExitCode: 0 | 1
  expectedOutput: RegExp
  register: () => void
}

const SCENARIO_TIMEOUT_MS = 10_000
const SCENARIO_ARGUMENT = '--scenario'

const SUCCESS_SUMMARY = /1 прошло, 0 упало, 1 всего/
const FAILURE_SUMMARY = /0 прошло, 1 упало, 1 всего/

const scenarios: Scenario[] = [
  {
    name: 'Успешный синхронный тест',
    expectedExitCode: 0,
    expectedOutput: SUCCESS_SUMMARY,
    register: () => {
      test('Сложение чисел', () => {
        assertEqual(2 + 2, 4)
      })
    },
  },
  {
    name: 'Обнаружение синхронной ошибки',
    expectedExitCode: 1,
    expectedOutput: FAILURE_SUMMARY,
    register: () => {
      test('Неверный результат сложения', () => {
        assertEqual(2 + 2, 5)
      })
    },
  },
  {
    name: 'Успешный асинхронный тест',
    expectedExitCode: 0,
    expectedOutput: SUCCESS_SUMMARY,
    register: () => {
      test('Получение асинхронного результата', async () => {
        const result = await Promise.resolve(42)

        assertEqual(result, 42)
      })
    },
  },
  {
    name: 'Обнаружение асинхронной ошибки',
    expectedExitCode: 1,
    expectedOutput: FAILURE_SUMMARY,
    register: () => {
      test('Ошибка после ожидания', async () => {
        await new Promise<void>((resolve) => setTimeout(resolve, 20))

        assertTrue(false)
      })
    },
  },
  {
    name: 'Сравнение объектов с разным порядком свойств',
    expectedExitCode: 0,
    expectedOutput: SUCCESS_SUMMARY,
    register: () => {
      test('Порядок свойств не влияет на результат', () => {
        assertDeepEqual({ name: 'Анна', heroId: 'convict' }, { heroId: 'convict', name: 'Анна' })
      })
    },
  },
  {
    name: 'Обнаружение различий между объектами',
    expectedExitCode: 1,
    expectedOutput: FAILURE_SUMMARY,
    register: () => {
      test('Различающиеся значения свойств', () => {
        assertDeepEqual({ players: 4 }, { players: 5 })
      })
    },
  },
  {
    name: 'Различение отсутствующего свойства и undefined',
    expectedExitCode: 1,
    expectedOutput: FAILURE_SUMMARY,
    register: () => {
      test('Отсутствующее свойство не равно undefined', () => {
        assertDeepEqual({ heroId: undefined }, {})
      })
    },
  },
  {
    name: 'Обработка ожидаемого исключения',
    expectedExitCode: 0,
    expectedOutput: SUCCESS_SUMMARY,
    register: () => {
      test('Синхронное исключение', () => {
        assertThrows(() => {
          throw new Error('Ошибка валидации')
        })
      })
    },
  },
  {
    name: 'Обнаружение отсутствующего исключения',
    expectedExitCode: 1,
    expectedOutput: FAILURE_SUMMARY,
    register: () => {
      test('Функция не выбросила исключение', () => {
        assertThrows(() => 42)
      })
    },
  },
  {
    name: 'Обработка отклонённого Promise',
    expectedExitCode: 0,
    expectedOutput: SUCCESS_SUMMARY,
    register: () => {
      test('Асинхронное исключение', async () => {
        await assertRejects(() => Promise.reject(new Error('Ошибка сети')))
      })
    },
  },
  {
    name: 'Обнаружение неожиданно успешного Promise',
    expectedExitCode: 1,
    expectedOutput: FAILURE_SUMMARY,
    register: () => {
      test('Promise не был отклонён', async () => {
        await assertRejects(() => Promise.resolve(42))
      })
    },
  },
  {
    name: 'Обнаружение пустого набора тестов',
    expectedExitCode: 1,
    expectedOutput: /не зарегистрировано ни одного теста/i,
    register: () => {},
  },
  {
    name: 'Продолжение выполнения после ошибки',
    expectedExitCode: 1,
    expectedOutput: /2 прошло, 1 упало, 3 всего/,
    register: () => {
      test('Первый успешный тест', () => {
        assertTrue(true)
      })

      test('Намеренная ошибка', () => {
        assertFalse(true)
      })

      test('Последний успешный тест', () => {
        assertEqual(10, 10)
      })
    },
  },
  {
    name: 'Вложенные группы тестов',
    expectedExitCode: 0,
    expectedOutput: /Игра > Лобби > Лимит игроков/,
    register: () => {
      suite('Игра', () => {
        suite('Лобби', () => {
          test('Лимит игроков', () => {
            assertEqual(5, 5)
          })
        })
      })
    },
  },
  {
    name: 'Восстановление группы после исключения',
    expectedExitCode: 0,
    expectedOutput: /OK\s+Проверка после исключения/,
    register: () => {
      throws(() => {
        suite('Прерванная группа', () => {
          throw new Error('Ошибка регистрации')
        })
      }, /Ошибка регистрации/)

      test('Проверка после исключения', () => {
        assertTrue(true)
      })
    },
  },
]

function runScenario(index: number, scenario: Scenario): void {
  const scriptPath = process.argv[1]

  if (!scriptPath) {
    throw new Error('Не удалось определить путь к тестовому файлу')
  }

  const result = spawnSync(
    process.execPath,
    ['--import', 'tsx', scriptPath, SCENARIO_ARGUMENT, String(index)],
    {
      encoding: 'utf8',
      timeout: SCENARIO_TIMEOUT_MS,
      windowsHide: true,
    },
  )

  if (result.error) {
    throw result.error
  }

  const output = `${result.stdout}\n${result.stderr}`

  equal(
    result.status,
    scenario.expectedExitCode,
    `${scenario.name}: неверный код завершения\n${output}`,
  )

  match(
    output,
    scenario.expectedOutput,
    `${scenario.name}: неожиданный результат выполнения\n${output}`,
  )
}

function verifyRunner(): void {
  let failed = 0

  for (const [index, scenario] of scenarios.entries()) {
    try {
      runScenario(index, scenario)

      console.log(`  OK    ${scenario.name}`)
    } catch (error) {
      failed += 1

      console.error(`  FAIL  ${scenario.name}`)
      console.error(error instanceof Error ? error.message : String(error))
    }
  }

  const passed = scenarios.length - failed

  console.log(`\nИтого: ${passed} прошло, ${failed} упало, ${scenarios.length} всего`)

  if (failed > 0) {
    process.exitCode = 1
  }
}

async function main(): Promise<void> {
  const scenarioPosition = process.argv.indexOf(SCENARIO_ARGUMENT)

  if (scenarioPosition === -1) {
    verifyRunner()
    return
  }

  const index = Number(process.argv[scenarioPosition + 1])
  const scenario = scenarios[index]

  if (!scenario) {
    throw new Error(`Неизвестный сценарий: ${index}`)
  }

  scenario.register()

  await report()
}

main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
