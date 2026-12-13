import { Check } from 'lucide-react'
import { useState } from 'react'
import { unwrap, useAction } from '@/features/events/api'
import { suggestedDrawing } from '@/features/items/itemIcon'
import { DrawingTile } from '@/features/items/ItemThumb'
import { roomName } from '@/lib/labels'
import { slugify } from '@/lib/slug'
import { supabase, type Item } from '@/lib/supabase'
import { catalogItems, useTheme } from '@/lib/themes'
import { Sheet } from '@/ui/Sheet'
import { Button } from '@/ui/controls'

/** Productos precargados de la plantilla, por categoría: se marcan los que hacen falta y se suman todos juntos. */
export function CatalogSheet({ eventId, items, onClose }: { eventId: string; items: Item[]; onClose: () => void }) {
  const theme = useTheme()
  const [picked, setPicked] = useState<string[]>([])
  const taken = new Set(items.filter((item) => item.approval !== 'rejected').map((item) => slugify(item.name)))
  const catalog = catalogItems(theme)
  const add = useAction(eventId, async () => {
    const chosen = catalog.filter((item) => picked.includes(item.name))
    await unwrap(supabase.from('items').insert(chosen.map((item) => ({ ...item, event_id: eventId, approval: 'published' as const }))).select('id'))
    onClose()
  }, { done: picked.length === 1 ? 'Producto agregado' : 'Productos agregados' })
  const toggle = (name: string) => setPicked((now) => (now.includes(name) ? now.filter((other) => other !== name) : [...now, name]))

  return (
    <Sheet title="Elegir del catálogo" onClose={onClose}>
      <p className="text-soft">Marca lo que haga falta. Después le pones precio y, si quieres, una foto.</p>
      {theme.rooms.map((room) => {
        const options = catalog.filter((item) => item.room === room)
        if (options.length === 0) return null
        return (
          <fieldset key={room} className="mt-6">
            <legend className="mb-2 font-display text-lg font-bold">{roomName(room, theme)}</legend>
            <ul className="grid grid-cols-3 gap-x-2.5 gap-y-4 sm:grid-cols-4">
              {options.map(({ name }) => {
                const inList = taken.has(slugify(name))
                const checked = picked.includes(name)
                return (
                  <li key={name}>
                    <label className={`relative block ${inList ? 'opacity-55' : 'cursor-pointer'}`}>
                      <input type="checkbox" className="peer sr-only" checked={checked || inList} disabled={inList || add.isPending} onChange={() => toggle(name)} />
                      <DrawingTile drawing={suggestedDrawing(name, room)} color={name.length} iconClass="size-10"
                        className="aspect-square w-full rounded-xl outline-3 outline-offset-1 outline-transparent peer-enabled:peer-checked:outline-brand peer-focus-visible:outline-accent" />
                      {checked && !inList && <span aria-hidden="true" className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full bg-brand text-white"><Check size={18} /></span>}
                      <span className="mt-1.5 block text-sm leading-tight font-semibold">{name}</span>
                      {inList && <span className="block text-sm">Ya está</span>}
                    </label>
                  </li>
                )
              })}
            </ul>
          </fieldset>
        )
      })}
      <div className="sticky bottom-0 -mx-5 mt-6 -mb-5 border-t-2 border-line bg-paper px-5 py-3">
        <Button className="w-full" disabled={picked.length === 0} busy={add.isPending} onClick={() => add.mutate()}>
          {picked.length === 0 ? 'Marca al menos uno' : picked.length === 1 ? 'Agregar 1 producto' : `Agregar ${picked.length} productos`}
        </Button>
      </div>
    </Sheet>
  )
}
