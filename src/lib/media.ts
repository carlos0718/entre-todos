import { useQuery } from '@tanstack/react-query'
import { uploadPhoto } from './photos'
import { supabase } from './supabase'

/** Forma común de la galería y de las novedades: una foto, un video subido (photo_path es la carátula) o uno de YouTube. */
export interface Media { photo_path: string | null; video_path: string | null; youtube_id: string | null }

export type MediaChoice = { kind: 'photo' | 'video'; file: File } | { kind: 'youtube'; id: string }

const VIDEO_BUCKET = 'event-videos'
const VIDEO_SECONDS = 6 * 3600

/** Acepta los links que da la app de YouTube (compartir, Shorts, en vivo) y los del navegador. */
export function youtubeId(text: string): string | null {
  let url: URL
  try { url = new URL(/^https?:\/\//i.test(text.trim()) ? text.trim() : `https://${text.trim()}`) } catch { return null }
  const host = url.hostname.replace(/^(www|m|music)\./, '')
  const [first = '', second = ''] = url.pathname.split('/').filter(Boolean)
  const id = host === 'youtu.be' ? first
    : host !== 'youtube.com' && host !== 'youtube-nocookie.com' ? ''
    : ['shorts', 'live', 'embed'].includes(first) ? second
    : url.searchParams.get('v') ?? ''
  return /^[\w-]{11}$/.test(id) ? id : null
}

/** Sube lo elegido y devuelve las columnas para guardar. onProgress va de 0 a 1 mientras se prepara el video. */
export async function uploadMedia(eventId: string, choice: MediaChoice, onProgress?: (done: number) => void): Promise<Media> {
  if (choice.kind === 'youtube') return { photo_path: null, video_path: null, youtube_id: choice.id }
  if (choice.kind === 'photo') return { photo_path: await uploadPhoto(eventId, choice.file), video_path: null, youtube_id: null }

  // El conversor pesa bastante: se baja solo cuando alguien sube un video
  const { prepareVideo } = await import('./video')
  const { video, type, poster } = await prepareVideo(choice.file, onProgress)
  const video_path = `${eventId}/${crypto.randomUUID()}.${type === 'video/webm' ? 'webm' : type === 'video/quicktime' ? 'mov' : 'mp4'}`
  const { error } = await supabase.storage.from(VIDEO_BUCKET).upload(video_path, video, { contentType: type, cacheControl: '31536000' })
  if (error) throw error
  // Sin carátula el video se ve igual: no vale la pena perder la subida por eso
  const photo_path = poster && (await uploadPhoto(eventId, poster).catch(() => null))
  return { photo_path, video_path, youtube_id: null }
}

/** Borra los archivos de algo ya eliminado de la base. Si falla solo queda espacio ocupado, así que no se avisa. */
export async function removeFiles({ photo_path, video_path }: Media) {
  await Promise.allSettled([
    photo_path && supabase.storage.from('event-media').remove([photo_path]),
    video_path && supabase.storage.from(VIDEO_BUCKET).remove([video_path]),
  ])
}

export function useVideoUrl(path: string | null, enabled: boolean) {
  return useQuery({
    queryKey: ['video', path],
    enabled: path !== null && enabled,
    staleTime: (VIDEO_SECONDS - 3600) * 1000,
    gcTime: VIDEO_SECONDS * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(VIDEO_BUCKET).createSignedUrl(path!, VIDEO_SECONDS)
      if (error) throw error
      return data.signedUrl
    },
  })
}
