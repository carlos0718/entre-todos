import { Link } from 'react-router-dom'
import { useMoney } from '@/features/events/EventLayout'
import { useTheme } from '@/lib/themes'
import { isCovered, itemPeople } from '@/lib/progress'
import { Faces } from '@/ui/misc'
import { CoveredTag, statusText, thanksText, type ItemRowData } from './ItemRow'
import { ItemThumb } from './ItemThumb'

/** Producto en el inicio: algo que falta o algo ya conseguido. */
export function ItemCard({ base, index, ...row }: ItemRowData & { base: string; index: number }) {
  const money = useMoney()
  const theme = useTheme()
  const { item, state } = row
  const covered = isCovered(state)
  const thanks = covered && thanksText(row)
  const status = statusText(row, money, theme)
  return (
    <li>
      <Link to={`${base}/lista/${item.id}`} className="relative block">
        <span className="relative block">
          <ItemThumb item={item} color={index} className="aspect-[5/4] w-full rounded-xl" iconClass="size-16" />
          <Faces people={itemPeople(row.board)} size="size-11" className="absolute right-2 bottom-2" />
        </span>
        {covered && <CoveredTag className="absolute top-2 left-2" />}
        <span className="mt-2 block leading-snug font-semibold">{item.name}</span>
        {status && <span className={`block leading-snug ${covered ? 'font-semibold text-brand' : 'text-soft'}`}>{status}</span>}
        {thanks && <span className="block text-sm leading-snug text-soft">{thanks}</span>}
      </Link>
    </li>
  )
}
