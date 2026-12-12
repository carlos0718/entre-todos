import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useBoard, useItems } from '@/features/events/api'
import { useEvent } from '@/features/events/EventLayout'
import { ROOMS, ROOM_KEYS } from '@/lib/labels'
import { isCovered, itemProgress } from '@/lib/progress'
import type { Room } from '@/lib/supabase'
import { ButtonLink, Chips } from '@/ui/controls'
import { LoadError, Loading, Section } from '@/ui/misc'
import { ItemRow } from './ItemRow'

type Show = 'missing' | 'all'

export function ItemsPage() {
  const { event, base, isAdmin } = useEvent()
  const items = useItems(event.id)
  const board = useBoard(event.id)
  const [room, setRoom] = useState<Room | 'any'>('any')
  const [show, setShow] = useState<Show>('missing')
  if (items.error || board.error) return <LoadError onRetry={() => { items.refetch(); board.refetch() }} />
  if (!items.data || !board.data) return <Loading />

  const published = items.data.filter((item) => item.approval === 'published')
  const usedRooms = ROOM_KEYS.filter((key) => published.some((item) => item.room === key))
  const rows = published
    .filter((item) => room === 'any' || item.room === room)
    .map((item) => ({ item, board: board.data.items[item.id], progress: itemProgress(item, board.data.items[item.id]) }))
    .filter((row) => show === 'all' || !isCovered(row.progress))
  const groups = [
    { title: 'Para mudarse', rows: rows.filter((row) => row.item.priority === 'essential') },
    { title: 'Más adelante', rows: rows.filter((row) => row.item.priority === 'later') },
  ].filter((group) => group.rows.length > 0)

  return (
    <>
      <h1 className="text-4xl">La lista</h1>
      <div className="mt-5 space-y-2">
        <Chips<Show> label="Mostrar" value={show} onChange={setShow} options={[{ value: 'missing', label: 'Lo que falta' }, { value: 'all', label: 'Todo' }]} />
        {usedRooms.length > 1 && (
          <Chips<Room | 'any'> label="Ambiente" value={room} onChange={setRoom}
            options={[{ value: 'any', label: 'Todos los ambientes' }, ...usedRooms.map((key) => ({ value: key, label: ROOMS[key] }))]} />
        )}
      </div>

      {groups.map((group) => (
        <Section key={group.title} title={group.title}>
          <ul className="divide-y-2 divide-grout border-y-2 border-grout">{group.rows.map((row) => <ItemRow key={row.item.id} {...row} base={base} />)}</ul>
        </Section>
      ))}
      {groups.length === 0 && (
        <p className="py-12 text-center text-lg text-soft">{published.length === 0 ? 'Todavía no hay productos cargados.' : 'Acá no falta nada. Probá con otro ambiente o mirá todo.'}</p>
      )}

      <ButtonLink to={isAdmin ? `${base}/organizar/productos` : `${base}/sugerir`} variant="secondary" className="mt-8 w-full"><Plus size={20} />{isAdmin ? 'Agregar un producto' : 'Sugerir algo que falte'}</ButtonLink>
    </>
  )
}
