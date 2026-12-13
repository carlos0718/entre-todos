import { useState } from 'react'
import { useAllocations, useBoard, useItems } from '@/features/events/api'
import { useEvent, useMoney } from '@/features/events/EventLayout'
import { collaborateText } from '@/features/items/ItemRow'
import { Button } from '@/ui/controls'
import { LoadError, Loading, Section } from '@/ui/misc'
import { MoneySheet } from './MoneySheet'

export function PoolPage() {
  const money = useMoney()
  const { event, isAdmin } = useEvent()
  const board = useBoard(event.id)
  const items = useItems(event.id)
  const allocations = useAllocations(event.id)
  const [open, setOpen] = useState(false)
  if (board.error || items.error) return <LoadError onRetry={() => { board.refetch(); items.refetch() }} />
  if (!board.data || !items.data) return <Loading />
  const { pool } = board.data
  const names = new Map(items.data.map((item) => [item.id, item.name]))

  return (
    <>
      <h1 className="text-4xl">Pozo común</h1>
      <p className="mt-2 text-soft">Para sumar lo que puedas sin elegir un producto. Quienes organizan lo usan donde más haga falta.</p>
      <p className="mt-6 font-display text-4xl font-bold wrap-anywhere sm:text-5xl">{money.format(pool.balance)}</p>
      <p className="text-soft">disponibles{pool.declared > 0 && `, y ${money.format(pool.declared)} por confirmar`}</p>
      <Button className="mt-6 w-full" onClick={() => setOpen(true)}>Aportar al pozo</Button>

      {pool.contributors.length > 0 && <Section title="Quiénes aportaron"><p className="text-lg">{collaborateText(pool.contributors)}</p></Section>}

      <Section title="En qué se usó">
        {allocations.data?.length ? (
          <ul className="divide-y-2 divide-line border-y-2 border-line">
            {allocations.data.map((a) => (
              <li key={a.id} className="flex justify-between gap-3 py-3"><span>{names.get(a.item_id) ?? 'Producto'}</span><b>{money.format(a.amount)}</b></li>
            ))}
          </ul>
        ) : <p className="text-soft">Todavía no se usó.{isAdmin && ' Para usarlo, entra a un producto con precio y toca «Usar plata del pozo».'}</p>}
      </Section>
      {open && <MoneySheet onClose={() => setOpen(false)} />}
    </>
  )
}
