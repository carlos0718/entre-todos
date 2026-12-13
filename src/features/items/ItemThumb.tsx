import { useState } from 'react'
import { useItemPhoto } from '@/lib/photos'
import type { Item } from '@/lib/backend'
import { catalogPhoto } from './catalogPhoto'
import { drawingFor, DRAWINGS, type Drawing } from './itemIcon'

/** Foto del producto; si no tiene, la del catálogo, y si tampoco hay, un dibujo sobre uno de los colores del mosaico. */
export function ItemThumb({ item, color, className, iconClass }: { item: Pick<Item, 'name' | 'room' | 'icon' | 'photo_path' | 'photo_url'>; color: number; className: string; iconClass: string }) {
  const photo = useItemPhoto(item)
  // Una foto de otro sitio puede desaparecer: ahí vuelve el dibujo
  const [broken, setBroken] = useState<string>()
  const ready = catalogPhoto(item)
  if (!photo && ready && ready !== broken) return <img src={ready} alt="" loading="lazy" onError={() => setBroken(ready)} className={`shrink-0 object-cover ${className}`} />
  if (!photo || photo === broken) return <DrawingTile drawing={drawingFor(item)} color={color} className={className} iconClass={iconClass} />
  return <img src={photo} alt="" referrerPolicy="no-referrer" onError={() => setBroken(photo)} className={`shrink-0 bg-white object-contain ${className}`} />
}

export function DrawingTile({ drawing, color, className, iconClass }: { drawing: Drawing; color: number; className: string; iconClass: string }) {
  const Icon = DRAWINGS[drawing][1]
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden ${className}`} style={{ background: `color-mix(in srgb, var(--tile-${(color % 4) + 1}) 26%, #fff)` }}>
      <Icon aria-hidden="true" className={`text-ink ${iconClass}`} strokeWidth={1.4} />
    </span>
  )
}
