import { LayoutGrid, Plus } from 'lucide-react'
import { useState } from 'react'
import { useBoard, useItems, useSetImportant } from '@/features/events/api'
import { useEvent } from '@/features/events/EventLayout'
import { ItemForm } from '@/features/items/ItemForm'
import { ItemRow } from '@/features/items/ItemRow'
import { PHONE_SPOTS, WIDE_SPOTS } from '@/features/events/sections'
import { searchItems } from '@/features/items/search'
import { itemState } from '@/lib/progress'
import { starterItems, useTheme } from '@/lib/themes'
import { Sheet } from '@/ui/Sheet'
import { Button, SearchField } from '@/ui/controls'
import { LoadError, Loading, Section } from '@/ui/misc'
import { CatalogSheet } from './CatalogSheet'
import { ItemImageSheet } from './ItemImageSheet'
import { StarterButton } from './StarterButton'

export function AdminItemsPage() {
  const { event, base } = useEvent()
  const theme = useTheme()
  const items = useItems(event.id)
  const board = useBoard(event.id)
  const setImportant = useSetImportant(event.id)
  const [adding, setAdding] = useState<'form' | 'catalog' | null>(null)
  const [text, setText] = useState('')
  const [imageOf, setImageOf] = useState<string | null>(null)
  if (items.error || board.error) return <LoadError onRetry={() => { items.refetch(); board.refetch() }} />
  if (!items.data || !board.data) return <Loading />
  const published = items.data.filter((item) => item.approval === 'published')
  const rows = searchItems(published, text, theme).map((item) => ({ item, board: board.data.items[item.id], state: itemState(item, board.data.items[item.id]) }))
  const unpriced = rows.filter((row) => row.item.price_estimate === null && row.state === 'open')
  const pictured = items.data.find((item) => item.id === imageOf)
  const rest = rows.filter((row) => !unpriced.includes(row))
  const starred = published.filter((item) => item.important).length
  const rowList = (list: typeof rows) => (
    <ul className="divide-y-2 divide-line border-y-2 border-line">
      {list.map((row) => <ItemRow key={row.item.id} {...row} base={base} onImage={() => setImageOf(row.item.id)} onImportant={() => setImportant.mutate(row.item)} />)}
    </ul>
  )

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Button onClick={() => setAdding('form')}><Plus size={20} aria-hidden="true" />Agregar un producto</Button>
        <Button variant="secondary" onClick={() => setAdding('catalog')}><LayoutGrid size={20} aria-hidden="true" />Elegir del catálogo</Button>
      </div>
      {published.length > 0 && (
        <div className="mt-6">
          <SearchField label="Buscar un producto" value={text} onChange={setText} />
          <p className="mt-3 text-soft">{rows.length > 0 ? 'Toca la imagen de un producto para ponerle una foto o cambiarle el dibujo.' : `No encontramos «${text.trim()}» en la lista.`}</p>
          {rows.length > 0 && <p className="mt-2 text-soft">Con la estrella lo marcas como importante y sale antes en la portada, donde entran {PHONE_SPOTS - 1} productos en el celular y {WIDE_SPOTS - 1} en la computadora. {starred === 1 ? 'Ahora hay 1 marcado.' : `Ahora hay ${starred} marcados.`}</p>}
        </div>
      )}
      {published.length === 0 && (
        <div className="mt-6 rounded-lg bg-tint p-4">
          <h2 className="text-xl">¿Empezamos con una lista ya hecha?</h2>
          <p className="mt-1 mb-4 text-soft">Carga {starterItems(theme).length} {theme.starterSummary}. Después borras lo que no haga falta y pones los precios.</p>
          <StarterButton />
        </div>
      )}
      {unpriced.length > 0 && (
        <Section title={`Sin precio (${unpriced.length})`}>
          <p className="mb-3 text-soft">El precio es opcional. Si quieres ponerlo, entra al producto y toca «Editar»: así se sabe cuánto cuesta regalarlo{event.has_pool && ' y para qué alcanza el pozo'}.</p>
          {rowList(unpriced)}
        </Section>
      )}
      {rest.length > 0 && <Section title={unpriced.length ? 'Los demás' : 'En la lista'}>{rowList(rest)}</Section>}
      {adding === 'form' && <Sheet title="Agregar un producto" onClose={() => setAdding(null)}><ItemForm eventId={event.id} mode="publish" onDone={() => setAdding(null)} /></Sheet>}
      {adding === 'catalog' && <CatalogSheet eventId={event.id} items={items.data} onClose={() => setAdding(null)} />}
      {pictured && <ItemImageSheet item={pictured} onClose={() => setImageOf(null)} />}
    </>
  )
}
