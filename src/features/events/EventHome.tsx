import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ItemCard } from '@/features/items/ItemCard'
import type { Item } from '@/lib/backend'
import { formatDate, joinNames } from '@/lib/format'
import { STAGES } from '@/lib/labels'
import { isCovered, itemState, poolReach } from '@/lib/progress'
import { useTheme } from '@/lib/themes'
import { InlineMedia } from '@/ui/MediaView'
import { Rain } from '@/ui/Decor'
import { coverFirst } from '@/ui/slides'
import { Meter, Notice } from '@/ui/Tile'
import { ButtonLink } from '@/ui/controls'
import { LoadError, Loading, Section } from '@/ui/misc'
import { useBoard, useGallery, useItems, useStages, useWorkUpdates } from './api'
import { useEvent, useMoney } from './EventLayout'
import { ContactsSection } from './Contacts'
import { HomeCards } from './HomeCards'
import { varied, visibleSections, type SectionId } from './sections'
import { StorySection } from './StorySection'

export function EventHome() {
  const { event, base, isAdmin } = useEvent()
  const theme = useTheme()
  const items = useItems(event.id)
  const board = useBoard(event.id)
  const gallery = useGallery(event.id)
  if (items.error || board.error) return <LoadError onRetry={() => { items.refetch(); board.refetch() }} />
  if (!items.data || !board.data || gallery.isPending) return <Loading />

  const rows = items.data
    .filter((item) => item.approval === 'published')
    .map((item) => ({ item, board: board.data.items[item.id], state: itemState(item, board.data.items[item.id]) }))
  const done = rows.filter((row) => isCovered(row.state))
  const missing = rows.filter((row) => !isCovered(row.state))
  const urgent = missing.filter((row) => row.item.priority === 'essential')
  const featured = varied(urgent.length ? urgent : missing).slice(0, 4)
  // La galería va entera arriba o, con esa tarjeta apagada, en «Para quién es»: nunca repetida
  const photos = gallery.data ?? []
  const hero = event.show_cover ? coverFirst(photos, event.cover_id) : []

  const sections: Record<SectionId, ReactNode> = {
    story: <StorySection gallery={event.show_cover ? [] : photos} />,
    items: featured.length > 0 && (
      <Section title={urgent.length ? theme.essentialFirst : 'Lo que falta'} action={<ButtonLink to={`${base}/lista`} variant="quiet" className="-mr-3 shrink-0 px-3">Ver todo</ButtonLink>}>
        <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-4">{featured.map((row, i) => <ItemCard key={row.item.id} index={i} {...row} base={base} />)}</ul>
      </Section>
    ),
    done: done.length > 0 && (
      <Section title="Ya lo conseguimos" action={<ButtonLink to={`${base}/lista?ver=conseguido`} variant="quiet" className="-mr-3 shrink-0 px-3">{done.length > 4 ? `Ver los ${done.length}` : 'Ver todo'}</ButtonLink>}>
        <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-4">{done.slice(0, 4).map((row, i) => <ItemCard key={row.item.id} index={i} {...row} base={base} />)}</ul>
      </Section>
    ),
    works: <WorksSection />,
    pool: event.has_pool && <PoolSection balance={board.data.pool.balance} missing={missing.map((row) => row.item)} />,
  }

  return (
    <>
      {event.show_decor && <Rain id={`${event.id} ${theme.id} ${isAdmin}`} />}
      {event.is_surprise && <div className="mb-5"><Notice tone="warm"><b>¡Es sorpresa!</b> No lo cuentes ni reenvíes el link.</Notice></div>}
      <HomeCards rows={rows} media={hero} />
      {visibleSections(event.sections).map((id) => <div key={id}>{sections[id]}</div>)}
      <ContactsSection />
    </>
  )
}

function WorksSection() {
  const { event, base } = useEvent()
  const theme = useTheme()
  const stages = useStages(event.id).data ?? []
  const latest = useWorkUpdates(event.id).data?.[0]
  const current = stages.find((stage) => stage.status === 'in_progress')
  const done = stages.filter((stage) => stage.status === 'done').length
  return (
    <Section title={theme.works} action={<ButtonLink to={`${base}/obra`} variant="quiet" className="-mr-3 shrink-0 px-3">Ver todo</ButtonLink>}>
      {latest && (
        <div className="mb-5">
          {(latest.photo_path || latest.video_path || latest.youtube_id) && <div className="mb-3 overflow-hidden rounded-xl"><InlineMedia media={latest} alt={latest.body} className="aspect-[4/3] w-full sm:aspect-video" /></div>}
          <p className="text-lg whitespace-pre-line">{latest.body}</p>
          <p className="text-sm text-soft">{formatDate(latest.created_at)}</p>
        </div>
      )}
      {stages.length > 0 && (
        <>
          <Meter fill={done / stages.length} label="Etapas listas" />
          <p className="mt-2">{done} de {stages.length} etapas listas{current && `. ${STAGES.in_progress}: ${current.name.toLowerCase()}`}</p>
        </>
      )}
      {!latest && stages.length === 0 && <p className="text-soft">{theme.worksTeaser}</p>}
    </Section>
  )
}

function PoolSection({ balance, missing }: { balance: number; missing: Item[] }) {
  const { base } = useEvent()
  const money = useMoney()
  const { enough } = poolReach(balance, missing)
  return (
    <section className="mt-9">
      <Link to={`${base}/pozo`} className="block rounded-2xl bg-brand p-5 text-white hover:bg-brand-dark">
        <h2 className="text-xl">Pozo común</h2>
        <p className="mt-3 font-display text-4xl leading-none font-bold">{money.format(balance)}</p>
        <p className="mt-2">{enough.length > 0 ? `Ya alcanza para: ${joinNames([...enough.slice(0, 3).map((item) => item.name), ...(enough.length > 3 ? ['más'] : [])])}.` : 'Cada uno pone lo que puede y se compra lo que nadie regaló.'}</p>
        <span className="mt-3 inline-block font-semibold underline underline-offset-4">Aportar al pozo</span>
      </Link>
    </section>
  )
}
