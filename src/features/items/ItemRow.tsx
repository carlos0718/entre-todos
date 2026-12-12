import { Link } from 'react-router-dom'
import { formatMoney, joinNames } from '@/lib/format'
import { ROOMS } from '@/lib/labels'
import { EMPTY_BOARD, type ItemBoard, type ItemProgress } from '@/lib/progress'
import { usePhotoUrl } from '@/lib/photos'
import type { Item } from '@/lib/supabase'
import { Tile } from '@/ui/Tile'

export interface ItemRowData { item: Item; board?: ItemBoard; progress: ItemProgress }

export function statusText({ item, board = EMPTY_BOARD, progress }: ItemRowData): string {
  switch (progress.state) {
    case 'delivered': return 'Ya está en la casa'
    case 'bought': return 'Comprado'
    case 'gifted': return board.gift!.mine ? 'Lo regalás vos' : `Lo regala ${board.gift!.name}`
    case 'funded': return 'Plata reunida'
    case 'partial': return progress.remaining === null ? 'Ya hay aportes' : `Faltan ${formatMoney(progress.remaining)}`
    case 'open': return item.price_estimate ? `Cuesta ${formatMoney(item.price_estimate)}` : 'Precio a confirmar'
  }
}

/** "Ana, Beto y vos": la propia persona va al final y sin su nombre. */
export const peopleText = (people: { name: string; mine: boolean }[]) =>
  joinNames([...people.filter((p) => !p.mine).map((p) => p.name), ...(people.some((p) => p.mine) ? ['vos'] : [])])

export function collaborateText(people: { name: string; mine: boolean }[]): string {
  if (people.length === 1) return people[0].mine ? 'Colaborás vos' : `Colabora ${people[0].name}`
  return `Colaboran ${peopleText(people)}`
}

export function ItemRow({ base, ...row }: ItemRowData & { base: string }) {
  const { item, board, progress } = row
  const photo = usePhotoUrl(item.photo_path)
  return (
    <li>
      <Link to={`${base}/lista/${item.id}`} className="flex items-center gap-3.5 py-3 hover:bg-mist">
        <span className="relative size-18 shrink-0 overflow-hidden rounded-md border-2 border-grout">
          {photo ? <img src={photo} alt="" className="size-full object-cover" /> : <Tile fill={progress.fill} seed={item.name.length} className="size-full" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug">{item.name}</span>
          <span className={`block leading-snug ${progress.fill === 1 ? 'font-semibold text-bottle' : 'text-ink'}`}>{statusText(row)}</span>
          <span className="block text-sm text-soft">
            {ROOMS[item.room]}
            {board && board.contributors.length > 0 && !board.gift && `. Ponen una parte: ${peopleText(board.contributors)}`}
          </span>
        </span>
      </Link>
    </li>
  )
}
