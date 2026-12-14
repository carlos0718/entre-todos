import { ImagePlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ItemRowData } from '@/features/items/ItemRow'
import { isCovered } from '@/lib/progress'
import type { EventMedia } from '@/lib/backend'
import { countdown, useTheme } from '@/lib/themes'
import { Tile } from '@/ui/Tile'
import { ButtonLink } from '@/ui/controls'
import { useEvent } from './EventLayout'
import { PersonMedia } from './PersonMedia'
import { coveredText, mosaicColumns } from './sections'

const card = 'overflow-hidden rounded-2xl'

/** Inicio en tarjetas: la persona, cuánto falta, cuánto conseguimos y el mosaico que se va pintando entre todos. */
export function HomeCards({ rows, cover }: { rows: ItemRowData[]; cover?: EventMedia }) {
  const { event, base, isAdmin } = useEvent()
  const theme = useTheme()
  const covered = rows.filter((row) => isCovered(row.state)).length
  const person = cover ? <PersonMedia key={cover.id} media={cover} alt={cover.caption || event.name} /> : isAdmin && event.show_cover && (
    <Link to={`${base}/organizar/pagina#portada`} className="flex min-h-40 items-center justify-center gap-3 bg-tint px-5 font-semibold text-brand hover:bg-line sm:flex-1">
      <ImagePlus size={26} aria-hidden="true" className="shrink-0" />Pon una foto o un video de la persona
    </Link>
  )
  const wide = person ? '' : 'sm:col-span-2'

  return (
    <section aria-labelledby="event-name" className="grid gap-3 sm:grid-cols-2 sm:grid-rows-[auto_1fr]">
      <div className={person ? `${card} bg-white sm:row-span-2 sm:flex sm:flex-col` : wide}>
        {person}
        <div className={person ? 'p-5' : 'pb-2'}>
          <h1 id="event-name" className={`break-words ${person ? 'text-4xl' : 'text-5xl'}`}>{event.name}</h1>
          <p className={`mt-1 font-display leading-tight font-bold break-words text-brand ${person ? 'text-xl' : 'text-2xl'}`}>{event.family_name}</p>
          {cover?.caption && <p className="mt-1.5 text-soft">{cover.caption}</p>}
        </div>
      </div>

      <div className={`grid grid-cols-2 gap-3 ${wide}`}>
        <Fact {...countdown(event.target_date, theme)} className="bg-brand text-white" />
        <Fact {...coveredText(covered, rows.length)} className="bg-accent text-ink" />
      </div>

      <div className={`${card} flex flex-col bg-white ${wide}`}>
        <Mosaic rows={rows} />
        <div className="flex flex-1 flex-col p-5">
          <p>{rows.length === 0 ? theme.emptyMosaic : theme.mosaic}</p>
          <div className="mt-auto pt-4">
            {rows.length === 0
              ? <ButtonLink to={isAdmin ? `${base}/organizar/productos` : `${base}/sugerir`} className="w-full">{isAdmin ? 'Cargar los primeros productos' : 'Sugerir un producto'}</ButtonLink>
              : <ButtonLink to={`${base}/lista`} className="w-full text-lg">{covered < rows.length ? 'Elegir cómo colaborar' : 'Ver la lista'}</ButtonLink>}
          </div>
        </div>
      </div>
    </section>
  )
}

function Fact({ big, text, className }: { big: string; text: string; className: string }) {
  return (
    <p className={`${card} @container p-4 ${className}`}>
      {/* La letra sigue el ancho de la tarjeta: «¡Mañana!» tiene que entrar en el celular más chico */}
      <b className="block font-display text-[min(1.9rem,19cqi)] leading-tight font-bold">{big}</b>
      <span className="mt-1 block leading-snug">{text}</span>
    </p>
  )
}

function Mosaic({ rows }: { rows: ItemRowData[] }) {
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
