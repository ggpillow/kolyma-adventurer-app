import { deepStrictEqual, rejects, throws } from 'node:assert/strict'

type TestFn = () => void | Promise<void>

interface TestCase {
  name: string
  body: TestFn
}

interface TestFailure {
  name: string
  message: string
}

const tests: TestCase[] = []

let currentSuite = ''
let reportStarted = false

function buildTestName(name: string): string {
  return currentSuite ? `${currentSuite} > ${name}` : name
}

function formatError(error: unknown): string {
  return error instanceof Error ? (error.stack ?? error.message) : String(error)
}

export function suite(name: string, body: () => void): void {
  const previous = currentSuite

  currentSuite = buildTestName(name)

  try {
    body()
  } finally {
    currentSuite = previous
  }
}

export function test(name: string, body: TestFn): void {
  if (reportStarted) {
    throw new Error('Нельзя регистрировать тесты после запуска отчёта')
  }

  tests.push({
    name: buildTestName(name),
    body,
  })
}

export function assertEqual<T>(actual: T, expected: T, hint?: string): void {
  if (actual !== expected) {
    throw new Error(
      `${hint ?? 'Значения не совпали'}: ожидалось ${String(expected)}, получено ${String(actual)}`,
    )
  }
}

export function assertTrue(value: boolean, hint = 'Ожидалось true'): void {
  if (value !== true) {
    throw new Error(hint)
  }
}

export function assertFalse(value: boolean, hint = 'Ожидалось false'): void {
  if (value !== false) {
    throw new Error(hint)
  }
}

export function assertDeepEqual(actual: unknown, expected: unknown, hint?: string): void {
  deepStrictEqual(actual, expected, hint)
}

export function assertThrows(body: () => unknown, hint = 'Ожидалось исключение'): void {
  throws(body, hint)
}

export async function assertRejects(
  body: () => Promise<unknown>,
  hint = 'Ожидалось отклонение Promise',
): Promise<void> {
  await rejects(body, hint)
}

async function runTest(testCase: TestCase): Promise<TestFailure | null> {
  try {
    await testCase.body()

    console.log(`  OK    ${testCase.name}`)

    return null
  } catch (error) {
    console.log(`  FAIL  ${testCase.name}`)

    return {
      name: testCase.name,
      message: formatError(error),
    }
  }
}

function printFailures(failures: TestFailure[]): void {
  console.log(`\nПровалено тестов: ${failures.length}`)

  for (const failure of failures) {
    console.log(`\n  ${failure.name}`)
    console.log(`  ${failure.message}`)
  }
}

function printSummary(total: number, failed: number): void {
  const passed = total - failed

  console.log(`\nИтого: ${passed} прошло, ${failed} упало, ${total} всего`)
}

export async function report(): Promise<void> {
  if (reportStarted) {
    throw new Error('Отчёт о тестировании уже запущен')
  }

  reportStarted = true

  if (tests.length === 0) {
    console.error('Ошибка: не зарегистрировано ни одного теста')
    process.exitCode = 1
    return
  }

  const failures: TestFailure[] = []

  for (const testCase of tests) {
    const failure = await runTest(testCase)

    if (failure) {
      failures.push(failure)
    }
  }

  if (failures.length > 0) {
    printFailures(failures)
    process.exitCode = 1
  }

  printSummary(tests.length, failures.length)
}
