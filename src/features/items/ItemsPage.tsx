import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useBoard, useItems } from '@/features/events/api'
import { useEvent } from '@/features/events/EventLayout'
import { ROOM_KEYS, roomName } from '@/lib/labels'
import { isCovered, itemProgress } from '@/lib/progress'
import type { Room } from '@/lib/supabase'
import { useTheme } from '@/lib/themes'
import { ButtonLink, Chips } from '@/ui/controls'
import { LoadError, Loading, Section } from '@/ui/misc'
import { ItemRow } from './ItemRow'

// Van en el link (?ver=…), así el inicio puede abrir la lista ya filtrada y «Atrás» la deja como estaba
type Show = 'todo' | 'falta' | 'conseguido'

export function ItemsPage() {
  const { event, base, isAdmin } = useEvent()
  const theme = useTheme()
  const items = useItems(event.id)
  const board = useBoard(event.id)
  const [room, setRoom] = useState<Room | 'any'>('any')
  const [params, setParams] = useSearchParams()
  const show: Show = (['falta', 'conseguido'] as const).find((value) => value === params.get('ver')) ?? 'todo'
  if (items.error || board.error) return <LoadError onRetry={() => { items.refetch(); board.refetch() }} />
  if (!items.data || !board.data) return <Loading />

  const published = items.data.filter((item) => item.approval === 'published')
  const usedRooms = ROOM_KEYS.filter((key) => published.some((item) => item.room === key))
  const all = published
    .filter((item) => room === 'any' || item.room === room)
    .map((item) => ({ item, board: board.data.items[item.id], progress: itemProgress(item, board.data.items[item.id]) }))
  const covered = all.filter((row) => isCovered(row.progress))
  const missing = all.filter((row) => !isCovered(row.progress))
  const rows = { todo: all, falta: missing, conseguido: covered }[show]
  const groups = [
    { title: theme.essential, rows: rows.filter((row) => row.item.priority === 'essential') },
    { title: 'Más adelante', rows: rows.filter((row) => row.item.priority === 'later') },
  ].filter((group) => group.rows.length > 0)

  return (
    <>
      <h1 className="text-4xl">La lista</h1>
      <div className="mt-5 space-y-2">
        <Chips<Show> label="Mostrar" value={show} onChange={(value) => setParams(value === 'todo' ? {} : { ver: value }, { replace: true })}
          options={[{ value: 'todo', label: 'Todo' }, { value: 'falta', label: `Falta (${missing.length})` }, { value: 'conseguido', label: `Conseguido (${covered.length})` }]} />
        {usedRooms.length > 1 && (
          <Chips<Room | 'any'> label={theme.roomLabel} value={room} onChange={setRoom}
            options={[{ value: 'any', label: theme.anyRoom }, ...usedRooms.map((key) => ({ value: key, label: roomName(key, theme) }))]} />
        )}
      </div>

      {groups.map((group) => (
        <Section key={group.title} title={group.title}>
          <ul className="divide-y-2 divide-line border-y-2 border-line">{group.rows.map((row) => <ItemRow key={row.item.id} {...row} base={base} />)}</ul>
        </Section>
      ))}
      {groups.length === 0 && (
        <p className="py-12 text-center text-lg text-soft">{published.length === 0 ? 'Todavía no hay productos cargados.' : show === 'conseguido' ? 'Aquí todavía no hay nada conseguido. ¡Puedes empezar tú!' : '¡Aquí ya conseguimos todo!'}</p>
      )}

      <ButtonLink to={isAdmin ? `${base}/organizar/productos` : `${base}/sugerir`} variant="secondary" className="mt-8 w-full"><Plus size={20} />{isAdmin ? 'Agregar un producto' : 'Sugerir algo que falte'}</ButtonLink>
    </>
  )
}
