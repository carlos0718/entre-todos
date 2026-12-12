import { useAuth } from '@/features/auth/AuthProvider'
import { useItems, useMyContributions } from '@/features/events/api'
import { useEvent } from '@/features/events/EventLayout'
import { Button, ButtonLink } from '@/ui/controls'
import { LoadError, Loading } from '@/ui/misc'
import { ContributionCard } from './ContributionCard'

export function MyContributionsPage() {
  const { event, base, userId } = useEvent()
  const { signOut } = useAuth()
  const mine = useMyContributions(event.id, userId)
  const items = useItems(event.id)
  if (mine.error || items.error) return <LoadError onRetry={() => { mine.refetch(); items.refetch() }} />
  if (!mine.data || !items.data) return <Loading />
  const names = new Map(items.data.map((item) => [item.id, item.name]))

  return (
    <>
      <h1 className="text-4xl">Lo mío</h1>
      <p className="mt-2 text-soft">El resto ve que colaboraste, pero no cuánto pusiste. Eso lo ven solo vos y quienes organizan.</p>
      {mine.data.length === 0 ? (
        <div className="py-10">
          <p className="mb-5 text-lg">Todavía no te sumaste con nada. En la lista hay cosas para todos los bolsillos.</p>
          <ButtonLink to={`${base}/lista`} className="w-full">Ver la lista</ButtonLink>
        </div>
      ) : (
        <ul className="mt-6 divide-y-2 divide-grout border-y-2 border-grout">
          {mine.data.map((c) => <ContributionCard key={c.id} contribution={c} itemName={c.item_id ? names.get(c.item_id) : undefined} />)}
        </ul>
      )}
      <div className="mt-10 flex flex-col gap-1">
        <ButtonLink to="/" variant="quiet">Ver mis otros eventos</ButtonLink>
        <Button variant="quiet" onClick={signOut}>Cerrar sesión</Button>
      </div>
    </>
  )
}
