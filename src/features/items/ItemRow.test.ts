import { expect, test } from 'vitest'
import { EMPTY_BOARD, itemState, type ItemBoard } from '@/lib/progress'
import type { Item } from '@/lib/backend'
import { thanksText } from './ItemRow'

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
