import { Link } from 'react-router-dom'
import { daysUntil, formatDate, formatMoney } from '@/lib/format'
import { isCovered, itemProgress } from '@/lib/progress'
import { STAGES } from '@/lib/labels'
import { Notice, Tile } from '@/ui/Tile'
import { ButtonLink } from '@/ui/controls'
import { LoadError, Loading, Section } from '@/ui/misc'
import { ItemRow } from '@/features/items/ItemRow'
import { useBoard, useItems, useStages } from './api'
import { useEvent } from './EventLayout'

export function EventHome() {
  const { event, base, isAdmin } = useEvent()
  const items = useItems(event.id)
  const board = useBoard(event.id)
  const stages = useStages(event.id)
  if (items.error || board.error) return <LoadError onRetry={() => { items.refetch(); board.refetch() }} />
  if (!items.data || !board.data) return <Loading />

  const rows = items.data
    .filter((item) => item.approval === 'published')
    .map((item) => ({ item, board: board.data.items[item.id], progress: itemProgress(item, board.data.items[item.id]) }))
  const covered = rows.filter((row) => isCovered(row.progress)).length
  const missing = rows.filter((row) => !isCovered(row.progress))
  const urgent = missing.filter((row) => row.item.priority === 'essential')
  const featured = (urgent.length ? urgent : missing).slice(0, 4)
  const stage = stages.data?.find((s) => s.status === 'in_progress')

  return (
    <>
      {event.is_surprise && <Notice tone="warm"><b>¡Es sorpresa!</b> No se lo cuentes a quien lo va a recibir ni reenvíes el link a grupos donde esté.</Notice>}

      <h1 className="mt-6 text-4xl">
        {rows.length === 0 ? 'La lista está por empezar' : missing.length === 0 ? '¡Está todo cubierto!' : covered === 0 ? `Hay ${rows.length} cosas para conseguir` : `Ya tenemos ${covered} de ${rows.length}`}
      </h1>
      <p className="mt-2 text-soft">
        {rows.length === 0 ? 'Cuando se carguen productos, cada uno va a ser una baldosa de este piso.' : 'Cada baldosa es algo para la casa. Se pinta a medida que colaboramos. Tocá una para verla.'}
      </p>

      <ul aria-label="Progreso de cada producto" className="mt-4 grid grid-cols-6 gap-0.5 bg-grout p-0.5 sm:grid-cols-10">
        {rows.map(({ item, progress }, i) => (
          <li key={item.id}>
            <Link to={`${base}/lista/${item.id}`} title={item.name} aria-label={`${item.name}: ${Math.round(progress.fill * 100)}% cubierto`} className="block focus-visible:relative focus-visible:z-10">
              <Tile fill={progress.fill} seed={i} />
            </Link>
          </li>
        ))}
        {rows.length === 0 && Array.from({ length: 12 }, (_, i) => <li key={i} aria-hidden="true"><Tile fill={0} /></li>)}
      </ul>

      {featured.length > 0 && (
        <Section title={urgent.length ? 'Lo primero para mudarse' : 'Lo que falta'} action={<ButtonLink to={`${base}/lista`} variant="quiet" className="-mr-3 shrink-0 px-3">Ver todo</ButtonLink>}>
          <ul className="divide-y-2 divide-grout border-y-2 border-grout">
            {featured.map((row) => <ItemRow key={row.item.id} {...row} base={base} />)}
          </ul>
        </Section>
      )}
      {rows.length === 0 && (
        <ButtonLink to={isAdmin ? `${base}/organizar` : `${base}/sugerir`} className="mt-6 w-full">{isAdmin ? 'Cargar los primeros productos' : 'Sugerir un producto'}</ButtonLink>
      )}

      <div className="mt-9 grid gap-3 sm:grid-cols-2">
        <Link to={`${base}/obra`} className="rounded-lg bg-mist p-4 hover:bg-grout">
          <h2 className="text-lg">La obra</h2>
          <p className="mt-1">{stage ? `${stage.name}: ${STAGES.in_progress.toLowerCase()}` : 'Mirá cómo viene el departamento'}</p>
          <p className="text-soft">{targetText(event.target_date)}</p>
        </Link>
        <Link to={`${base}/pozo`} className="rounded-lg bg-mist p-4 hover:bg-grout">
          <h2 className="text-lg">Pozo común</h2>
          <p className="mt-1">{formatMoney(board.data.pool.balance)} disponibles</p>
          <p className="text-soft">Para lo que más haga falta</p>
        </Link>
      </div>
    </>
  )
}

export function targetText(date: string | null): string {
  if (!date) return 'Mudanza: fecha a confirmar'
  const days = daysUntil(date)
  const when = days > 1 ? `, faltan ${days} días` : days === 1 ? ', ¡es mañana!' : days === 0 ? ', ¡es hoy!' : ''
  return `Mudanza estimada: ${formatDate(date)}${when}`
}
