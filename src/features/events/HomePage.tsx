import { ChevronRight, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AccountMenu } from '@/features/auth/AccountMenu'
import { useAuth } from '@/features/auth/AuthProvider'
import { eventPath } from '@/lib/slug'
import { TileBand } from '@/ui/Tile'
import { ButtonLink } from '@/ui/controls'
import { LoadError, Loading } from '@/ui/misc'
import { useMyEvents } from './api'

export function HomePage() {
  const { user } = useAuth()
  const events = useMyEvents(user!.id)
  if (events.isPending) return <Loading />
  if (events.error) return <LoadError onRetry={() => events.refetch()} />

  return (
    <main className="mx-auto max-w-lg px-4 py-8">
      <div className="flex items-center justify-between gap-3"><h1 className="text-4xl">Mis eventos</h1><AccountMenu /></div>
      {events.data.length === 0 ? (
        <div className="mt-6">
          <TileBand fills={Array(8).fill(0)} />
          <p className="my-6 text-lg">Todavía no estás en ninguno. Si te invitaron, abre el link que te enviaron. Si vas a organizar tú, crea el primero.</p>
        </div>
      ) : (
        <ul className="my-6 divide-y-2 divide-line border-y-2 border-line">
          {events.data.map((event) => (
            <li key={event.id} className="flex items-center gap-2">
              <Link to={eventPath(event)} className="flex min-h-16 min-w-0 flex-1 items-center justify-between gap-3 py-3">
                <span className="min-w-0"><span className="block text-lg font-semibold">{event.name}</span><span className="text-soft">{event.family_name}</span></span>
                <ChevronRight aria-hidden="true" className="shrink-0 text-brand" />
              </Link>
              {event.isAdmin && <ButtonLink to={`${eventPath(event)}/organizar`} variant="secondary" className="shrink-0 px-3" aria-label={`Organizar ${event.name}`}>Organizar</ButtonLink>}
            </li>
          ))}
        </ul>
      )}
      <ButtonLink to="/nuevo" className="w-full"><Plus size={20} />Crear un evento</ButtonLink>
    </main>
  )
}
