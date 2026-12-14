import { Check } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import type { ItemRowData } from '@/features/items/ItemRow'
import { ItemThumb } from '@/features/items/ItemThumb'
import { isCovered } from '@/lib/progress'
import { Tile } from '@/ui/Tile'
import { useEvent } from './EventLayout'
import { mosaicColumns, phoneMosaicColumns } from './sections'

// Lugares que se muestran mientras no hay productos
const EMPTY = 8

/** La foto de cada producto de la lista: en gris lo que falta y a color, con un check, lo ya conseguido. */
export function Mosaic({ rows }: { rows: ItemRowData[] }) {
  const { base } = useEvent()
  const count = rows.length || EMPTY
  const columns = phoneMosaicColumns(count)
  const wide = mosaicColumns(count)
  // Los huecos de la última fila cambian con el ancho de la pantalla
  const gaps = (n: number) => (n - (count % n)) % n
  const style = { '--cols': `repeat(${columns}, minmax(0, 1fr))`, '--cols-wide': `repeat(${wide}, minmax(0, 1fr))` } as CSSProperties
  return (
    <ul aria-label="Progreso de cada producto" style={style} className="grid grid-cols-(--cols) gap-0.5 bg-line pb-0.5 sm:grid-cols-(--cols-wide)">
      {rows.map(({ item, state }) => {
        const covered = isCovered(state)
        return (
          <li key={item.id} className="bg-white">
            {/* El foco va hacia adentro: la tarjeta recorta lo que sobresale */}
            <Link to={`${base}/lista/${item.id}`} title={item.name} aria-label={`${item.name}: ${covered ? 'conseguido' : 'falta'}`} className="relative block focus-visible:z-10 focus-visible:-outline-offset-3">
              <span className={`block ${covered ? '' : 'opacity-70 grayscale'}`}>
                <ItemThumb item={item} color={item.name.length} className="aspect-square w-full" iconClass="size-1/2" />
              </span>
              {covered && <span aria-hidden="true" className="absolute right-1 bottom-1 grid size-5 place-items-center rounded-full border border-white bg-accent text-ink"><Check size={14} strokeWidth={3.5} /></span>}
            </Link>
          </li>
        )
      })}
      {rows.length === 0 && Array.from({ length: EMPTY }, (_, i) => <li key={i} aria-hidden="true" className="bg-white"><Tile fill={0} className="block" /></li>)}
      {Array.from({ length: Math.max(gaps(columns), gaps(wide)) }, (_, i) => <li key={`hueco-${i}`} aria-hidden="true" className={`bg-tint ${i < gaps(columns) ? '' : 'hidden'} ${i < gaps(wide) ? 'sm:block' : 'sm:hidden'}`} />)}
    </ul>
  )
}
