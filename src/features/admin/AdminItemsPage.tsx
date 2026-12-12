import { Plus } from 'lucide-react'
import { useState } from 'react'
import { unwrap, useAction, useBoard, useItems } from '@/features/events/api'
import { useEvent } from '@/features/events/EventLayout'
import { ItemForm } from '@/features/items/ItemForm'
import { ItemRow } from '@/features/items/ItemRow'
import { itemProgress } from '@/lib/progress'
import { supabase } from '@/lib/supabase'
import { Sheet } from '@/ui/Sheet'
import { Button } from '@/ui/controls'
import { LoadError, Loading, Section } from '@/ui/misc'
import { STARTER_ITEMS } from './starterItems'

export function AdminItemsPage() {
  const { event, base } = useEvent()
  const items = useItems(event.id)
  const board = useBoard(event.id)
  const [adding, setAdding] = useState(false)
  const starter = useAction(event.id, () => unwrap(supabase.from('items').insert(STARTER_ITEMS.map((item) => ({ ...item, event_id: event.id, approval: 'published' as const }))).select('id')), { done: 'Lista cargada. Ajustala como quieras.' })
  if (items.error || board.error) return <LoadError onRetry={() => { items.refetch(); board.refetch() }} />
  if (!items.data || !board.data) return <Loading />
  const rows = items.data.filter((item) => item.approval === 'published').map((item) => ({ item, board: board.data.items[item.id], progress: itemProgress(item, board.data.items[item.id]) }))
  const unpriced = rows.filter((row) => row.item.price_estimate === null && row.progress.state === 'open')
  const rest = rows.filter((row) => !unpriced.includes(row))

  return (
    <>
      <Button className="w-full" onClick={() => setAdding(true)}><Plus size={20} />Agregar un producto</Button>
      {rows.length === 0 && (
        <div className="mt-6 rounded-lg bg-mist p-4">
          <h2 className="text-xl">¿Arrancamos con una lista armada?</h2>
          <p className="mt-1 mb-4 text-soft">Carga {STARTER_ITEMS.length} cosas típicas de una casa, como heladera, cama y vajilla. Después borrás lo que no haga falta y ponés los precios.</p>
          <Button variant="accent" busy={starter.isPending} onClick={() => starter.mutate()}>Cargar lista inicial</Button>
        </div>
      )}
      {unpriced.length > 0 && (
        <Section title={`Sin precio (${unpriced.length})`}>
          <p className="mb-3 text-soft">Entrá a cada uno y tocá «Editar» para ponerle precio. Así también se puede colaborar con una parte.</p>
          <ul className="divide-y-2 divide-grout border-y-2 border-grout">{unpriced.map((row) => <ItemRow key={row.item.id} {...row} base={base} />)}</ul>
        </Section>
      )}
      {rest.length > 0 && <Section title={unpriced.length ? 'Los demás' : 'En la lista'}><ul className="divide-y-2 divide-grout border-y-2 border-grout">{rest.map((row) => <ItemRow key={row.item.id} {...row} base={base} />)}</ul></Section>}
      {adding && <Sheet title="Agregar un producto" onClose={() => setAdding(false)}><ItemForm eventId={event.id} mode="publish" onDone={() => setAdding(false)} /></Sheet>}
    </>
  )
}
