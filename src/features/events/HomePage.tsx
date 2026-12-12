import { ChevronRight, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/features/auth/AuthProvider'
import { eventPath } from '@/lib/slug'
import { TileBand } from '@/ui/Tile'
import { Button, ButtonLink } from '@/ui/controls'
import { LoadError, Loading } from '@/ui/misc'
import { useMyEvents } from './api'

export function HomePage() {
  const { signOut } = useAuth()
  const events = useMyEvents()
  if (events.isPending) return <Loading />
  if (events.error) return <LoadError onRetry={() => events.refetch()} />

  return (
    <main className="mx-auto max-w-lg px-4 py-8">
      <h1 className="text-4xl">Mis eventos</h1>
      {events.data.length === 0 ? (
        <div className="mt-6">
          <TileBand fills={Array(8).fill(0)} />
          <p className="my-6 text-lg">Todavía no estás en ninguno. Si te invitaron, abrí el link que te mandaron. Si vas a organizar vos, creá el primero.</p>
        </div>
      ) : (
        <ul className="my-6 divide-y-2 divide-grout border-y-2 border-grout">
          {events.data.map((event) => (
            <li key={event.id}>
              <Link to={eventPath(event)} className="flex min-h-16 items-center justify-between gap-3 py-3">
                <span className="min-w-0"><span className="block text-lg font-semibold">{event.name}</span><span className="text-soft">{event.family_name}</span></span>
                <ChevronRight aria-hidden="true" className="shrink-0 text-bottle" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <ButtonLink to="/nuevo" className="w-full"><Plus size={20} />Crear un evento</ButtonLink>
      <Button variant="quiet" className="mt-4 w-full" onClick={signOut}>Cerrar sesión</Button>
    </main>
  )
}
