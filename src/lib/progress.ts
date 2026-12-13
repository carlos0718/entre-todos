import type { Item } from './supabase'

export interface Person { name: string; avatar: string | null; mine: boolean }

export interface ItemBoard {
  gift: (Person & { status: 'reserved' | 'confirmed' }) | null
  contributors: Person[]
  confirmed: number
  declared: number
  fromPool: number
}

/** Lo que devuelve get_event_board: nombres y totales, nunca montos por persona. */
export interface Board {
  items: Record<string, ItemBoard>
  pool: { balance: number; declared: number; used: number; contributors: Person[] }
}

export const EMPTY_BOARD: ItemBoard = { gift: null, contributors: [], confirmed: 0, declared: 0, fromPool: 0 }

export type ItemState = 'open' | 'partial' | 'funded' | 'gifted' | 'bought' | 'delivered'

export interface ItemProgress {
  state: ItemState
  /** De 0 a 1: cuánto de la loseta está pintada. */
  fill: number
  collected: number
  /** null cuando el producto todavía no tiene precio. */
  remaining: number | null
}

// Sumar decimales en JavaScript deja restos (0.1 + 0.2): se redondea al centavo
const cents = (amount: number) => Math.round(amount * 100) / 100

type ItemForProgress = Pick<Item, 'price_estimate' | 'purchase'>

export function itemProgress(item: ItemForProgress, board: ItemBoard = EMPTY_BOARD): ItemProgress {
  const collected = cents(board.confirmed + board.declared + board.fromPool)
  const price = item.price_estimate
  const remaining = price === null ? null : Math.max(0, cents(price - collected))
  const result = (state: ItemState, fill: number) => ({ state, fill, collected, remaining })

  if (item.purchase !== 'pending') return result(item.purchase, 1)
  if (board.gift) return result('gifted', 1)
  if (collected === 0) return result('open', 0)
  if (remaining === 0) return result('funded', 1)
  // Sin precio no se puede saber cuánto falta: se muestra por la mitad
  return result('partial', price === null ? 0.5 : collected / price)
}

export const isCovered = (progress: ItemProgress) => progress.fill === 1

/** Reparte un aporte: lo que entra en el producto y lo que sobra, que se sugiere mandar al pozo. */
export function splitAmount(amount: number, remaining: number) {
  const toItem = Math.min(amount, remaining)
  return { toItem, toPool: cents(amount - toItem) }
}
