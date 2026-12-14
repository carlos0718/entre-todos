import { expect, test } from 'vitest'
import { coverFirst, slideAt } from './slides'

test('la diapositiva a la vista es la más cercana, sin salirse de la fila', () => {
  expect(slideAt(0, 300, 3)).toBe(0)
  expect(slideAt(140, 300, 3)).toBe(0)
  expect(slideAt(160, 300, 3)).toBe(1)
  expect(slideAt(-40, 300, 3)).toBe(0) // El rebote del celular
  expect(slideAt(900, 300, 3)).toBe(2)
  expect(slideAt(100, 0, 3)).toBe(0) // Todavía sin medir
})

test('la elegida pasa al frente y las demás quedan en su orden', () => {
  const ids = (cover: string | null) => coverFirst([{ id: 'a' }, { id: 'b' }, { id: 'c' }], cover).map((item) => item.id)
  expect(ids('c')).toEqual(['c', 'a', 'b'])
  expect(ids(null)).toEqual(['a', 'b', 'c'])
})
