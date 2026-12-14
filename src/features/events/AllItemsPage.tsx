import { isCovered, itemState } from '@/lib/progress'
import { useTheme } from '@/lib/themes'
import { ButtonLink } from '@/ui/controls'
import { LoadError, Loading } from '@/ui/misc'
import { useBoard, useItems } from './api'
import { useEvent } from './EventLayout'
import { Mosaic } from './Mosaic'
import { coveredText } from './sections'

/** Todos los productos de un vistazo: la cuadrícula de la portada, sin recortar. */
export function AllItemsPage() {
  const { event, base } = useEvent()
  const theme = useTheme()
  const items = useItems(event.id)
  const board = useBoard(event.id)
  if (items.error || board.error) return <LoadError onRetry={() => { items.refetch(); board.refetch() }} />
  if (!items.data || !board.data) return <Loading />

  const rows = items.data
    .filter((item) => item.approval === 'published')
    .map((item) => ({ item, board: board.data.items[item.id], state: itemState(item, board.data.items[item.id]) }))
  const { big, text } = coveredText(rows.filter((row) => isCovered(row.state)).length, rows.length)

  return (
    <>
      <h1 className="text-4xl">Todos los productos</h1>
      <p className="mt-1 mb-5 text-lg text-soft">{big} {text}</p>
      <div className="overflow-hidden rounded-2xl bg-white">
        <Mosaic rows={rows} />
        <div className="p-5">
          <p>{rows.length === 0 ? theme.emptyMosaic : theme.mosaic}</p>
          <ButtonLink to={`${base}/lista`} className="mt-4 w-full">Ver la lista con precios</ButtonLink>
        </div>
      </div>
    </>
  )
}
