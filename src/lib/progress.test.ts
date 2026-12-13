import { expect, test } from 'vitest'
import { EMPTY_BOARD, isCovered, itemProgress, splitAmount, type ItemBoard } from './progress'

const item = { price_estimate: 1000, purchase: 'pending' } as const
const board = (values: Partial<ItemBoard>): ItemBoard => ({ ...EMPTY_BOARD, ...values })
const gift = { name: 'Ana', avatar: null, mine: false, status: 'reserved' } as const

test('sin aportes, la loseta está vacía', () => {
  expect(itemProgress(item)).toEqual({ state: 'open', fill: 0, collected: 0, remaining: 1000 })
})

test('suma lo confirmado, lo avisado y lo que puso el pozo', () => {
  expect(itemProgress(item, board({ confirmed: 200, declared: 100, fromPool: 200 }))).toEqual({
    state: 'partial', fill: 0.5, collected: 500, remaining: 500,
  })
})

test('se completa al llegar al precio, aunque el precio baje después', () => {
  expect(itemProgress(item, board({ confirmed: 1000 }))).toMatchObject({ state: 'funded', fill: 1, remaining: 0 })
  expect(itemProgress({ ...item, price_estimate: 800 }, board({ confirmed: 1000 }))).toMatchObject({ state: 'funded', remaining: 0 })
})

test('regalado, comprado y entregado cuentan como cubiertos', () => {
  expect(itemProgress(item, board({ gift })).state).toBe('gifted')
  expect(itemProgress({ ...item, purchase: 'bought' }, board({ gift })).state).toBe('bought')
  expect(isCovered(itemProgress({ ...item, purchase: 'delivered' }))).toBe(true)
})

test('sin precio no inventa cuánto falta', () => {
  expect(itemProgress({ ...item, price_estimate: null }).remaining).toBeNull()
})

test('los centavos no dejan restos', () => {
  expect(itemProgress({ ...item, price_estimate: 0.3 }, board({ confirmed: 0.1, declared: 0.2 }))).toMatchObject({ state: 'funded', remaining: 0 })
  expect(splitAmount(1.1, 1)).toEqual({ toItem: 1, toPool: 0.1 })
})

test('lo que sobra de un aporte va al pozo', () => {
  expect(splitAmount(700, 500)).toEqual({ toItem: 500, toPool: 200 })
  expect(splitAmount(300, 500)).toEqual({ toItem: 300, toPool: 0 })
})
