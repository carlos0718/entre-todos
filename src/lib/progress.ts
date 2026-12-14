import type { Item } from './backend'

export interface Person { name: string; avatar: string | null; mine: boolean }

/** `shared`: es entre varios, y `people` son todos los que participan. Los demás campos son de uno de ellos. */
export type Gift = Person & { status: 'reserved' | 'confirmed'; shared?: boolean; people?: Person[] }

export interface ItemBoard {
  gift: Gift | null
  /** Quienes pusieron una parte cuando se podía. Solo queda en productos que ya estaban comprados. */
  contributors: Person[]
  fromPool: number
}

/** Lo que devuelve get_event_board: nombres y totales, nunca montos por persona. */
export interface Board {
  items: Record<string, ItemBoard>
  pool: { balance: number; declared: number; used: number; contributors: Person[] }
}

/** El pozo se muestra si el evento lo tiene o, aunque se haya quitado, si ya hubo aportes: esa plata es de alguien. */
export const showsPool = (event: { has_pool: boolean }, board?: Pick<Board, 'pool'>) =>
  event.has_pool || (board !== undefined && (board.pool.contributors.length > 0 || board.pool.used > 0))

export const EMPTY_BOARD: ItemBoard = { gift: null, contributors: [], fromPool: 0 }

export const giftPeople = (gift: Gift): Person[] => gift.people ?? [gift]

/** Quién hizo posible un producto: quienes lo regalan o, en los viejos, quienes pusieron una parte. */
export const itemPeople = (board: ItemBoard = EMPTY_BOARD): Person[] => (board.gift ? giftPeople(board.gift) : board.contributors)

export type ItemState = 'open' | 'pool' | 'gifted' | 'bought' | 'delivered'

/** Un producto falta o está conseguido: alguien lo regala (solo o entre varios), se compra con el pozo o ya está. */
export function itemState(item: Pick<Item, 'purchase'>, board: ItemBoard = EMPTY_BOARD): ItemState {
  if (item.purchase !== 'pending') return item.purchase
  if (board.gift) return 'gifted'
  return board.fromPool > 0 ? 'pool' : 'open'
}

export const isCovered = (state: ItemState) => state !== 'open'

// Sumar decimales en JavaScript deja restos (0.1 + 0.2): se redondea al centavo
const cents = (amount: number) => Math.round(amount * 100) / 100

type Priced = Pick<Item, 'name' | 'price_estimate' | 'priority'>

/**
 * Para qué alcanza el pozo: primero lo más necesario y, dentro de eso, lo más barato, hasta que no entra el siguiente.
 * Es una idea para quien mira; quien organiza decide qué se compra.
 */
export function poolReach<T extends Priced>(balance: number, missing: T[]): { enough: T[]; next: { item: T; short: number } | null } {
  const queue = missing
    .filter((item) => item.price_estimate !== null)
    .sort((a, b) => Number(b.priority === 'essential') - Number(a.priority === 'essential') || a.price_estimate! - b.price_estimate!)
  let left = balance
  for (const [i, item] of queue.entries()) {
    if (item.price_estimate! > left) return { enough: queue.slice(0, i), next: { item, short: cents(item.price_estimate! - left) } }
    left = cents(left - item.price_estimate!)
  }
  return { enough: queue, next: null }
}
