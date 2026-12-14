import { unwrap, useAction, useBoard } from '@/features/events/api'
import { useEvent, useMoney } from '@/features/events/EventLayout'
import { giftText } from '@/features/items/ItemRow'
import { formatDate } from '@/lib/format'
import { backend, type Contribution } from '@/lib/backend'
import { Button, ButtonLink } from '@/ui/controls'
import { ConfirmButton } from '@/ui/misc'

const STATUS: Record<Contribution['status'], string> = {
  reserved: 'Reservado', declared: 'Falta confirmar que llegó', confirmed: 'Confirmado', cancelled: 'Cancelado',
}

interface Props { contribution: Contribution; itemName?: string; person?: string; admin?: boolean }

/** Un aporte con su monto. Solo lo reciben su dueño y los admins: la base no entrega montos ajenos. */
export function ContributionCard({ contribution: c, itemName, person, admin = false }: Props) {
  const money = useMoney()
  const { base, userId } = useEvent()
  const board = useBoard(c.event_id)
  const gift = c.shared && c.item_id ? board.data?.items[c.item_id]?.gift : null
  const own = c.user_id === userId
  // En un regalo entre varios, cancelar quita solo a esta persona
  const cancelled = c.shared ? (own ? 'Saliste del regalo' : 'Ya no está en el regalo') : c.kind === 'gift' ? 'Producto liberado' : 'Aporte cancelado'
  const cancel = useAction(c.event_id, () => unwrap(backend.rpc('cancel_contribution', { p_id: c.id })), { done: cancelled })
  const confirm = useAction(c.event_id, () => unwrap(backend.rpc('confirm_contribution', { p_id: c.id })), { done: 'Transferencia confirmada' })
  const destination = itemName ?? 'Pozo común'
  const canCancel = admin || c.status !== 'confirmed'

  return (
    <li className="py-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 font-semibold">{person ?? destination}</p>
        <p className="shrink-0 font-semibold">{c.kind === 'money' ? money.format(c.amount!) : c.shared ? 'Regalo entre varios' : 'Regalo entero'}</p>
      </div>
      <p className="text-soft">{person && `${destination}. `}{STATUS[c.status]}. {formatDate(c.created_at)}</p>
      {gift && <p className="mt-1">{giftText(gift)}</p>}
      {own && !admin && c.kind === 'gift' && c.item_id && (
        <ButtonLink to={`${base}/lista/${c.item_id}`} variant="quiet" className="-ml-5">{c.shared ? 'Ver e invitar' : 'Ver el producto'}</ButtonLink>
      )}
      {c.wish && <p className="mt-1">{admin ? 'Le' : 'Te'} gustaría que se use para: <b>{c.wish}</b></p>}
      {c.note && <p className="mt-1">“{c.note}”</p>}
      {(canCancel || (admin && c.status === 'declared')) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {admin && c.status === 'declared' && <Button busy={confirm.isPending} onClick={() => confirm.mutate()}>Llegó, confirmar</Button>}
          {canCancel && (
            <ConfirmButton busy={cancel.isPending} onConfirm={() => cancel.mutate()}
              question={c.shared ? `${own ? 'Sales' : `${person} sale`} del regalo y las demás personas siguen. Si no queda nadie, el producto vuelve a quedar disponible.` : c.kind === 'gift' ? 'El producto vuelve a quedar disponible para otra persona.' : admin ? `¿Cancelar el aporte de ${person}? Si la plata llegó, vas a tener que devolvérsela por tu cuenta.` : 'Si ya transferiste, habla primero con quien organiza para que te la devuelva.'}>
              {c.shared ? (own ? 'Salir del regalo' : 'Quitar del regalo') : c.kind === 'gift' ? 'Liberar' : admin && c.status === 'declared' ? 'No llegó' : 'Cancelar aporte'}
            </ConfirmButton>
          )}
        </div>
      )}
    </li>
  )
}
