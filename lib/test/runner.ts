/**
 * Минимальный раннер тестов: имена, группировка, счётчик, выход по флагу.
 * Зависимостей нет — запускается через `npx tsx`, работает без БД и Next.
 *
 * Почему не vitest: на MVP нужен один тест на правило и понятный вывод
 * при падении. Внешний раннер добавил бы 200 МБ node_modules ради того же.
 * Переход на vitest — при появлении моков и снапшотов (см. REVIEW.md, R-03).
 */

type TestFn = () => void

let passed = 0
let failed = 0
const failures: string[] = []
let currentSuite = ''

/** Группа тестов — имя попадает в каждый вывод: `rules > лимит игроков` */
export function suite(name: string, body: () => void): void {
  const previous = currentSuite
  currentSuite = previous ? `${previous} > ${name}` : name
  body()
  currentSuite = previous
}

/** Один тест = одно поведение. Имя — утверждение, а не «тест 1» */
export function test(name: string, body: TestFn): void {
  const fullName = currentSuite ? `${currentSuite} > ${name}` : name

  try {
    body()
    passed += 1
    console.log(`  ok   ${fullName}`)
  } catch (error) {
    failed += 1
    const message = error instanceof Error ? error.message : String(error)
    failures.push(`${fullName}\n       ${message}`)
    console.log(`  FAIL ${fullName}`)
  }
}

export function assertEqual<T>(actual: T, expected: T, hint?: string): void {
  if (actual !== expected) {
    throw new Error(
      `${hint ?? 'значения не совпали'}: ожидалось ${String(expected)}, получено ${String(actual)}`,
    )
  }
}

export function assertTrue(value: boolean, hint = 'ожидалось true'): void {
  if (value !== true) throw new Error(hint)
}

export function assertFalse(value: boolean, hint = 'ожидалось false'): void {
  if (value !== false) throw new Error(hint)
}

export function assertDeepEqual(actual: unknown, expected: unknown, hint?: string): void {
  const a = JSON.stringify(actual)
  const e = JSON.stringify(expected)
  if (a !== e) {
    throw new Error(
      `${hint ?? 'структуры не совпали'}:\n       ожидалось ${e}\n       получено  ${a}`,
    )
  }
}

export function assertThrows(body: TestFn, hint = 'ожидалось исключение'): void {
  try {
    body()
  } catch {
    return
  }
  throw new Error(hint)
}

/** Вызывать в конце каждого файла. Ненулевой exit → CI красный */
export function report(): void {
  console.log('')

  if (failed > 0) {
    console.log(`Провалено ${failed}:`)
    for (const failure of failures) console.log(`  - ${failure}`)
    console.log('')
    console.log(`Итого: ${passed} прошло, ${failed} упало`)
    process.exit(1)
  }

  console.log(`Итого: ${passed} прошло, 0 упало`)
}
