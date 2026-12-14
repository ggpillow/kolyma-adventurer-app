import { collectSeats } from './seats'
import { assertDeepEqual, report, suite, test } from '../test/runner'

suite('seats', () => {
  suite('Массив участников', () => {
    test('Сохраняет имена и идентификаторы героев', () => {
      const seats = collectSeats({
        players: [
          { name: 'Анна', heroId: 'convict' },
          { name: 'Иван', heroId: 'policeman' },
        ],
      })

      assertDeepEqual(seats, [
        { name: 'Анна', heroId: 'convict' },
        { name: 'Иван', heroId: 'policeman' },
      ])
    })

    test('Поддерживает массив participants', () => {
      const seats = collectSeats({
        participants: [{ name: 'Анна', heroId: 'convict' }],
      })

      assertDeepEqual(seats, [{ name: 'Анна', heroId: 'convict' }])
    })

    test('Пустой массив возвращает пустой список мест', () => {
      assertDeepEqual(collectSeats({ players: [] }), [])
    })

    test('При отсутствии имени нумерует игроков по порядку', () => {
      const seats = collectSeats({
        players: [{ heroId: 'convict' }, { heroId: 'policeman' }],
      })

      assertDeepEqual(seats, [
        { name: 'Игрок 1', heroId: 'convict' },
        { name: 'Игрок 2', heroId: 'policeman' },
      ])
    })

    test('Сохраняет место без выбранного героя', () => {
      const seats = collectSeats({
        players: [{ name: 'Анна' }],
      })

      assertDeepEqual(seats, [{ name: 'Анна', heroId: null }])
    })

    test('Поддерживает альтернативные поля characterId и hero', () => {
      const seats = collectSeats({
        players: [{ characterId: 'convict' }, { hero: 'policeman' }],
      })

      assertDeepEqual(seats, [
        { name: 'Игрок 1', heroId: 'convict' },
        { name: 'Игрок 2', heroId: 'policeman' },
      ])
    })
  })

  suite('Одиночный участник', () => {
    test('Создаёт одно место по heroId', () => {
      const seats = collectSeats({ heroId: 'fisher' })

      assertDeepEqual(seats, [{ name: 'Игрок 1', heroId: 'fisher' }])
    })

    test('Поддерживает characterId вместо heroId', () => {
      const seats = collectSeats({
        characterId: 'convict',
        name: 'Анна',
      })

      assertDeepEqual(seats, [{ name: 'Анна', heroId: 'convict' }])
    })

    test('Сохраняет переданное имя участника', () => {
      const seats = collectSeats({
        name: 'Иван',
        heroId: 'policeman',
      })

      assertDeepEqual(seats, [{ name: 'Иван', heroId: 'policeman' }])
    })

    test('Не создаёт одиночное место без героя', () => {
      assertDeepEqual(collectSeats({ name: 'Анна' }), [])
    })
  })

  suite('Нормализация данных', () => {
    test('Удаляет пробелы вокруг имени и идентификатора героя', () => {
      const seats = collectSeats({
        players: [{ name: '  Анна  ', heroId: '  convict  ' }],
      })

      assertDeepEqual(seats, [{ name: 'Анна', heroId: 'convict' }])
    })

    test('Заменяет имя из пробелов на имя по умолчанию', () => {
      const seats = collectSeats({
        players: [{ name: '   ', heroId: 'fisher' }],
      })

      assertDeepEqual(seats, [{ name: 'Игрок 1', heroId: 'fisher' }])
    })

    test('Нестроковые поля не преобразуются в текст', () => {
      const seats = collectSeats({
        players: [{ name: 123, heroId: false }],
      })

      assertDeepEqual(seats, [{ name: 'Игрок 1', heroId: null }])
    })

    test('Не изменяет исходные данные участников', () => {
      const body = {
        players: [{ name: '  Анна  ', heroId: '  convict  ' }],
      }

      collectSeats(body)

      assertDeepEqual(body, {
        players: [{ name: '  Анна  ', heroId: '  convict  ' }],
      })
    })
  })

  suite('Приоритет входных данных', () => {
    test('Использует players при наличии обоих массивов', () => {
      const seats = collectSeats({
        players: [{ heroId: 'convict' }],
        participants: [{ heroId: 'fisher' }],
      })

      assertDeepEqual(seats, [{ name: 'Игрок 1', heroId: 'convict' }])
    })

    test('Использует participants при players равном null', () => {
      const seats = collectSeats({
        players: null,
        participants: [{ heroId: 'fisher' }],
      })

      assertDeepEqual(seats, [{ name: 'Игрок 1', heroId: 'fisher' }])
    })
  })

  suite('Некорректные входные данные', () => {
    test('Возвращает пустой список для null', () => {
      assertDeepEqual(collectSeats(null), [])
    })

    test('Возвращает пустой список для пустого объекта', () => {
      assertDeepEqual(collectSeats({}), [])
    })

    test('Игнорирует примитивные значения и null внутри массива', () => {
      const seats = collectSeats({
        players: [null, 42, 'Иван', false, { heroId: 'convict' }],
      })

      assertDeepEqual(seats, [{ name: 'Игрок 1', heroId: 'convict' }])
    })

    test('Игнорирует вложенные массивы при формировании мест', () => {
      const seats = collectSeats({
        players: [[], { heroId: 'convict' }, [{ heroId: 'fisher' }]],
      })

      assertDeepEqual(seats, [{ name: 'Игрок 1', heroId: 'convict' }])
    })
  })
})

report().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
