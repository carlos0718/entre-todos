import { Camera, Check, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { joinNames } from '@/lib/format'
import { useMoney } from '@/features/events/EventLayout'
import type { Money } from '@/lib/currency'
import { roomName } from '@/lib/labels'
import { EMPTY_BOARD, giftPeople, isCovered, itemPeople, type Gift, type ItemBoard, type ItemState } from '@/lib/progress'
import type { Item } from '@/lib/backend'
import { useTheme, type Theme } from '@/lib/themes'
import { Faces } from '@/ui/misc'
import { ItemThumb } from './ItemThumb'

export interface ItemRowData { item: Item; board?: ItemBoard; state: ItemState }

/** Vacío si el producto está libre y no tiene precio: el precio es opcional y no hace falta decir nada. */
export function statusText({ item, board = EMPTY_BOARD, state }: ItemRowData, money: Money, theme: Theme): string {
  switch (state) {
    case 'delivered': return theme.delivered
    case 'bought': return 'Comprado'
    case 'gifted': return giftText(board.gift!)
    case 'pool': return 'Se compra con el pozo común'
    case 'open': return item.price_estimate ? `Cuesta ${money.format(item.price_estimate)}` : ''
  }
}

/** "Ana, Beto y tú": la propia persona va al final y sin su nombre. */
export const peopleText = (people: { name: string; mine: boolean }[], me = 'tú') =>
  joinNames([...people.filter((p) => !p.mine).map((p) => p.name), ...(people.some((p) => p.mine) ? [me] : [])])

/** Quién regala, en una línea. Entre varios nombra hasta tres; si son más, resume. */
export function giftText(gift: Gift): string {
  if (!gift.shared) return gift.mine ? 'Lo regalas tú' : `Lo regala ${gift.name}`
  const people = giftPeople(gift)
  if (people.length === 1) return `Entre varios: por ahora ${people[0].mine ? 'tú' : people[0].name}`
  if (people.length <= 3) return `Lo regalan ${peopleText(people)}`
  if (people.some((p) => p.mine)) return `Lo regalan tú y ${people.length - 1} más`
  return `Lo regalan ${people[0].name}, ${people[1].name} y ${people.length - 2} más`
}

export function collaborateText(people: { name: string; mine: boolean }[]): string {
  if (people.length === 1) return people[0].mine ? 'Colaboras tú' : `Colabora ${people[0].name}`
  return `Colaboran ${peopleText(people)}`
}

/** Quiénes hicieron posible algo ya conseguido, si el estado no lo dice. */
export function thanksText({ board = EMPTY_BOARD, state }: ItemRowData): string | null {
  if (state === 'gifted' || state === 'pool') return null
  const people = itemPeople(board)
  if (people.length === 0) return board.fromPool > 0 ? 'Con el pozo común' : null
  // «Gracias a Ana y a ti», pero «Gracias a ti» si fue solo esa persona
  return `Gracias a ${peopleText(people, people.length === 1 ? 'ti' : 'a ti')}`
}

export const CoveredTag = ({ className = '' }: { className?: string }) => (
  <span className={`inline-flex w-fit items-center gap-1 rounded-md bg-accent px-2 py-0.5 text-sm font-semibold text-ink ${className}`}><Check size={16} strokeWidth={3} aria-hidden="true" />¡Conseguido!</span>
)

/** En el panel la miniatura (onImage) y la estrella (onImportant) son botones aparte, para cambiar el producto sin entrar. */
export function ItemRow({ base, onImage, onImportant, ...row }: ItemRowData & { base: string; onImage?: () => void; onImportant?: () => void }) {
  const money = useMoney()
  const theme = useTheme()
  const { item, state } = row
  const covered = isCovered(state)
  const thanks = covered && thanksText(row)
  const status = statusText(row, money, theme)
  return (
    <li className={onImage && 'flex items-center gap-3.5'}>
      {onImage && (
        <button type="button" onClick={onImage} aria-label={`Cambiar la imagen de ${item.name}`} className="relative shrink-0 rounded-md">
          <ItemThumb item={item} color={item.name.length} className="size-18 rounded-md" iconClass="size-9" />
          <span aria-hidden="true" className="absolute -right-1.5 -bottom-1.5 grid size-7 place-items-center rounded-full border-2 border-paper bg-brand text-white"><Camera size={15} /></span>
        </button>
      )}
      <Link to={`${base}/lista/${item.id}`} className="flex min-w-0 flex-1 items-center gap-3.5 py-3 hover:bg-tint">
        {!onImage && <ItemThumb item={item} color={item.name.length} className="size-18 rounded-md" iconClass="size-9" />}
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug">{item.name}</span>
          {covered && <CoveredTag className="my-1" />}
          {status && <span className={`block leading-snug ${covered ? 'font-semibold text-brand' : 'text-ink'}`}>{status}</span>}
          <span className="block text-sm text-soft">
            {roomName(item.room, theme)}
            {thanks && `. ${thanks}`}
          </span>
        </span>
        <Faces people={itemPeople(row.board)} size="size-11" />
      </Link>
      {onImportant && (
        <button type="button" onClick={onImportant} aria-pressed={item.important} aria-label={`Importante: ${item.name}`} className={`grid size-11 shrink-0 place-items-center rounded-full hover:bg-tint ${item.important ? 'text-brand' : 'text-soft'}`}>
          <Star size={24} aria-hidden="true" className={item.important ? 'fill-accent' : ''} />
        </button>
      )}
    </li>
  )
}
