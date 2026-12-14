import { useState } from 'react'
import { ContributionCard } from '@/features/contributions/ContributionCard'
import { unwrap, useAction, useAllContributions, useItems, useMembers } from '@/features/events/api'
import { useEvent, useMoney } from '@/features/events/EventLayout'
import { ItemForm } from '@/features/items/ItemForm'
import { roomName } from '@/lib/labels'
import { useTheme } from '@/lib/themes'
import { backend, type Item } from '@/lib/backend'
import { Sheet } from '@/ui/Sheet'
import { Notice } from '@/ui/Tile'
import { Button, ButtonLink } from '@/ui/controls'
import { LoadError, Loading, Section } from '@/ui/misc'
import { InvitePanel } from './InvitePanel'
import { SetupGuide } from './SetupGuide'
import { useSetup } from './setup'

export function PendingPage() {
  const money = useMoney()
  const theme = useTheme()
  const { event, base } = useEvent()
  const contributions = useAllContributions(event.id)
  const items = useItems(event.id)
  const members = useMembers(event.id)
  const { setup, isPending: setupPending } = useSetup(event)
  const [reviewing, setReviewing] = useState<Item | null>(null)
  const reject = useAction(event.id, (id: string) => unwrap(backend.from('items').update({ approval: 'rejected' }).eq('id', id).select('id').single()), { done: 'Sugerencia descartada' })
  if (contributions.error || items.error) return <LoadError onRetry={() => { contributions.refetch(); items.refetch() }} />
  if (!contributions.data || !items.data || setupPending) return <Loading />

  const itemNames = new Map(items.data.map((item) => [item.id, item.name]))
  const people = new Map(members.data?.map((m) => [m.profile.id, m.profile.full_name]))
  const transfers = contributions.data.filter((c) => c.status === 'declared')
  const suggestions = items.data.filter((item) => item.approval === 'suggested')
  const history = contributions.data.filter((c) => c.status !== 'declared')

  return (
    <>
      {setup && <SetupGuide setup={setup} />}
      {!setup && event.has_pool && !event.payment_alias && <div className="mb-4"><Notice tone="warm"><p className="mb-2">Falta indicar a dónde transferir ({money.account}).</p><ButtonLink to={`${base}/organizar/evento#transferir`} variant="accent">Cargar datos</ButtonLink></Notice></div>}
      {!setup && <InvitePanel />}

      {/* Mientras dura la guía, las secciones vacías solo distraen */}
      {((!setup && event.has_pool) || transfers.length > 0) && <Section title="Transferencias por confirmar">
        {transfers.length === 0 ? <p className="text-soft">No hay ninguna. Cuando alguien avise que transfirió, aparece aquí.</p> : (
          <ul className="divide-y-2 divide-line border-y-2 border-line">
            {transfers.map((c) => <ContributionCard key={c.id} contribution={c} itemName={c.item_id ? itemNames.get(c.item_id) : undefined} person={c.person.full_name} admin />)}
          </ul>
        )}
      </Section>}

      {(!setup || suggestions.length > 0) && <Section title="Sugerencias">
        {suggestions.length === 0 ? <p className="text-soft">No hay ninguna por revisar.</p> : (
          <ul className="divide-y-2 divide-line border-y-2 border-line">
            {suggestions.map((item) => (
              <li key={item.id} className="py-4">
                <p className="font-semibold">{item.name}</p>
                <p className="text-soft">{roomName(item.room, theme)}{item.price_estimate && `. ${money.format(item.price_estimate)}`}. La sugirió {people.get(item.created_by) ?? 'alguien que ya no está'}</p>
                {item.description && <p className="mt-1">{item.description}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button onClick={() => setReviewing(item)}>Revisar y sumar</Button>
                  <Button variant="quiet" busy={reject.isPending} onClick={() => reject.mutate(item.id)}>Descartar</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>}

      {history.length > 0 && (
        <details className="mt-9">
          <summary className="min-h-11 py-2 font-display text-xl font-bold">Todos los aportes ({history.length})</summary>
          <ul className="divide-y-2 divide-line border-y-2 border-line">
            {history.map((c) => <ContributionCard key={c.id} contribution={c} itemName={c.item_id ? itemNames.get(c.item_id) : undefined} person={c.person.full_name} admin />)}
          </ul>
        </details>
      )}
      {reviewing && <Sheet title="Sumar a la lista" onClose={() => setReviewing(null)}><ItemForm eventId={event.id} item={reviewing} mode="publish" onDone={() => setReviewing(null)} /></Sheet>}
    </>
  )
}
