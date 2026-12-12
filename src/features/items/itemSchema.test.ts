import { expect, test } from 'vitest'
import { itemSchema, toForm, toRow } from './itemSchema'

const parse = (values: object) => itemSchema.safeParse({ ...toForm(), name: 'Heladera', ...values })

test('guarda el precio sin puntos y lo vacío como nulo', () => {
  const row = toRow(parse({ price: '850.000' }).data!)
  expect(row).toEqual({ name: 'Heladera', room: 'cocina', price_estimate: 850000, link: null, description: null, priority: 'essential' })
})

test.each([['javascript:alert(1)', false], ['mercadolibre.com.ar', false], ['https://tienda.test/x?y=1', true], ['', true]])('link %j → %s', (link, valid) =>
  expect(parse({ link }).success).toBe(valid),
)

test('el nombre es obligatorio', () => expect(parse({ name: ' ' }).success).toBe(false))
