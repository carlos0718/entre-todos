import { expect, test } from 'vitest'
import type { Room } from '@/lib/backend'
import { catalogItems, THEMES } from '@/lib/themes'
import { searchItems } from './search'

const casa = THEMES.casa
const item = (name: string, room: Room = 'general', description: string | null = null) => ({ name, room, description })
const list = [
  item('Refrigeradora', 'cocina'), item('Cocina', 'cocina'), item('Olla arrocera', 'cocina'), item('Toallas', 'bano'), item('Cámara de seguridad'), item('Cama', 'dormitorio'),
  item('Sofá', 'living'), item('Mesa de noche o velador', 'dormitorio'), item('Televisor', 'living'), item('Combo de limpieza', 'lavadero', 'Escoba, recogedor y trapeador para el piso'),
]
const find = (text: string) => searchItems(list, text, casa).map((found) => found.name)

test('sin texto deja la lista como estaba', () => {
  expect(searchItems(list, '', casa)).toBe(list)
  expect(searchItems(list, '  ', casa)).toBe(list)
})
test('no le importan tildes ni mayúsculas', () => {
  expect(find('SOFA')).toEqual(['Sofá'])
  expect(find('sofá')).toEqual(['Sofá'])
})
test('busca por el comienzo de las palabras y pone primero la palabra exacta', () => {
  expect(find('cama')).toEqual(['Cama', 'Cámara de seguridad'])
  expect(find('olla')).toEqual(['Olla arrocera'])
  expect(find('arroc')).toEqual(['Olla arrocera'])
})
test('entiende el plural y el singular', () => {
  expect(find('camas')[0]).toBe('Cama')
  expect(find('toalla')).toEqual(['Toallas'])
  expect(find('televisores')).toEqual(['Televisor'])
})
test('entiende otras formas de decirlo, también a medio escribir', () => {
  for (const text of ['heladera', 'heladeras', 'nevera', 'hela', 'refri']) expect(find(text)).toEqual(['Refrigeradora'])
  expect(find('tv')).toEqual(['Televisor'])
  expect(find('tele')).toEqual(['Televisor'])
  expect(find('sillón')).toEqual(['Sofá'])
  for (const text of ['mesita de luz', 'mesita', 'mesita de']) expect(find(text)).toEqual(['Mesa de noche o velador'])
})
test('busca también en la descripción y en el ambiente, con los nombres primero', () => {
  expect(find('escoba')).toEqual(['Combo de limpieza'])
  expect(find('cocina')).toEqual(['Cocina', 'Refrigeradora', 'Olla arrocera'])
})
test('con varias palabras tienen que estar todas', () => {
  expect(find('olla refrigeradora')).toEqual([])
  expect(find('velador noche')).toEqual(['Mesa de noche o velador'])
})
test('si no hay nada, no inventa', () => expect(find('piscina')).toEqual([]))
test('cada producto del catálogo se encuentra por su nombre', () => {
  for (const theme of Object.values(THEMES)) {
    const catalog = catalogItems(theme).map(({ name, room }) => item(name, room))
    for (const { name } of catalog) expect(searchItems(catalog, name, theme).map((found) => found.name)).toContain(name)
  }
})
