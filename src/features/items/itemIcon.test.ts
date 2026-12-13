import { expect, test } from 'vitest'
import { catalogItems, THEME_IDS, THEMES } from '@/lib/themes'
import { drawingFor, DRAWING_KEYS } from './itemIcon'

test.each([
  ['Heladera con freezer', 'cocina', 'heladera'],
  ['Cama y colchón', 'dormitorio', 'cama'],
  ['Cortina de baño', 'bano', 'ducha'],
  ['Cortinas', 'living', 'cortina'],
  ['Silla para el auto', 'paseo', 'auto'],
  ['Silla para comer', 'comida', 'bebe'],
  ['Vajilla y cubiertos', 'cocina', 'cubiertos'],
  ['Velador', 'dormitorio', 'mesa'],
  ['Lámpara de noche', 'dormitorio', 'velador'],
  ['Refrigeradora', 'cocina', 'heladera'],
  ['Ropero o cómoda', 'dormitorio', 'mueble'],
  ['Tendedero y plancha', 'lavadero', 'ropa'],
  ['Cortina', 'living', 'cortina'],
  ['Tina de bebé', 'bano', 'banera'],
  ['Pañalera', 'paseo', 'mochila'],
  ['Pañales', 'bano', 'gotas'],
  ['Móvil para la cuna', 'general', 'luna'],
  ['Manteles', 'comedor', 'mesa'],
  ['Cocina', 'cocina', 'horno'],
  ['Algo raro', 'cocina', 'cocina'],
  ['Algo raro', 'general', 'caja'],
] as const)('%s (%s)', (name, room, drawing) => expect(drawingFor({ name, room })).toBe(drawing))

test('el dibujo elegido a mano gana, salvo que ya no exista', () => {
  expect(drawingFor({ name: 'Heladera', room: 'cocina', icon: 'regalo' })).toBe('regalo')
  expect(drawingFor({ name: 'Heladera', room: 'cocina', icon: 'constructor' })).toBe('heladera')
})

test('las claves entran en la base', () => DRAWING_KEYS.forEach((key) => expect(key).toMatch(/^[a-z-]{1,30}$/)))

test.each(THEME_IDS)('el catálogo de %s no repite productos', (id) => {
  const names = catalogItems(THEMES[id]).map((item) => item.name)
  expect(new Set(names).size).toBe(names.length)
})
