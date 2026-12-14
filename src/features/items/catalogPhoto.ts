import { slugify } from '@/lib/slug'
import type { Item } from '@/lib/backend'
import photos from './catalogPhotos.json'

// Nombre del producto → página de origen en Pixabay. Las fotos están en public/catalogo y las carga scripts/catalog-photos.mjs.
const PHOTOS: Record<string, string> = photos

/** Foto ya cargada para un producto del catálogo. Se reconoce por el nombre, y un dibujo elegido a mano le gana. */
export function catalogPhoto(item: Pick<Item, 'name'> & { icon?: string | null }): string | undefined {
  const slug = slugify(item.name)
  return !item.icon && Object.hasOwn(PHOTOS, slug) ? `/catalogo/${slug}.jpg` : undefined
}
