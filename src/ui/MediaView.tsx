import { Play } from 'lucide-react'
import { useState } from 'react'
import { useVideoUrl, type Media } from '@/lib/media'
import { usePhotoUrl } from '@/lib/photos'

const isVideo = (media: Media) => Boolean(media.video_path || media.youtube_id)

/** Imagen fija de una foto o un video, con el botón de reproducir si corresponde. */
export function MediaPoster({ media, alt, className = '', imageClass = 'object-cover' }: { media: Media; alt: string; className?: string; imageClass?: string }) {
  const photo = usePhotoUrl(media.photo_path)
  const src = media.youtube_id ? `https://i.ytimg.com/vi/${media.youtube_id}/hqdefault.jpg` : photo
  return (
    <span className={`relative block overflow-hidden bg-brand-dark ${className}`}>
      {src && <img src={src} alt={alt} referrerPolicy="no-referrer" className={`size-full ${imageClass}`} />}
      {isVideo(media) && (
        <span aria-hidden="true" className="absolute inset-0 grid place-items-center">
          <span className="grid size-16 place-items-center rounded-full bg-accent text-ink shadow-lg"><Play size={30} className="ml-1 fill-current" /></span>
        </span>
      )}
    </span>
  )
}

/** Reproductor o foto completa. El video se baja recién cuando alguien lo toca, para no gastar datos. */
export function MediaPlayer({ media, alt, className = '' }: { media: Media; alt: string; className?: string }) {
  const photo = usePhotoUrl(media.photo_path)
  const video = useVideoUrl(media.video_path, true)
  if (media.youtube_id) {
    return (
      // YouTube no reproduce si no sabe desde qué sitio se lo muestra: este marco es la excepción al «no-referrer» del resto
      <iframe src={`https://www.youtube-nocookie.com/embed/${media.youtube_id}?autoplay=1&rel=0`} title={alt} allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className={`aspect-video w-full bg-black ${className}`} />
    )
  }
  if (media.video_path) {
    if (video.error) return <p role="alert" className="p-6 text-center">No pudimos abrir el video. Inténtalo de nuevo en un momento.</p>
    return <video src={video.data} poster={photo} aria-label={alt} controls autoPlay playsInline className={`max-h-[80dvh] w-full bg-black ${className}`} />
  }
  return <img src={photo} alt={alt} className={`max-h-[80dvh] w-full object-contain ${className}`} />
}

/** Foto, o carátula que al tocarla se convierte en reproductor en el mismo lugar. */
export function InlineMedia({ media, alt, className = '' }: { media: Media; alt: string; className?: string }) {
  const [playing, setPlaying] = useState(false)
  if (!isVideo(media)) return <MediaPoster media={media} alt={alt} className={className} />
  if (playing) return <MediaPlayer media={media} alt={alt} />
  return (
    <button type="button" onClick={() => setPlaying(true)} aria-label={`Reproducir: ${alt}`} className="block w-full">
      <MediaPoster media={media} alt="" className={className} />
    </button>
  )
}
