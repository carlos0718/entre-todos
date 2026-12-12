import { useState } from 'react'
import { useAllocations, useBoard, useItems } from '@/features/events/api'
import { useEvent } from '@/features/events/EventLayout'
import { collaborateText } from '@/features/items/ItemRow'
import { formatMoney } from '@/lib/format'
import { Button } from '@/ui/controls'
import { LoadError, Loading, Section } from '@/ui/misc'
import { MoneySheet } from './MoneySheet'

export function PoolPage() {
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
      <p className="mt-6 font-display text-5xl font-bold">{formatMoney(pool.balance)}</p>
      <p className="text-soft">disponibles{pool.declared > 0 && `, y ${formatMoney(pool.declared)} por confirmar`}</p>
      <Button className="mt-6 w-full" onClick={() => setOpen(true)}>Aportar al pozo</Button>

      {pool.contributors.length > 0 && <Section title="Quiénes aportaron"><p className="text-lg">{collaborateText(pool.contributors)}</p></Section>}

      <Section title="En qué se usó">
        {allocations.data?.length ? (
          <ul className="divide-y-2 divide-grout border-y-2 border-grout">
            {allocations.data.map((a) => (
              <li key={a.id} className="flex justify-between gap-3 py-3"><span>{names.get(a.item_id) ?? 'Producto'}</span><b>{formatMoney(a.amount)}</b></li>
            ))}
          </ul>
        ) : <p className="text-soft">Todavía no se usó.{isAdmin && ' Para usarlo, entrá a un producto con precio y tocá «Usar plata del pozo».'}</p>}
      </Section>
      {open && <MoneySheet onClose={() => setOpen(false)} />}
    </>
  )
}
