import { UserPlus, Users } from 'lucide-react'
import { unwrap, useAction, useMyContributions } from '@/features/events/api'
import { useEvent } from '@/features/events/EventLayout'
import { backend, type Item } from '@/lib/backend'
import { giftPeople, type Gift } from '@/lib/progress'
import { Button } from '@/ui/controls'
import { Avatar, ConfirmButton } from '@/ui/misc'

/** Quiénes participan de un regalo entre varios, con su foto. */
export function GiftPeople({ gift }: { gift: Gift }) {
  return (
    <ul aria-label="Quiénes participan" className="mt-4 space-y-2">
      {giftPeople(gift).map((person, i) => (
        <li key={i} className="flex items-center gap-3">
          <Avatar name={person.name} url={person.avatar} className="size-12" />
          <span className="min-w-0 break-words">{person.name}{person.mine && <b> (tú)</b>}</span>
        </li>
      ))}
    </ul>
  )
}

/** Lo que se puede hacer con un regalo que todavía no se compró: sumarse o abrirlo a otros. */
export function GiftActions({ item, gift }: { item: Item; gift: Gift }) {
  const join = useAction(item.event_id, () => unwrap(backend.rpc('join_gift', { p_item_id: item.id })), { done: '¡Te sumaste al regalo!' })
  const open = useAction(item.event_id, () => unwrap(backend.rpc('open_gift', { p_item_id: item.id })), { done: 'Listo. Ahora comparte el link para que se sumen.' })

  if (gift.shared && gift.mine) {
    return <p className="mt-5 text-lg">Ya estás en este regalo. Comparte el link para que se sume más gente. La plata y quién lo compra lo arreglan entre ustedes, fuera de la app.</p>
  }
  if (gift.shared) {
    return (
      <div className="mt-5">
        <Button className="w-full" busy={join.isPending} onClick={() => join.mutate()}><UserPlus size={20} aria-hidden="true" />Me sumo</Button>
        <p className="mt-2 text-soft">Es un regalo entre varios. Al sumarte, el resto ve tu nombre. La plata la arreglan entre ustedes, fuera de la app.</p>
      </div>
    )
  }
  if (!gift.mine) return null
  return (
    <div className="mt-5">
      <Button variant="secondary" className="w-full" busy={open.isPending} onClick={() => open.mutate()}><Users size={20} aria-hidden="true" />Abrir para que otros se sumen</Button>
      <p className="mt-2 text-soft">¿Mejor entre varios? Ábrelo, comparte el link y quien quiera toca «Me sumo». La plata la arreglan entre ustedes, fuera de la app.</p>
    </div>
  )
}

/** Salir de un regalo entre varios es cancelar el aporte propio. Los demás siguen. */
export function LeaveGift({ item }: { item: Item }) {
  const { userId } = useEvent()
  const mine = useMyContributions(item.event_id, userId)
  const own = mine.data?.find((c) => c.item_id === item.id && c.kind === 'gift' && c.status === 'reserved')
  const leave = useAction(item.event_id, (id: string) => unwrap(backend.rpc('cancel_contribution', { p_id: id })), { done: 'Saliste del regalo' })
  if (!own) return null
  return (
    <div className="mt-6">
      <ConfirmButton busy={leave.isPending} onConfirm={() => leave.mutate(own.id)} question="Sales del regalo y las demás personas siguen. Si no queda nadie, el producto vuelve a quedar disponible.">Salir del regalo</ConfirmButton>
    </div>
  )
}
