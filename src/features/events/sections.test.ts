import { expect, test } from 'vitest'
import { THEMES, THEME_IDS, starterItems } from '@/lib/themes'
import { coveredText, homeOrder, mosaicColumns, moveSection, phoneMosaicColumns, varied, visibleSections } from './sections'

test('ignora secciones desconocidas o repetidas', () => expect(visibleSections(['works', 'otra', 'items', 'works'])).toEqual(['works', 'items']))

test('mover respeta los extremos', () => {
  expect(moveSection(['story', 'items', 'works'], 'items', -1)).toEqual(['items', 'story', 'works'])
  expect(moveSection(['story', 'items'], 'story', -1)).toEqual(['story', 'items'])
  expect(moveSection(['story', 'items'], 'items', 1)).toEqual(['story', 'items'])
})

test('los destacados empiezan por categorías distintas', () => {
  const rows = (['cocina', 'cocina', 'bano', 'cocina', 'living'] as const).map((room, id) => ({ id, item: { room } }))
  expect(varied(rows).map((row) => row.id)).toEqual([0, 2, 4, 1, 3])
})

test('el mosaico elige las columnas con menos huecos', () => {
  expect(mosaicColumns(24)).toBe(8)
  expect(mosaicColumns(21)).toBe(7)
  expect(mosaicColumns(18)).toBe(6)
})

test('en el celular el mosaico usa menos columnas', () => {
  expect([8, 9, 12, 20, 25, 27].map(phoneMosaicColumns)).toEqual([4, 3, 4, 4, 5, 4])
})

test.each(THEME_IDS)('%s: la lista inicial usa solo categorías de su plantilla', (id) => {
  const items = starterItems(THEMES[id])
  expect(items.length).toBeGreaterThan(10)
  expect(items.filter((item) => !THEMES[id].rooms.includes(item.room))).toEqual([])
})

test('la tarjeta de lo conseguido', () => {
  expect(coveredText(0, 0).text).toBe('está por empezar')
  expect(coveredText(0, 1).big).toBe('1 cosa')
  expect(coveredText(1, 22)).toEqual({ big: '1 de 22', text: 'cosa ya conseguida' })
  expect(coveredText(22, 22).big).toBe('¡Todo!')
})

test('en la cuadrícula va primero lo conseguido, después lo importante y lo urgente', () => {
  const row = (id: string, state: 'open' | 'gifted', important = false, priority: 'essential' | 'later' = 'later') => ({ id, state, item: { important, priority } })
  const rows = [row('urgente', 'open', false, 'essential'), row('otro', 'open'), row('importante', 'open', true), row('regalado', 'gifted'), row('otro2', 'open')]
  expect(homeOrder(rows).map((r) => r.id)).toEqual(['regalado', 'importante', 'urgente', 'otro', 'otro2'])
})
