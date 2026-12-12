import { expect, test } from 'vitest'
import { daysUntil, formatDate, formatMoney, joinNames, parseMoney } from './format'

test('plata en formato argentino, ida y vuelta', () => {
  expect(formatMoney(1250000)).toBe('$1.250.000')
  expect(parseMoney('$1.250.000')).toBe(1250000)
  expect(parseMoney('')).toBeNull()
  expect(parseMoney('0')).toBeNull()
})

test('las fechas no se corren por el huso horario', () => {
  expect(formatDate('2026-12-24')).toBe('24 de diciembre')
  expect(daysUntil('2026-12-24', new Date(2026, 11, 12, 23, 50))).toBe(12)
  expect(daysUntil('2026-12-12', new Date(2026, 11, 12, 23, 50))).toBe(0)
})

test('une nombres', () => {
  expect(joinNames([])).toBe('')
  expect(joinNames(['Ana'])).toBe('Ana')
  expect(joinNames(['Ana', 'Beto', 'Caro'])).toBe('Ana, Beto y Caro')
})
