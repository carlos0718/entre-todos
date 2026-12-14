import { useBoard, useItems, useMembers } from '@/features/events/api'
import { itemState, type Board } from '@/lib/progress'
import type { EventRow, Item } from '@/lib/backend'

export type SetupStep = 'list' | 'prices' | 'payment' | 'invite'

export interface Setup {
  /** Solo los pasos que tocan: sin pozo común no hace falta decir a dónde transferir. */
  done: Partial<Record<SetupStep, boolean>>
  /** El primer paso que falta. */
  next: SetupStep
  doneCount: number
  total: number
  /** Productos en la lista, y cuántos de ellos todavía esperan un precio. */
  items: number
  unpriced: number
}

/**
 * Pasos para arrancar un evento, deducidos de lo que ya está cargado. Devuelve null cuando la guía ya no hace falta:
 * hay una lista y entró alguien más. Los precios y datos que falten los siguen avisando sus propias pantallas.
 */
export function setupFor(event: Pick<EventRow, 'has_pool' | 'payment_alias'>, items: Pick<Item, 'id' | 'approval' | 'price_estimate' | 'purchase'>[], board: Pick<Board, 'items'>, members: number): Setup | null {
  const list = items.filter((item) => item.approval === 'published')
  if (list.length > 0 && members > 1) return null
  // Lo que alguien ya regala o ya se compró no necesita precio
  const unpriced = list.filter((item) => item.price_estimate === null && itemState(item, board.items[item.id]) === 'open').length
  const done: Setup['done'] = { list: list.length > 0, prices: list.length > 0 && unpriced === 0, ...(event.has_pool && { payment: Boolean(event.payment_alias) }), invite: members > 1 }
  const steps = Object.keys(done) as SetupStep[]
  return { done, next: steps.find((step) => !done[step])!, doneCount: steps.filter((step) => done[step]).length, total: steps.length, items: list.length, unpriced }
}

export function useSetup(event: EventRow) {
  const items = useItems(event.id)
  const board = useBoard(event.id)
  const members = useMembers(event.id)
  const ready = items.data && board.data && members.data
  return { isPending: items.isPending || board.isPending || members.isPending, setup: ready ? setupFor(event, items.data, board.data, members.data.length) : null }
}
