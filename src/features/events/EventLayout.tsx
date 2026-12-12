import { CircleUserRound, Hammer, House, ListChecks, PiggyBank, Settings } from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/features/auth/AuthProvider'
import { errorCode } from '@/lib/errors'
import { eventPath } from '@/lib/slug'
import { ButtonLink } from '@/ui/controls'
import { LoadError, Loading } from '@/ui/misc'
import { useAllContributions, useItems, useOpenEvent, type OpenEvent } from './api'

export interface EventContext extends OpenEvent { base: string; userId: string }
export const useEvent = () => useOutletContext<EventContext>()

export function EventLayout() {
  const { slug = '', family = '' } = useParams()
  const [params] = useSearchParams()
  const code = params.get('clave')
  const userId = useAuth().user!.id
  const location = useLocation()
  const navigate = useNavigate()
  const opened = useOpenEvent(slug, family, code, userId)

  // Una vez adentro se saca la clave de la barra de direcciones: no hace falta más y evita compartirla sin querer
  useEffect(() => {
    if (code && opened.data) navigate(location.pathname, { replace: true })
  }, [code, opened.data, navigate, location.pathname])

  useEffect(() => { window.scrollTo(0, 0) }, [location.pathname])

  if (opened.isPending) return <Loading />
  const invalid = errorCode(opened.error) === 'INVALID_INVITE'
  if (opened.error && !invalid) return <LoadError onRetry={() => opened.refetch()} />
  if (invalid || !opened.data) return <NoAccess expired={invalid} />

  const context: EventContext = { ...opened.data, base: eventPath(opened.data.event), userId }
  return (
    <div className="mx-auto min-h-dvh max-w-3xl pb-28">
      <header className="flex items-center justify-between gap-3 px-4 pt-4">
        <Link to={context.base} className="min-w-0 rounded">
          <span className="block truncate font-display text-lg font-bold leading-tight">{context.event.name}</span>
          <span className="block truncate text-sm text-soft">{context.event.family_name}</span>
        </Link>
        {context.isAdmin && <AdminLink {...context} />}
      </header>
      <main className="px-4 pt-6"><Outlet context={context} /></main>
      <Tabs base={context.base} />
    </div>
  )
}

function AdminLink({ event, base }: EventContext) {
  const contributions = useAllContributions(event.id)
  const items = useItems(event.id)
  const pending =
    (contributions.data?.filter((c) => c.status === 'declared').length ?? 0) + (items.data?.filter((i) => i.approval === 'suggested').length ?? 0)
  return (
    <ButtonLink to={`${base}/organizar`} variant="quiet" className="-mr-3 shrink-0 px-3">
      <Settings size={20} />Organizar
      {pending > 0 && <span aria-label={`${pending} por revisar`} className="grid size-6 place-items-center rounded-full bg-brick text-sm text-white">{pending}</span>}
    </ButtonLink>
  )
}

const TABS = [
  { to: '', label: 'Inicio', icon: House },
  { to: '/lista', label: 'Lista', icon: ListChecks },
  { to: '/pozo', label: 'Pozo', icon: PiggyBank },
  { to: '/obra', label: 'La obra', icon: Hammer },
  { to: '/mis-aportes', label: 'Lo mío', icon: CircleUserRound },
]

function Tabs({ base }: { base: string }) {
  return (
    <nav aria-label="Secciones" className="fixed inset-x-0 bottom-0 z-10 border-t-2 border-grout bg-white pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto grid max-w-3xl grid-cols-5">
        {TABS.map(({ to, label, icon: Icon }) => (
          <li key={label}>
            <NavLink to={base + to} end={to === ''}
              className="flex min-h-16 flex-col items-center justify-center gap-0.5 border-t-4 border-transparent text-sm text-soft aria-[current=page]:border-mustard aria-[current=page]:font-semibold aria-[current=page]:text-bottle">
              <Icon size={22} aria-hidden="true" />{label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function NoAccess({ expired }: { expired: boolean }) {
  return (
    <main className="mx-auto max-w-lg px-4 py-16">
      <h1 className="text-3xl">{expired ? 'Este link ya no sirve' : 'Falta la invitación'}</h1>
      <p className="mt-3 mb-6 text-soft">
        {expired
          ? 'Puede que lo hayan renovado o que se haya cortado al copiarlo. Pedile el link nuevo a quien organiza.'
          : 'Para entrar por primera vez hace falta el link completo que te mandaron, con la clave al final.'}
      </p>
      <ButtonLink to="/" variant="secondary">Ir a mis eventos</ButtonLink>
    </main>
  )
}
