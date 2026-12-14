import { CircleUserRound, Eye, Hammer, House, ListChecks, PiggyBank, Settings } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom'
import { AccountMenu, WrongAccount } from '@/features/auth/AccountMenu'
import { useAuth } from '@/features/auth/AuthProvider'
import { moneyFor } from '@/lib/currency'
import { showsPool } from '@/lib/progress'
import { errorCode } from '@/lib/errors'
import { eventPath } from '@/lib/slug'
import { ThemeContext, themeFor, useApplyTheme, useTheme } from '@/lib/themes'
import { Button, ButtonLink } from '@/ui/controls'
import { Decorated } from '@/ui/Decor'
import { LoadError, Loading } from '@/ui/misc'
import { useAllContributions, useBoard, useItems, useOpenEvent, type OpenEvent } from './api'
import { usePreview } from './preview'
import { visibleSections } from './sections'

export interface EventContext extends OpenEvent { base: string; userId: string; showAsGuest: () => void }
export const useEvent = () => useOutletContext<EventContext>()

/** Formato y lectura de montos en la moneda del evento. */
export function useMoney() {
  const { currency } = useEvent().event
  return useMemo(() => moneyFor(currency), [currency])
}

export function EventLayout() {
  const { slug = '', family = '' } = useParams()
  const [params] = useSearchParams()
  const code = params.get('clave')
  const userId = useAuth().user!.id
  const location = useLocation()
  const navigate = useNavigate()
  const opened = useOpenEvent(slug, family, code, userId)
  const { preview, setPreview } = usePreview(opened.data?.event.id)
  const theme = themeFor(opened.data?.event.theme ?? 'casa')
  useApplyTheme(theme.id)

  // Una vez adentro se saca la clave de la barra de direcciones: no hace falta más y evita compartirla sin querer
  useEffect(() => {
    if (code && opened.data) navigate(location.pathname, { replace: true })
  }, [code, opened.data, navigate, location.pathname])

  // Los links con # llevan a un campo, y esa pantalla se encarga de mostrarlo
  useEffect(() => { if (!location.hash) window.scrollTo(0, 0) }, [location.pathname, location.hash])

  if (opened.isPending) return <Loading />
  const invalid = errorCode(opened.error) === 'INVALID_INVITE'
  if (opened.error && !invalid) return <LoadError onRetry={() => opened.refetch()} />
  if (invalid || !opened.data) return <NoAccess expired={invalid} />

  const base = eventPath(opened.data.event)
  const asGuest = opened.data.isAdmin && preview
  const context: EventContext = {
    event: opened.data.event, isAdmin: opened.data.isAdmin && !asGuest, base, userId,
    showAsGuest: () => { setPreview(true); navigate(base) },
  }
  const isHome = location.pathname.replace(/\/$/, '') === base
  return (
    <ThemeContext value={theme}>
    {asGuest && (
      <div className="sticky top-0 z-20 bg-ink text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-2">
          <p className="flex items-center gap-2 text-sm leading-snug"><Eye size={20} aria-hidden="true" className="shrink-0" /><span><b>Así lo ve un invitado.</b> Si colaboras, queda a tu nombre.</span></p>
          <Button variant="accent" className="shrink-0 px-4" onClick={() => setPreview(false)}>Salir</Button>
        </div>
      </div>
    )}
    <Decorated on={context.event.show_decor}>
    <div className="mx-auto min-h-dvh max-w-3xl pb-28">
      <header className="flex items-center justify-between gap-3 px-4 pt-4">
        <Link to={context.base} className="min-w-0 rounded">
          {/* En el inicio el nombre ya está en grande en la portada */}
          {!isHome && <span className="line-clamp-2 font-display text-lg font-bold leading-tight">{context.event.name}</span>}
          <span className={isHome ? 'line-clamp-2 font-display text-lg leading-tight font-bold' : 'block truncate text-sm text-soft'}>{context.event.family_name}</span>
        </Link>
        <div className="flex shrink-0 items-center">
          {context.isAdmin && <AdminLink {...context} />}
          <AccountMenu role={context.isAdmin ? 'Eres admin de este evento.' : 'Colaboras en este evento. El panel lo ven solo sus admins.'} adminTo={context.isAdmin ? `${context.base}/organizar` : undefined} onShowAsGuest={context.isAdmin ? context.showAsGuest : undefined} />
        </div>
      </header>
      <main className="px-4 pt-6"><Outlet context={context} /></main>
      <Tabs event={context.event} base={context.base} />
    </div>
    </Decorated>
    </ThemeContext>
  )
}

function AdminLink({ event, base }: EventContext) {
  const contributions = useAllContributions(event.id)
  const items = useItems(event.id)
  const pending =
    (contributions.data?.filter((c) => c.status === 'declared').length ?? 0) + (items.data?.filter((i) => i.approval === 'suggested').length ?? 0)
  return (
    <ButtonLink to={`${base}/organizar`} variant="quiet" className="shrink-0 px-2">
      <Settings size={20} className="hidden sm:block" />Organizar
      {pending > 0 && <span aria-label={`${pending} por revisar`} className="grid size-6 place-items-center rounded-full bg-alert text-sm text-white">{pending}</span>}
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

function Tabs({ event, base }: Pick<EventContext, 'event' | 'base'>) {
  const theme = useTheme()
  const board = useBoard(event.id)
  const hidden = [!showsPool(event, board.data) && '/pozo', !visibleSections(event.sections).includes('works') && '/obra']
  const tabs = TABS.filter((tab) => !hidden.includes(tab.to))
  return (
    <nav aria-label="Secciones" className="fixed inset-x-0 bottom-0 z-10 border-t-2 border-line bg-white pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-3xl">
        {tabs.map(({ to, label, icon: Icon }) => (
          <li key={to} className="min-w-0 flex-1">
            <NavLink to={base + to} end={to === ''}
              className="flex min-h-16 flex-col items-center justify-center gap-0.5 border-t-4 border-transparent text-sm text-soft aria-[current=page]:border-accent aria-[current=page]:font-semibold aria-[current=page]:text-brand">
              <Icon size={22} aria-hidden="true" />{to === '/obra' ? theme.works : label}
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
          ? 'Puede que lo hayan renovado o que se haya cortado al copiarlo. Pídele el link nuevo a quien organiza.'
          : 'Para entrar por primera vez hace falta el link completo que te enviaron, con la clave al final.'}
      </p>
      <ButtonLink to="/" variant="secondary">Ir a mis eventos</ButtonLink>
      <WrongAccount />
    </main>
  )
}
