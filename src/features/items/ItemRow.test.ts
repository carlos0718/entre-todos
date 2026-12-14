import { expect, test } from 'vitest'
import { EMPTY_BOARD, itemState, type ItemBoard } from '@/lib/progress'
import type { Item } from '@/lib/backend'
import { moneyFor } from '@/lib/currency'
import { THEMES } from '@/lib/themes'
import { giftText, statusText, thanksText } from './ItemRow'

const ana = { name: 'Ana', avatar: null, mine: false }
const me = { name: 'Beto', avatar: null, mine: true }
const thanks = (values: Partial<ItemBoard>, purchase: Item['purchase'] = 'pending') => {
  const item = { purchase } as Item
  const board = { ...EMPTY_BOARD, ...values }
  return thanksText({ item, board, state: itemState(item, board) })
}

test('agradece a quienes pusieron plata', () => expect(thanks({ contributors: [me, ana] }, 'bought')).toBe('Gracias a Ana y a ti'))
test('a una sola persona le agradece directo', () => expect(thanks({ contributors: [me] }, 'bought')).toBe('Gracias a ti'))
test('si ya dice quién lo regala, no lo repite', () => expect(thanks({ gift: { ...ana, status: 'reserved' } })).toBeNull())
test('una vez comprado sigue diciendo quién lo regaló', () => expect(thanks({ gift: { ...ana, status: 'confirmed' } }, 'bought')).toBe('Gracias a Ana'))
test('lo que compró el pozo lo dice una sola vez', () => {
  expect(thanks({ fromPool: 90 })).toBeNull()
  expect(thanks({ fromPool: 90 }, 'bought')).toBe('Con el pozo común')
})
test('comprado sin aportes no agradece a nadie', () => expect(thanks({}, 'bought')).toBeNull())

const gift = { ...ana, status: 'reserved' as const }
const shared = (...people: (typeof ana)[]) => giftText({ ...gift, ...people[0], shared: true, people })
const caro = { ...ana, name: 'Caro' }
const dani = { ...ana, name: 'Dani' }

test('un regalo de una sola persona se dice como siempre', () => {
  expect(giftText(gift)).toBe('Lo regala Ana')
  expect(giftText({ ...gift, ...me })).toBe('Lo regalas tú')
})

test('entre varios nombra a quienes participan y resume si son muchos', () => {
  expect(shared(me)).toBe('Entre varios: por ahora tú')
  expect(shared(ana)).toBe('Entre varios: por ahora Ana')
  expect(shared(me, ana)).toBe('Lo regalan Ana y tú')
  expect(shared(ana, caro, dani)).toBe('Lo regalan Ana, Caro y Dani')
  expect(shared(ana, caro, dani, me)).toBe('Lo regalan tú y 3 más')
  expect(shared(ana, caro, dani, { ...ana, name: 'Eli' })).toBe('Lo regalan Ana, Caro y 2 más')
})

test('comprado entre varios agradece a todos', () => {
  expect(thanks({ gift: { ...gift, shared: true, people: [ana, me] } }, 'bought')).toBe('Gracias a Ana y a ti')
})

test('sin precio no dice nada del precio', () => {
  const status = (price_estimate: number | null) => statusText({ item: { price_estimate } as Item, state: 'open' }, moneyFor('PEN'), Object.values(THEMES)[0])
  expect(status(null)).toBe('')
  expect(status(100)).toMatch(/^Cuesta .*100/)
})
