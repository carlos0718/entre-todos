import { ImagePlus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { ItemRowData } from '@/features/items/ItemRow'
import { isCovered } from '@/lib/progress'
import type { EventMedia } from '@/lib/backend'
import { countdown, useTheme } from '@/lib/themes'
import { Carousel } from '@/ui/Carousel'
import { ButtonLink } from '@/ui/controls'
import { useEvent } from './EventLayout'
import { Mosaic } from './Mosaic'
import { PersonMedia } from './PersonMedia'
import { coveredText } from './sections'

const card = 'overflow-hidden rounded-2xl'

/** Inicio en tarjetas, en una sola columna: la persona, cuánto falta, cuánto conseguimos y el mosaico que se va pintando entre todos. */
export function HomeCards({ rows, media }: { rows: ItemRowData[]; media: EventMedia[] }) {
  const { event, base, isAdmin } = useEvent()
  const theme = useTheme()
  const covered = rows.filter((row) => isCovered(row.state)).length
  const [at, setAt] = useState(0)
  const shown = Math.min(at, media.length - 1)
  const person = media.length > 0
    ? <Carousel label="Fotos y videos" index={shown} onIndex={setAt} slides={media.map((one) => <PersonMedia key={one.id} media={one} alt={one.caption || event.name} />)} />
    : isAdmin && event.show_cover && (
      <Link to={`${base}/organizar/pagina#portada`} className="flex min-h-40 items-center justify-center gap-3 bg-tint px-5 font-semibold text-brand hover:bg-line">
        <ImagePlus size={26} aria-hidden="true" className="shrink-0" />Pon una foto o un video de la persona
      </Link>
    )

  return (
    <section aria-labelledby="event-name" className="flex flex-col gap-3">
      <div className={person ? `${card} bg-white` : ''}>
        {person}
        <div className={person ? 'p-5' : 'pb-2'}>
          <h1 id="event-name" className={`break-words ${person ? 'text-4xl' : 'text-5xl'}`}>{event.name}</h1>
          <p className={`mt-1 font-display leading-tight font-bold break-words text-brand ${person ? 'text-xl' : 'text-2xl'}`}>{event.family_name}</p>
          {/* Los textos van uno encima del otro: se ve el de la diapositiva actual y la página no salta al pasar */}
          {media.some((one) => one.caption) && (
            <div className="mt-1.5 grid grid-cols-[minmax(0,1fr)] text-soft">
              {media.map((one, i) => <p key={one.id} className={`col-start-1 row-start-1 break-words ${i === shown ? '' : 'invisible'}`}>{one.caption}</p>)}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Fact {...countdown(event.target_date, theme)} className="bg-brand text-white" />
        <Fact {...coveredText(covered, rows.length)} className="bg-accent text-ink" />
      </div>

      <div className={`${card} bg-white`}>
        <Mosaic rows={rows} summary />
        <div className="p-5">
          <p>{rows.length === 0 ? theme.emptyMosaic : theme.mosaic}</p>
          <div className="pt-4">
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
