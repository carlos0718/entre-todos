import { Link } from 'react-router-dom'
import { useMoney } from '@/features/events/EventLayout'
import { useTheme } from '@/lib/themes'
import { isCovered } from '@/lib/progress'
import { Meter } from '@/ui/Tile'
import { CoveredTag, statusText, thanksText, type ItemRowData } from './ItemRow'
import { ItemThumb } from './ItemThumb'

/** Producto en el inicio: algo que falta o algo ya conseguido. */
export function ItemCard({ base, index, ...row }: ItemRowData & { base: string; index: number }) {
  const money = useMoney()
  const theme = useTheme()
  const { item, progress } = row
  const covered = isCovered(progress)
  const thanks = covered && thanksText(row)
  return (
    <li>
      <Link to={`${base}/lista/${item.id}`} className="relative block">
        <ItemThumb item={item} color={index} className="aspect-[5/4] w-full rounded-xl" iconClass="size-16" />
        {covered && <CoveredTag className="absolute top-2 left-2" />}
        <span className="mt-2 block leading-snug font-semibold">{item.name}</span>
        <span className={`block leading-snug ${covered ? 'font-semibold text-brand' : 'text-soft'}`}>{statusText(row, money, theme)}</span>
        {thanks && <span className="block text-sm leading-snug text-soft">{thanks}</span>}
      </Link>
      {progress.state === 'partial' && <div className="mt-1.5"><Meter fill={progress.fill} label={`Reunido para ${item.name}`} /></div>}
    </li>
  )
}
