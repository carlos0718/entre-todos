import { expect, test } from 'vitest'
import { EMPTY_EVENT, eventSchema } from './eventSchema'

const valid = { ...EMPTY_EVENT, name: 'Casa abuela', family_name: 'Perez Gil', slug: 'casa-abuela', family_slug: 'perez-gil' }
const errorsOf = (values: object) => eventSchema.safeParse({ ...valid, ...values }).error?.issues.map((i) => i.path[0]) ?? []

test('acepta lo mínimo: nombre y familia', () => expect(errorsOf({})).toEqual([]))
test('nombre y familia son obligatorios', () => expect(errorsOf({ name: '  ', family_name: '' })).toEqual(['name', 'family_name']))
test('normaliza el link escrito a mano', () => expect(eventSchema.parse({ ...valid, slug: 'Casa de la Ñata ' }).slug).toBe('casa-de-la-nata'))
test('rechaza un link vacío o reservado', () => {
  expect(errorsOf({ slug: '¡!' })).toContain('slug')
  expect(errorsOf({ slug: 'Nuevo' })).toEqual(['slug'])
})
