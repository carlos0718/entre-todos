import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useBoard, useItems } from '@/features/events/api'
import { useEvent } from '@/features/events/EventLayout'
import { ROOM_KEYS, roomName } from '@/lib/labels'
import { isCovered, itemState } from '@/lib/progress'
import type { Room } from '@/lib/backend'
import { useTheme } from '@/lib/themes'
import { Button, ButtonLink, Chips, SearchField } from '@/ui/controls'
import { LoadError, Loading, Section } from '@/ui/misc'
import { ItemRow } from './ItemRow'
import { searchItems } from './search'

// Van en el link (?ver=…&buscar=…), así el inicio puede abrir la lista ya filtrada y «Atrás» la deja como estaba
type Show = 'todo' | 'falta' | 'conseguido'

export function ItemsPage() {
  const { event, base, isAdmin } = useEvent()
  const theme = useTheme()
  const items = useItems(event.id)
  const board = useBoard(event.id)
  const [room, setRoom] = useState<Room | 'any'>('any')
  const [params, setParams] = useSearchParams()
  const show: Show = (['falta', 'conseguido'] as const).find((value) => value === params.get('ver')) ?? 'todo'
  // El texto también se guarda aquí: si el campo dependiera solo del link, el cursor saltaría al escribir
  const [text, setText] = useState(params.get('buscar') ?? '')
  const setParam = (name: 'ver' | 'buscar', value: string) =>
    setParams((now) => { if (value) now.set(name, value); else now.delete(name); return now }, { replace: true })
  const search = (value: string) => { setText(value); setParam('buscar', value.trim()) }
  if (items.error || board.error) return <LoadError onRetry={() => { items.refetch(); board.refetch() }} />
  if (!items.data || !board.data) return <Loading />

  const published = items.data.filter((item) => item.approval === 'published')
  const usedRooms = ROOM_KEYS.filter((key) => published.some((item) => item.room === key))
  const found = searchItems(published, text, theme)
  const all = found
    .filter((item) => room === 'any' || item.room === room)
    .map((item) => ({ item, board: board.data.items[item.id], state: itemState(item, board.data.items[item.id]) }))
  const covered = all.filter((row) => isCovered(row.state))
  const missing = all.filter((row) => !isCovered(row.state))
  const rows = { todo: all, falta: missing, conseguido: covered }[show]
  const groups = [
    { title: theme.essential, rows: rows.filter((row) => row.item.priority === 'essential') },
    { title: 'Más adelante', rows: rows.filter((row) => row.item.priority === 'later') },
  ].filter((group) => group.rows.length > 0)

  return (
    <>
      <h1 className="text-4xl">La lista</h1>
      <div className="mt-5 space-y-2">
        {published.length > 0 && <SearchField label="Buscar un producto" value={text} onChange={search} />}
        <Chips<Show> label="Mostrar" value={show} onChange={(value) => setParam('ver', value === 'todo' ? '' : value)}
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
      {groups.length === 0 && text.trim() && (
        <div role="status" className="py-12 text-center text-lg text-soft">
          <p>{found.length > 0 ? `«${text.trim()}» está en la lista, pero no con estos filtros.` : `No encontramos «${text.trim()}» en la lista.`}</p>
          {found.length > 0 && <Button variant="quiet" className="mt-2" onClick={() => { setRoom('any'); setParam('ver', '') }}>Buscar en toda la lista</Button>}
        </div>
      )}
      {groups.length === 0 && !text.trim() && (
        <p className="py-12 text-center text-lg text-soft">{published.length === 0 ? 'Todavía no hay productos cargados.' : show === 'conseguido' ? 'Aquí todavía no hay nada conseguido. ¡Puedes empezar tú!' : '¡Aquí ya conseguimos todo!'}</p>
      )}

      <ButtonLink to={isAdmin ? `${base}/organizar/productos` : `${base}/sugerir`} variant="secondary" className="mt-8 w-full"><Plus size={20} />{isAdmin ? 'Agregar un producto' : 'Sugerir algo que falte'}</ButtonLink>
    </>
  )
}
