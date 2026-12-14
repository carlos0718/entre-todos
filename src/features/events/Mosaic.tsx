import { Link } from 'react-router-dom'
import type { ItemRowData } from '@/features/items/ItemRow'
import { isCovered } from '@/lib/progress'
import { Tile } from '@/ui/Tile'
import { useEvent } from './EventLayout'
import { mosaicColumns } from './sections'

export function Mosaic({ rows }: { rows: ItemRowData[] }) {
  const { base } = useEvent()
  const columns = rows.length ? mosaicColumns(rows.length) : 8
  const gaps = rows.length ? (columns - (rows.length % columns)) % columns : 0
  return (
    <ul aria-label="Progreso de cada producto" className="grid gap-0.5 bg-line pb-0.5" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {rows.map(({ item, state }, i) => (
        <li key={item.id}>
          <Link to={`${base}/lista/${item.id}`} title={item.name} aria-label={`${item.name}: ${isCovered(state) ? 'conseguido' : 'falta'}`} className="block focus-visible:relative focus-visible:z-10">
            <Tile fill={isCovered(state) ? 1 : 0} seed={i} className="block" />
          </Link>
        </li>
      ))}
      {rows.length === 0 && Array.from({ length: 16 }, (_, i) => <li key={i} aria-hidden="true"><Tile fill={0} className="block" /></li>)}
      {Array.from({ length: gaps }, (_, i) => <li key={i} aria-hidden="true" className="bg-tint" />)}
    </ul>
  )
}
