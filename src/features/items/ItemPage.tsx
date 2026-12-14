import { ArrowLeft, ExternalLink, Gift, HandCoins, Users } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AdminItemTools } from '@/features/admin/AdminItemTools'
import { GiftSheet } from '@/features/contributions/GiftSheet'
import { MoneySheet } from '@/features/contributions/MoneySheet'
import { GiftActions, GiftPeople, LeaveGift } from '@/features/contributions/SharedGift'
import { useBoard, useItems } from '@/features/events/api'
import { ItemContacts } from '@/features/events/Contacts'
import { useEvent, useMoney } from '@/features/events/EventLayout'
import { roomName } from '@/lib/labels'
import { hasPhoto, useItemPhoto } from '@/lib/photos'
import { EMPTY_BOARD, isCovered, itemPeople, itemState } from '@/lib/progress'
import { useTheme } from '@/lib/themes'
import { Notice } from '@/ui/Tile'
import { Button, ButtonLink } from '@/ui/controls'
import { Faces, LoadError, Loading } from '@/ui/misc'
import { catalogPhoto } from './catalogPhoto'
import { collaborateText, CoveredTag, statusText } from './ItemRow'
import { ShareProduct } from './ShareProduct'

export function ItemPage() {
  const money = useMoney()
  const theme = useTheme()
  const { event, base, isAdmin } = useEvent()
  const { itemId } = useParams()
  const items = useItems(event.id)
  const boards = useBoard(event.id)
  const [open, setOpen] = useState<'gift' | 'shared' | 'money' | null>(null)
  const item = items.data?.find((i) => i.id === itemId)
  const own = useItemPhoto(item)
  const photo = own ?? (item && !hasPhoto(item) ? catalogPhoto(item) : undefined)
  const [broken, setBroken] = useState<string>()
  if (items.error || boards.error) return <LoadError onRetry={() => { items.refetch(); boards.refetch() }} />
  if (!items.data || !boards.data) return <Loading />
  if (!item) {
    return <div className="py-12 text-center"><p className="mb-5 text-lg">Este producto ya no está en la lista.</p><ButtonLink to={`${base}/lista`}>Ver la lista</ButtonLink></div>
  }

  const board = boards.data.items[item.id] ?? EMPTY_BOARD
  const state = itemState(item, board)
  const published = item.approval === 'published'
  const missing = published && state === 'open'
  const people = itemPeople(board)
  const gift = published ? board.gift : null
  const shared = gift?.shared ?? false
  // Mientras no se compró, alguien se puede sumar o salir
  const pending = item.purchase === 'pending'
  const status = shared && state === 'gifted' ? 'Regalo entre varios' : statusText({ item, board, state }, money, theme)

  return (
    <>
      <Link to={`${base}/lista`} className="-ml-1 inline-flex min-h-11 items-center gap-1.5 px-1 font-semibold text-brand"><ArrowLeft size={20} aria-hidden="true" />La lista</Link>
      {photo && photo !== broken && <img src={photo} alt={item.name} referrerPolicy="no-referrer" onError={() => setBroken(photo)} className="mt-2 max-h-96 w-full rounded-lg bg-white object-contain" />}
      <h1 className="mt-4 text-4xl">{item.name}</h1>
      <p className="mt-1 text-soft">{roomName(item.room, theme)}. {item.priority === 'essential' ? theme.essentialNeed : 'Puede esperar'}.</p>
      {item.description && <p className="mt-4 text-lg whitespace-pre-line">{item.description}</p>}
      {item.link && (
        <a href={item.link} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-11 items-center gap-2 font-semibold text-brand underline underline-offset-4">Ver dónde comprarlo<ExternalLink size={18} aria-hidden="true" /></a>
      )}

      {!published ? (
        <div className="mt-6"><Notice>{item.approval === 'suggested' ? 'Es una sugerencia. Falta que quien organiza la apruebe.' : 'Esta sugerencia no se sumó a la lista.'}</Notice></div>
      ) : (status || isCovered(state) || people.length > 0) && (
        <div className="mt-6 rounded-lg border-2 border-line bg-white p-4">
          {isCovered(state) && <CoveredTag className="mb-2" />}
          {status && <p className="font-display text-2xl font-bold">{status}</p>}
          {gift && shared ? <GiftPeople gift={gift} /> : people.length > 0 && (
            <div className="mt-4 flex items-center gap-3">
              <Faces people={people} max={5} size="size-14" />
              <span>{board.gift ? (board.gift.mine ? 'Gracias por el regalo' : `Gracias a ${board.gift.name}`) : collaborateText(people)}</span>
            </div>
          )}
        </div>
      )}

      {gift && pending && <GiftActions item={item} gift={gift} />}

      {missing && (
        <>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Button onClick={() => setOpen('gift')}><Gift size={20} aria-hidden="true" />Lo regalo yo</Button>
            <Button variant="secondary" onClick={() => setOpen('shared')}><Users size={20} aria-hidden="true" />Regalar entre varios</Button>
          </div>
          <p className="mt-3 text-soft"><b>Entre varios:</b> lo reservas, compartes el link y quien quiera toca «Me sumo». La plata la arreglan entre ustedes, fuera de la app.</p>
          {event.has_pool && (
            <div className="mt-5 border-t-2 border-line pt-4">
              <p className="mb-3 text-soft">¿Prefieres poner plata sin reservar nada? Aporta al pozo común y cuenta que te gustaría que sea para esto.</p>
              <Button variant="secondary" className="w-full" onClick={() => setOpen('money')}><HandCoins size={20} aria-hidden="true" />Aportar al pozo</Button>
            </div>
          )}
        </>
      )}

      {published && <ShareProduct item={item} join={shared && pending} primary={shared && pending && gift?.mine} />}
      {gift?.shared && gift.mine && pending && <LeaveGift item={item} />}
      {published && <ItemContacts itemName={item.name} />}

      {isAdmin && <AdminItemTools item={item} state={state} poolBalance={boards.data.pool.balance} />}
      {(open === 'gift' || open === 'shared') && <GiftSheet item={item} shared={open === 'shared'} onClose={() => setOpen(null)} />}
      {open === 'money' && <MoneySheet wish={item.name} onClose={() => setOpen(null)} />}
    </>
  )
}
