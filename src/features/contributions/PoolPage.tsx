import { useState } from 'react'
import { useAllocations, useBoard, useItems } from '@/features/events/api'
import { useEvent, useMoney } from '@/features/events/EventLayout'
import { Link } from 'react-router-dom'
import { isCovered, itemState, poolReach, showsPool, type Person } from '@/lib/progress'
import type { Item } from '@/lib/backend'
import { Notice } from '@/ui/Tile'
import { Button, ButtonLink } from '@/ui/controls'
import { Avatar, LoadError, Loading, Section } from '@/ui/misc'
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
  if (!showsPool(event, board.data)) {
    return <div className="py-12 text-center"><p className="mb-5 text-lg">Este evento no tiene pozo común. Puedes regalar algo de la lista.</p><ButtonLink to={`${base}/lista`}>Ver la lista</ButtonLink></div>
  }
  const { pool } = board.data
  const names = new Map(items.data.map((item) => [item.id, item.name]))
  const missing = items.data.filter((item) => item.approval === 'published' && !isCovered(itemState(item, board.data.items[item.id])))

  return (
    <>
      <h1 className="text-4xl">Pozo común</h1>
      {event.has_pool && <p className="mt-2 text-soft">Cada uno pone lo que puede. Con esto, quienes organizan compran lo que nadie regaló, empezando por lo más necesario.</p>}
      <p className="mt-6 font-display text-4xl font-bold wrap-anywhere sm:text-5xl">{money.format(pool.balance)}</p>
      <p className="text-soft">disponibles{pool.declared > 0 && (isAdmin ? `, y ${money.format(pool.declared)} por confirmar` : ', y hay aportes por confirmar')}</p>
      {event.has_pool
        ? <Button className="mt-6 w-full" onClick={() => setOpen(true)}>Aportar al pozo</Button>
        : <div className="mt-6"><Notice>Ya no se reciben aportes. Lo que se juntó se usa para comprar cosas de la lista.</Notice></div>}

      <Reach balance={pool.balance} missing={missing} base={base} open={event.has_pool} />

      {pool.contributors.length > 0 && <Contributors people={pool.contributors} />}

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

/** Quiénes colaboran, sin cuánto puso cada uno: la base ni siquiera manda ese dato. */
function Contributors({ people }: { people: Person[] }) {
  return (
    <Section title="Quiénes colaboran">
      <ul className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-5">
        {people.map((person, i) => (
          <li key={i} className="flex min-w-0 flex-col items-center gap-2 text-center">
            <Avatar name={person.name} url={person.avatar} className="size-18 text-2xl" />
            <span className="max-w-full leading-tight font-semibold wrap-anywhere">{person.mine ? 'Tú' : person.name}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-soft">Cuánto puso cada uno solo lo ven esa persona y quienes organizan.</p>
    </Section>
  )
}

/** Para qué alcanza lo que hay y, si todavía se puede aportar, cuánto falta para lo siguiente. Sin precios no se puede saber, así que no aparece. */
function Reach({ balance, missing, base, open }: { balance: number; missing: Item[]; base: string; open: boolean }) {
  const money = useMoney()
  const reach = poolReach(balance, missing)
  const { enough } = reach
  const next = open ? reach.next : null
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
