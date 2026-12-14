import { useState } from 'react'
import { useAllocations, useBoard, useItems } from '@/features/events/api'
import { useEvent, useMoney } from '@/features/events/EventLayout'
import { Link } from 'react-router-dom'
import { collaborateText } from '@/features/items/ItemRow'
import { isCovered, itemState, poolReach } from '@/lib/progress'
import type { Item } from '@/lib/backend'
import { Button } from '@/ui/controls'
import { LoadError, Loading, Section } from '@/ui/misc'
import { MoneySheet } from './MoneySheet'

export function PoolPage() {
  const money = useMoney()
  const { event, base, isAdmin } = useEvent()
  const board = useBoard(event.id)
  const items = useItems(event.id)
  const allocations = useAllocations(event.id)
  const [open, setOpen] = useState(false)
  if (board.error || items.error) return <LoadError onRetry={() => { board.refetch(); items.refetch() }} />
  if (!board.data || !items.data) return <Loading />
  const { pool } = board.data
  const names = new Map(items.data.map((item) => [item.id, item.name]))
  const missing = items.data.filter((item) => item.approval === 'published' && !isCovered(itemState(item, board.data.items[item.id])))

  return (
    <>
      <h1 className="text-4xl">Pozo común</h1>
      <p className="mt-2 text-soft">Cada uno pone lo que puede. Con esto, quienes organizan compran lo que nadie regaló, empezando por lo más necesario.</p>
      <p className="mt-6 font-display text-4xl font-bold wrap-anywhere sm:text-5xl">{money.format(pool.balance)}</p>
      <p className="text-soft">disponibles{pool.declared > 0 && `, y ${money.format(pool.declared)} por confirmar`}</p>
      <Button className="mt-6 w-full" onClick={() => setOpen(true)}>Aportar al pozo</Button>

      <Reach balance={pool.balance} missing={missing} base={base} />

      {pool.contributors.length > 0 && <Section title="Quiénes aportaron"><p className="text-lg">{collaborateText(pool.contributors)}</p></Section>}

      <Section title="En qué se usó">
        {allocations.data?.length ? (
          <ul className="divide-y-2 divide-line border-y-2 border-line">
            {allocations.data.map((a) => (
              <li key={a.id} className="flex justify-between gap-3 py-3"><span>{names.get(a.item_id) ?? 'Producto'}</span><b>{money.format(a.amount)}</b></li>
            ))}
          </ul>
        ) : <p className="text-soft">Todavía no se usó.{isAdmin && ' Para usarlo, entra a un producto que falte y toca «Comprar con el pozo».'}</p>}
      </Section>
      {open && <MoneySheet onClose={() => setOpen(false)} />}
    </>
  )
}

/** Para qué alcanza lo que hay. Sin precios cargados no se puede saber, así que no aparece. */
function Reach({ balance, missing, base }: { balance: number; missing: Item[]; base: string }) {
  const money = useMoney()
  const { enough, next } = poolReach(balance, missing)
  if (enough.length === 0 && !next) return null
  return (
    <Section title={enough.length > 0 ? 'Ya alcanza para' : 'Lo primero que falta'}>
      {enough.length > 0 && (
        <ul className="divide-y-2 divide-line border-y-2 border-line">
          {enough.map((item) => (
            <li key={item.id}>
              <Link to={`${base}/lista/${item.id}`} className="flex justify-between gap-3 py-3 hover:bg-tint"><span className="font-semibold">{item.name}</span><span className="shrink-0">{money.format(item.price_estimate!)}</span></Link>
            </li>
          ))}
        </ul>
      )}
      {next && <p className={enough.length > 0 ? 'mt-3 text-soft' : 'text-lg'}>Con {money.format(next.short)} más alcanza {enough.length > 0 ? 'también ' : ''}para: <Link to={`${base}/lista/${next.item.id}`} className="font-semibold text-brand underline underline-offset-4">{next.item.name}</Link></p>}
    </Section>
  )
}
