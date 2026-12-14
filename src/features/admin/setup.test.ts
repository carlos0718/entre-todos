import { expect, test } from 'vitest'
import { EMPTY_BOARD, type Board } from '@/lib/progress'
import { setupFor } from './setup'

const noBoard: Pick<Board, 'items'> = { items: {} }
const item = (id: string, price: number | null = null, approval: 'published' | 'suggested' = 'published') => ({ id, approval, price_estimate: price, purchase: 'pending' as const })
const noAlias = { has_pool: true, payment_alias: null }
const alias = { has_pool: true, payment_alias: 'mi.alias' }

test('evento recién creado: todo por hacer, se arranca por la lista', () =>
  expect(setupFor(noAlias, [], noBoard, 1)).toMatchObject({ next: 'list', doneCount: 0, total: 4, done: { list: false, prices: false, payment: false, invite: false } }))

test('una sugerencia sin aprobar no cuenta como lista', () =>
  expect(setupFor(noAlias, [item('a', null, 'suggested')], noBoard, 1)).toMatchObject({ next: 'list', items: 0 }))

test('los precios se tildan cuando no queda ninguno pendiente', () => {
  expect(setupFor(noAlias, [item('a', 100), item('b')], noBoard, 1)).toMatchObject({ next: 'prices', unpriced: 1 })
  expect(setupFor(noAlias, [item('a', 100), item('b', 50)], noBoard, 1)).toMatchObject({ next: 'payment', unpriced: 0 })
})

test('lo que ya se regala no necesita precio', () => {
  const gifted = { items: { b: { ...EMPTY_BOARD, gift: { name: 'Ana', avatar: null, mine: false, status: 'reserved' as const } } } }
  expect(setupFor(alias, [item('a', 100), item('b')], gifted, 1)).toMatchObject({ next: 'invite', doneCount: 3 })
})

test('desaparece cuando hay lista y entró alguien más, aunque falten precios', () =>
  expect(setupFor(noAlias, [item('a')], noBoard, 2)).toBeNull())

test('si invitaron antes de cargar la lista, la guía sigue', () =>
  expect(setupFor(alias, [], noBoard, 3)).toMatchObject({ next: 'list', done: { invite: true } }))

test('sin pozo común no pide a dónde transferir', () => {
  const setup = setupFor({ has_pool: false, payment_alias: null }, [item('a', 100)], noBoard, 1)
  expect(setup).toMatchObject({ next: 'invite', doneCount: 2, total: 3 })
  expect(setup!.done).not.toHaveProperty('payment')
})
