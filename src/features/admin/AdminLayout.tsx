import { NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useEvent } from '@/features/events/EventLayout'
import { SetupReminder } from './SetupGuide'

const TABS = [['', 'Pendientes'], ['/productos', 'Productos'], ['/pagina', 'Página'], ['/personas', 'Personas'], ['/evento', 'Evento']]

export function AdminLayout() {
  const context = useEvent()
  const { pathname } = useLocation()
  if (!context.isAdmin) return <Navigate to={context.base} replace />
  return (
    <>
      <h1 className="text-4xl">Organizar</h1>
      <nav aria-label="Organizar" className="-mx-4 mt-4 overflow-x-auto px-4 [scrollbar-width:none]">
        <ul className="flex min-w-max justify-between border-b-2 border-line">
          {TABS.map(([to, label]) => (
            <li key={label}>
              <NavLink to={`${context.base}/organizar${to}`} end={to === ''} className="-mb-0.5 flex min-h-12 items-center border-b-4 border-transparent px-0.5 text-sm text-soft sm:px-2 sm:text-base aria-[current=page]:border-accent aria-[current=page]:font-semibold aria-[current=page]:text-brand">{label}</NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-6">{!/\/organizar\/?$/.test(pathname) && <SetupReminder />}<Outlet context={context} /></div>
    </>
  )
}
