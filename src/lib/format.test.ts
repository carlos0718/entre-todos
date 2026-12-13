import { expect, test } from 'vitest'
import { daysUntil, formatDate, joinNames } from './format'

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
