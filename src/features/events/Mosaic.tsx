import { ArrowRight, Check } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import type { ItemRowData } from '@/features/items/ItemRow'
import { ItemThumb } from '@/features/items/ItemThumb'
import { isCovered } from '@/lib/progress'
import { Tile } from '@/ui/Tile'
import { useEvent } from './EventLayout'
import { homeOrder, mosaicColumns, phoneMosaicColumns, PHONE_SPOTS, WIDE_SPOTS } from './sections'

// Lugares que se muestran mientras no hay productos
const EMPTY = 8

/**
 * La foto de cada producto de la lista: en gris lo que falta y a color, con un check, lo ya conseguido.
 * Resumida (la portada) muestra solo los primeros y, en el último lugar, una flecha a la cuadrícula completa.
 */
export function Mosaic({ rows, summary = false }: { rows: ItemRowData[]; summary?: boolean }) {
  const { base } = useEvent()
  const count = rows.length || EMPTY
  // Cuántos entran cambia con el ancho: entre 13 y 16 productos se corta en el celular y no en la computadora
  const cutPhone = summary && rows.length > PHONE_SPOTS
  const cutWide = summary && rows.length > WIDE_SPOTS
  const columns = cutPhone ? 4 : phoneMosaicColumns(count)
  const wide = cutWide ? 8 : mosaicColumns(count)
  const ordered = homeOrder(rows)
  const visible = cutWide ? ordered.slice(0, WIDE_SPOTS - 1) : ordered
  // Los huecos de la última fila también; una cuadrícula cortada queda llena
  const gaps = (n: number, cut: boolean) => (cut ? 0 : (n - (count % n)) % n)
  const phoneGaps = gaps(columns, cutPhone)
  const wideGaps = gaps(wide, cutWide)
  const style = { '--cols': `repeat(${columns}, minmax(0, 1fr))`, '--cols-wide': `repeat(${wide}, minmax(0, 1fr))` } as CSSProperties
  return (
    <ul aria-label="Progreso de cada producto" style={style} className="grid grid-cols-(--cols) gap-0.5 bg-line pb-0.5 sm:grid-cols-(--cols-wide)">
      {visible.map(({ item, state }, i) => {
        const covered = isCovered(state)
        return (
          <li key={item.id} className={`bg-white ${cutPhone && i >= PHONE_SPOTS - 1 ? 'max-sm:hidden' : ''}`}>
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
      {cutPhone && (
        <li className={`bg-brand ${cutWide ? '' : 'sm:hidden'}`}>
          <Link to={`${base}/cuadricula`} aria-label={`Ver los ${rows.length} productos`} className="flex aspect-square size-full flex-col items-center justify-center text-white hover:bg-brand-dark focus-visible:z-10 focus-visible:-outline-offset-3">
            <ArrowRight size={32} aria-hidden="true" />
            <span aria-hidden="true" className="font-display text-lg leading-tight font-bold sm:hidden">+{rows.length - (PHONE_SPOTS - 1)}</span>
            <span aria-hidden="true" className="font-display text-lg leading-tight font-bold max-sm:hidden">+{rows.length - (WIDE_SPOTS - 1)}</span>
          </Link>
        </li>
      )}
      {Array.from({ length: Math.max(phoneGaps, wideGaps) }, (_, i) => <li key={`hueco-${i}`} aria-hidden="true" className={`bg-tint ${i < phoneGaps ? '' : 'hidden'} ${i < wideGaps ? 'sm:block' : 'sm:hidden'}`} />)}
    </ul>
  )
}
