import { useQuery } from '@tanstack/react-query'
import { supabase, type Item } from './supabase'

const BUCKET = 'event-media'
const MAX_SIDE = 1400
const URL_SECONDS = 3600

export const PHOTO_TYPES = 'image/jpeg,image/png,image/webp'

/** Achica la foto en el celular: las de cámara pesan varios MB y se suben con datos móviles. */
async function compress(file: Blob): Promise<Blob> {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('canvas')
  // Un PNG transparente quedaría con fondo negro al pasarlo a JPEG
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('canvas'))), 'image/jpeg', 0.82),
  )
}

export async function uploadPhoto(eventId: string, file: Blob): Promise<string> {
  const path = `${eventId}/${crypto.randomUUID()}.jpg`
  const { error } = await supabase.storage.from(BUCKET).upload(path, await compress(file), { contentType: 'image/jpeg', cacheControl: '31536000' })
  if (error) throw error
  return path
}

/** Las fotos son privadas: cada una se ve con un link firmado que vence. */
export function usePhotoUrl(path: string | null) {
  return useQuery({
    queryKey: ['photo', path],
    enabled: path !== null,
    staleTime: (URL_SECONDS - 600) * 1000,
    gcTime: URL_SECONDS * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path!, URL_SECONDS)
      if (error) throw error
      return data.signedUrl
    },
  }).data
}

/** Foto de un producto: un archivo propio o, si el sitio no dejó copiarla, la dirección donde está. */
export type NewPhoto = Blob | string
export type ItemPhoto = Pick<Item, 'photo_path' | 'photo_url'>

/** Sube la foto si hace falta y devuelve las columnas para guardar. */
export async function photoColumns(eventId: string, photo: NewPhoto | null): Promise<ItemPhoto> {
  if (typeof photo === 'string') return { photo_path: null, photo_url: photo }
  return { photo_path: photo && (await uploadPhoto(eventId, photo)), photo_url: null }
}

export const hasPhoto = (item: ItemPhoto) => Boolean(item.photo_path || item.photo_url)

export function useItemPhoto(item: ItemPhoto | undefined) {
  const own = usePhotoUrl(item?.photo_path ?? null)
  return item?.photo_url ?? own
}
