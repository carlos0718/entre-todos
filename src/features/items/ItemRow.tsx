import { Camera, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { joinNames } from '@/lib/format'
import { useMoney } from '@/features/events/EventLayout'
import type { Money } from '@/lib/currency'
import { roomName } from '@/lib/labels'
import { EMPTY_BOARD, isCovered, type ItemBoard, type ItemProgress } from '@/lib/progress'
import type { Item } from '@/lib/supabase'
import { useTheme, type Theme } from '@/lib/themes'
import { Meter } from '@/ui/Tile'
import { ItemThumb } from './ItemThumb'

export interface ItemRowData { item: Item; board?: ItemBoard; progress: ItemProgress }

export function statusText({ item, board = EMPTY_BOARD, progress }: ItemRowData, money: Money, theme: Theme): string {
  switch (progress.state) {
    case 'delivered': return theme.delivered
    case 'bought': return 'Comprado'
    case 'gifted': return board.gift!.mine ? 'Lo regalas tú' : `Lo regala ${board.gift!.name}`
    case 'funded': return board.declared > 0 ? 'Plata reunida, falta confirmarla' : 'Plata reunida'
    case 'partial': return progress.remaining === null ? 'Ya hay aportes' : `Faltan ${money.format(progress.remaining)}`
    case 'open': return item.price_estimate ? `Cuesta ${money.format(item.price_estimate)}` : 'Precio a confirmar'
  }
}

/** "Ana, Beto y tú": la propia persona va al final y sin su nombre. */
export const peopleText = (people: { name: string; mine: boolean }[], me = 'tú') =>
  joinNames([...people.filter((p) => !p.mine).map((p) => p.name), ...(people.some((p) => p.mine) ? [me] : [])])

export function collaborateText(people: { name: string; mine: boolean }[]): string {
  if (people.length === 1) return people[0].mine ? 'Colaboras tú' : `Colabora ${people[0].name}`
  return `Colaboran ${peopleText(people)}`
}

/** Quiénes hicieron posible algo ya conseguido, si el estado no lo dice. */
export function thanksText({ board = EMPTY_BOARD, progress }: ItemRowData): string | null {
  if (progress.state === 'gifted') return null
  const people = board.gift ? [board.gift] : board.contributors
  if (people.length === 0) return null
  // «Gracias a Ana y a ti», pero «Gracias a ti» si fue solo esa persona
  return `Gracias a ${peopleText(people, people.length === 1 ? 'ti' : 'a ti')}`
}

export const CoveredTag = ({ className = '' }: { className?: string }) => (
  <span className={`inline-flex w-fit items-center gap-1 rounded-md bg-accent px-2 py-0.5 text-sm font-semibold text-ink ${className}`}><Check size={16} strokeWidth={3} aria-hidden="true" />¡Conseguido!</span>
)

/** Con onImage (panel) la miniatura es un botón aparte, para cambiar la imagen sin entrar al producto. */
export function ItemRow({ base, onImage, ...row }: ItemRowData & { base: string; onImage?: () => void }) {
  const money = useMoney()
  const theme = useTheme()
  const { item, board, progress } = row
  const covered = isCovered(progress)
  const thanks = covered && thanksText(row)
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
          <span className={`block leading-snug ${covered ? 'font-semibold text-brand' : 'text-ink'}`}>{statusText(row, money, theme)}</span>
          <span className="block text-sm text-soft">
            {roomName(item.room, theme)}
            {thanks && `. ${thanks}`}
            {!covered && board && board.contributors.length > 0 && `. Ponen una parte: ${peopleText(board.contributors)}`}
          </span>
          {progress.state === 'partial' && <span className="mt-1.5 block"><Meter fill={progress.fill} label={`Reunido para ${item.name}`} /></span>}
        </span>
      </Link>
    </li>
  )
}
