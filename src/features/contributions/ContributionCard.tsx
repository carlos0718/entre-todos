import { unwrap, useAction } from '@/features/events/api'
import { useMoney } from '@/features/events/EventLayout'
import { formatDate } from '@/lib/format'
import { backend, type Contribution } from '@/lib/backend'
import { Button } from '@/ui/controls'
import { ConfirmButton } from '@/ui/misc'

const STATUS: Record<Contribution['status'], string> = {
  reserved: 'Reservado', declared: 'Falta confirmar que llegó', confirmed: 'Confirmado', cancelled: 'Cancelado',
}

interface Props { contribution: Contribution; itemName?: string; person?: string; admin?: boolean }

/** Un aporte con su monto. Solo lo reciben su dueño y los admins: la base no entrega montos ajenos. */
export function ContributionCard({ contribution: c, itemName, person, admin = false }: Props) {
  const money = useMoney()
  const cancel = useAction(c.event_id, () => unwrap(backend.rpc('cancel_contribution', { p_id: c.id })), { done: c.kind === 'gift' ? 'Producto liberado' : 'Aporte cancelado' })
  const confirm = useAction(c.event_id, () => unwrap(backend.rpc('confirm_contribution', { p_id: c.id })), { done: 'Transferencia confirmada' })
  const destination = itemName ?? 'Pozo común'
  const canCancel = admin || c.status !== 'confirmed'

  return (
    <li className="py-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 font-semibold">{person ?? destination}</p>
        <p className="shrink-0 font-semibold">{c.kind === 'gift' ? 'Regalo entero' : money.format(c.amount!)}</p>
      </div>
      <p className="text-soft">{person && `${destination}. `}{STATUS[c.status]}. {formatDate(c.created_at)}</p>
      {c.wish && <p className="mt-1">{admin ? 'Le' : 'Te'} gustaría que se use para: <b>{c.wish}</b></p>}
      {c.note && <p className="mt-1">“{c.note}”</p>}
      {(canCancel || (admin && c.status === 'declared')) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {admin && c.status === 'declared' && <Button busy={confirm.isPending} onClick={() => confirm.mutate()}>Llegó, confirmar</Button>}
          {canCancel && (
            <ConfirmButton busy={cancel.isPending} onConfirm={() => cancel.mutate()}
              question={c.kind === 'gift' ? 'El producto vuelve a quedar disponible para otra persona.' : admin ? `¿Cancelar el aporte de ${person}? Si la plata llegó, vas a tener que devolvérsela por tu cuenta.` : 'Si ya transferiste, habla primero con quien organiza para que te la devuelva.'}>
              {c.kind === 'gift' ? 'Liberar' : admin && c.status === 'declared' ? 'No llegó' : 'Cancelar aporte'}
            </ConfirmButton>
          )}
        </div>
      )}
    </li>
  )
}
