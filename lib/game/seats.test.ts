import { collectSeats } from './seats'

const fromArray = collectSeats({
  players: [{ heroId: 'convict' }, { heroId: 'policeman' }],
})
console.assert(fromArray.length === 2, 'массив — 2 места')
console.assert(fromArray[0]?.heroId === 'convict', 'первое — convict')
console.assert(fromArray[1]?.heroId === 'policeman', 'второе — policeman')

const fromSingle = collectSeats({ heroId: 'fisher' })
console.assert(fromSingle.length === 1, 'одиночный — 1 место')
console.assert(fromSingle[0]?.name === 'Игрок 1', 'имя по умолчанию')

const empty = collectSeats(null)
console.assert(empty.length === 0, 'пустой ввод — 0 мест')

console.log('OK: seats =', fromArray.length, fromSingle.length, empty.length)
