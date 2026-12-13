import { Camera } from 'lucide-react'
import { useEffect } from 'react'
import { unwrap, useAction } from '@/features/events/api'
import { catalogPhoto } from '@/features/items/catalogPhoto'
import { drawingFor, DRAWING_KEYS, DRAWINGS, suggestedDrawing, type Drawing } from '@/features/items/itemIcon'
import { DrawingTile, ItemThumb } from '@/features/items/ItemThumb'
import { removeFiles } from '@/lib/media'
import { hasPhoto, PHOTO_TYPES, photoColumns, type NewPhoto } from '@/lib/photos'
import { backend, type Item } from '@/lib/backend'
import { ImageLink } from '@/ui/PhotoField'
import { Sheet } from '@/ui/Sheet'
import { Button } from '@/ui/controls'

/** Imagen de un producto: una foto propia, la del catálogo o uno de los dibujos. Se guarda al elegir, sin pasar por el formulario. */
export function ItemImageSheet({ item, onClose }: { item: Item; onClose: () => void }) {
  const save = useAction(item.event_id, async (change: { photo: NewPhoto } | { icon: Drawing | null }) => {
    const values = 'photo' in change ? await photoColumns(item.event_id, change.photo) : { photo_path: null, photo_url: null, icon: change.icon }
    await unwrap(backend.from('items').update(values).eq('id', item.id).select('id').single())
    if (item.photo_path) await removeFiles({ photo_path: item.photo_path, video_path: null, youtube_id: null })
    onClose()
  }, { done: 'Imagen guardada' })
  const { mutate, isPending } = save

  // En la computadora lo más rápido es copiar la imagen de la tienda y pegarla aquí
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const photo = [...(e.clipboardData?.files ?? [])].find((file) => PHOTO_TYPES.split(',').includes(file.type))
      if (photo && !isPending) mutate({ photo })
    }
    window.addEventListener('paste', paste)
    return () => window.removeEventListener('paste', paste)
  }, [mutate, isPending])

  const automatic = suggestedDrawing(item.name, item.room)
  const ready = catalogPhoto({ ...item, icon: null })
  const current = hasPhoto(item) || catalogPhoto(item) ? null : drawingFor(item)
  return (
    <Sheet title={item.name} onClose={onClose}>
      <ItemThumb item={item} color={item.name.length} className="h-44 w-full rounded-xl" iconClass="size-20" />
      <div className="mt-4 flex flex-wrap gap-2">
        <label className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-brand px-3 whitespace-nowrap font-semibold text-white focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-accent hover:bg-brand-dark has-disabled:opacity-50">
          <Camera size={20} aria-hidden="true" />{isPending ? 'Guardando…' : hasPhoto(item) ? 'Cambiar foto' : 'Subir una foto'}
          <input type="file" accept={PHOTO_TYPES} disabled={isPending} className="sr-only" onChange={(e) => { if (e.target.files?.[0]) mutate({ photo: e.target.files[0] }); e.target.value = '' }} />
        </label>
        <ImageLink className="flex-1 px-3 whitespace-nowrap" disabled={isPending} onImage={(photo) => mutate({ photo })} />
      </div>
      <p className="mt-2 hidden text-sm text-soft pointer-fine:block">También puedes copiar la imagen de la tienda y pegarla aquí directamente.</p>

      <div className="mt-6 flex min-h-11 items-center justify-between gap-3">
        <h3 className="text-lg">{current === null ? 'O usar un dibujo' : 'O elegir otro dibujo'}</h3>
        {(ready ? current !== null || hasPhoto(item) : item.icon !== null && !hasPhoto(item)) && <Button variant="quiet" className="-mr-3 px-3" disabled={isPending} onClick={() => mutate({ icon: null })}>{ready ? 'Foto del catálogo' : 'El de siempre'}</Button>}
      </div>
      <ul className="mt-2 grid grid-cols-5 gap-2 sm:grid-cols-6">
        {DRAWING_KEYS.map((key, i) => (
          <li key={key}>
            <button type="button" aria-pressed={key === current} aria-label={DRAWINGS[key][0]} title={DRAWINGS[key][0]} disabled={isPending}
              onClick={() => (key === current ? onClose() : mutate({ icon: key === automatic && !ready ? null : key }))}
              className="block w-full rounded-lg outline-3 outline-offset-1 outline-transparent aria-pressed:outline-brand focus-visible:outline-accent">
              <DrawingTile drawing={key} color={i} className="aspect-square w-full rounded-lg" iconClass="size-7" />
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}
