import { useItems, useMyContributions } from '@/features/events/api'
import { useEvent } from '@/features/events/EventLayout'
import { ButtonLink } from '@/ui/controls'
import { LoadError, Loading } from '@/ui/misc'
import { ContributionCard } from './ContributionCard'

export function MyContributionsPage() {
  const { event, base, userId } = useEvent()
  const mine = useMyContributions(event.id, userId)
  const items = useItems(event.id)
  if (mine.error || items.error) return <LoadError onRetry={() => { mine.refetch(); items.refetch() }} />
  if (!mine.data || !items.data) return <Loading />
  const withMoney = event.has_pool || mine.data.some((c) => c.kind === 'money')
  const names = new Map(items.data.map((item) => [item.id, item.name]))

  return (
    <>
      <h1 className="text-4xl">Lo mío</h1>
      <p className="mt-2 text-soft">{withMoney ? 'El resto ve que colaboraste, pero no cuánto pusiste. Eso lo ven solo tú y quienes organizan.' : 'Lo que elegiste regalar.'}</p>
      {mine.data.length === 0 ? (
        <div className="py-10">
          <p className="mb-5 text-lg">Todavía no te sumaste con nada. En la lista hay cosas para todos los bolsillos.</p>
          <ButtonLink to={`${base}/lista`} className="w-full">Ver la lista</ButtonLink>
        </div>
      ) : (
        <ul className="mt-6 divide-y-2 divide-line border-y-2 border-line">
          {mine.data.map((c) => <ContributionCard key={c.id} contribution={c} itemName={c.item_id ? names.get(c.item_id) : undefined} />)}
        </ul>
      )}
    </>
  )
}
