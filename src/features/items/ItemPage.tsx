import { ArrowLeft, ExternalLink, Gift, HandCoins } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AdminItemTools } from '@/features/admin/AdminItemTools'
import { GiftSheet } from '@/features/contributions/GiftSheet'
import { MoneySheet } from '@/features/contributions/MoneySheet'
import { useBoard, useItems } from '@/features/events/api'
import { useEvent, useMoney } from '@/features/events/EventLayout'
import { roomName } from '@/lib/labels'
import { hasPhoto, useItemPhoto } from '@/lib/photos'
import { EMPTY_BOARD, isCovered, itemProgress } from '@/lib/progress'
import { useTheme } from '@/lib/themes'
import { Meter, Notice } from '@/ui/Tile'
import { Button, ButtonLink } from '@/ui/controls'
import { Avatar, LoadError, Loading } from '@/ui/misc'
import { catalogPhoto } from './catalogPhoto'
import { collaborateText, CoveredTag, statusText } from './ItemRow'

export function ItemPage() {
  const money = useMoney()
  const theme = useTheme()
  const { event, base, isAdmin } = useEvent()
  const { itemId } = useParams()
  const items = useItems(event.id)
  const boards = useBoard(event.id)
  const [open, setOpen] = useState<'gift' | 'money' | null>(null)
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
  const progress = itemProgress(item, board)
  const published = item.approval === 'published'
  const canGift = published && progress.state === 'open'
  const canShare = published && (progress.state === 'open' || progress.state === 'partial') && progress.remaining !== null
  const people = board.gift ? [board.gift] : board.contributors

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
      ) : (
        <div className="mt-6 rounded-lg border-2 border-line bg-white p-4">
          {isCovered(progress) && <CoveredTag className="mb-2" />}
          <p className="font-display text-2xl font-bold">{statusText({ item, board, progress }, money, theme)}</p>
          {item.price_estimate !== null && progress.collected > 0 && (
            <div className="mt-3">
              <Meter fill={Math.min(1, progress.collected / item.price_estimate)} label="Plata reunida" />
              <p className="mt-2 text-soft">Juntamos {money.format(progress.collected)} de {money.format(item.price_estimate)}{board.declared > 0 && ` (${money.format(board.declared)} por confirmar)`}{board.fromPool > 0 && `. Del pozo común: ${money.format(board.fromPool)}`}</p>
            </div>
          )}
          {people.length > 0 && (
            <div className="mt-4 flex items-center gap-3">
              <span className="flex -space-x-2">{people.slice(0, 5).map((p, i) => <Avatar key={i} name={p.name} url={p.avatar} className="size-10 border-2 border-white" />)}</span>
              <span>{board.gift ? (board.gift.mine ? 'Gracias por el regalo' : `Gracias a ${board.gift.name}`) : collaborateText(people)}</span>
            </div>
          )}
        </div>
      )}

      {(canGift || canShare) && (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {canGift && <Button onClick={() => setOpen('gift')}><Gift size={20} />Lo regalo yo</Button>}
          {canShare && <Button variant={canGift ? 'secondary' : 'primary'} onClick={() => setOpen('money')}><HandCoins size={20} />Poner una parte</Button>}
        </div>
      )}
      {canGift && !canShare && <p className="mt-3 text-sm text-soft">Para poner una parte falta que se cargue el precio.</p>}

      {isAdmin && <AdminItemTools item={item} progress={progress} poolBalance={boards.data.pool.balance} />}
      {open === 'gift' && <GiftSheet item={item} onClose={() => setOpen(null)} />}
      {open === 'money' && <MoneySheet item={item} remaining={progress.remaining ?? 0} onClose={() => setOpen(null)} />}
    </>
  )
}
