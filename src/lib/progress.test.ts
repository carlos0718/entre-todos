import { expect, test } from 'vitest'
import { EMPTY_BOARD, isCovered, itemPeople, itemState, poolReach, showsPool } from './progress'

const item = { purchase: 'pending' } as const
const gift = { name: 'Ana', avatar: null, mine: false, status: 'reserved' } as const

test('falta hasta que alguien lo regala o se usa el pozo', () => {
  expect(itemState(item)).toBe('open')
  expect(isCovered('open')).toBe(false)
  expect(itemState(item, { ...EMPTY_BOARD, gift })).toBe('gifted')
  expect(itemState(item, { ...EMPTY_BOARD, fromPool: 50 })).toBe('pool')
})

test('un regalo entre varios cuenta como regalo y muestra a todos', () => {
  const beto = { name: 'Beto', avatar: null, mine: true }
  const board = { ...EMPTY_BOARD, gift: { ...gift, shared: true, people: [gift, beto] } }
  expect(itemState(item, board)).toBe('gifted')
  expect(itemPeople(board).map((p) => p.name)).toEqual(['Ana', 'Beto'])
  expect(itemPeople({ ...EMPTY_BOARD, gift }).map((p) => p.name)).toEqual(['Ana'])
})

test('comprado y entregado mandan sobre lo demás', () => {
  expect(itemState({ purchase: 'bought' }, { ...EMPTY_BOARD, gift })).toBe('bought')
  expect(isCovered(itemState({ purchase: 'delivered' }))).toBe(true)
})

const product = (name: string, price_estimate: number | null, priority: 'essential' | 'later' = 'essential') => ({ name, price_estimate, priority })
const reach = (balance: number, ...items: ReturnType<typeof product>[]) => {
  const { enough, next } = poolReach(balance, items)
  return [enough.map((i) => i.name), next && [next.item.name, next.short]]
}

test('el pozo alcanza primero para lo necesario y lo más barato', () => {
  const list = [product('Cocina', 1200), product('Adorno', 10, 'later'), product('Hervidor', 80), product('Ollas', 150)]
  expect(reach(0, ...list)).toEqual([[], ['Hervidor', 80]])
  expect(reach(250, ...list)).toEqual([['Hervidor', 'Ollas'], ['Cocina', 1180]])
  expect(reach(5000, ...list)).toEqual([['Hervidor', 'Ollas', 'Cocina', 'Adorno'], null])
})

test('lo que no tiene precio no entra en la cuenta, y los centavos no dejan restos', () => {
  expect(reach(100, product('Mesa', null))).toEqual([[], null])
  expect(reach(0.3, product('A', 0.1), product('B', 0.2))).toEqual([['A', 'B'], null])
})

test('el pozo se muestra si el evento lo tiene o si ya hubo plata', () => {
  const pool = { balance: 0, declared: 0, used: 0, contributors: [] }
  expect(showsPool({ has_pool: true })).toBe(true)
  expect(showsPool({ has_pool: false })).toBe(false)
  expect(showsPool({ has_pool: false }, { pool })).toBe(false)
  expect(showsPool({ has_pool: false }, { pool: { ...pool, contributors: [{ name: 'Ana', avatar: null, mine: false }] } })).toBe(true)
})
