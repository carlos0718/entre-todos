import { Play, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useVideoUrl } from '@/lib/media'
import { usePhotoUrl } from '@/lib/photos'
import type { EventMedia } from '@/lib/backend'
import { InlineMedia, MediaPlayer, MediaPoster } from '@/ui/MediaView'
import { Sheet } from '@/ui/Sheet'

/** Hasta esta duración el video se mueve solo, como un retrato. Los más largos esperan: bajarlos gasta datos de quien entra. */
export const LOOP_SECONDS = 20

const shape = 'aspect-square w-full sm:aspect-video sm:max-h-[55dvh]' // Apaisada en pantallas anchas, para que no quede enorme
const focus = 'object-cover object-[50%_30%]' // Las caras suelen estar en la mitad de arriba

/** La persona, en grande: foto que se abre completa, video corto que se mueve solo o video largo que espera un toque. */
export function PersonMedia({ media, alt }: { media: EventMedia; alt: string }) {
  const [open, setOpen] = useState(false)
  if (media.youtube_id) return <PersonYouTube media={media} alt={alt} />
  if (media.video_path) return <PersonVideo media={media} alt={alt} />
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`Ver la foto completa: ${alt}`} className="block w-full">
        <MediaPoster media={media} alt="" className={shape} imageClass={focus} />
      </button>
      {open && <Sheet title={media.caption || 'Foto'} onClose={() => setOpen(false)}><MediaPlayer media={media} alt={alt} className="rounded-lg" /></Sheet>}
    </>
  )
}

/**
 * Sigue si el recuadro está a la vista, sea porque se deslizó el carrusel o porque se bajó la página.
 * inView: se ve más de la mitad. seen: ya asomó alguna vez.
 */
function useInView(onLeave: () => void) {
  const box = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const ratio = entries[entries.length - 1].intersectionRatio
      if (ratio > 0) setSeen(true)
      if (ratio >= 0.59) setInView(true)
      else if (!document.fullscreenElement) { setInView(false); onLeave() } // En pantalla completa el recuadro de abajo no cuenta
    }, { threshold: [0, 0.01, 0.6] })
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, []) // onLeave solo usa referencias y setState: la primera sirve siempre
  return { box, inView, seen }
}

function PersonYouTube({ media, alt }: { media: EventMedia; alt: string }) {
  const [round, setRound] = useState(0)
  // Quitar el reproductor es la forma de detenerlo: al salir de la vista vuelve la carátula
  const { box } = useInView(() => setRound((n) => n + 1))
  // Con este formato YouTube no muestra las franjas negras de su carátula
  return <div ref={box} className="w-full"><InlineMedia key={round} media={media} alt={alt} className="aspect-video w-full" /></div>
}

const saveData = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean((navigator as { connection?: { saveData?: boolean } }).connection?.saveData)

function PersonVideo({ media, alt }: { media: EventMedia; alt: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [mode, setMode] = useState<'still' | 'loop' | 'sound'>('still')
  const [quiet] = useState(saveData)
  const poster = usePhotoUrl(media.photo_path)
  const url = useVideoUrl(media.video_path, true)
  const { box, inView, seen } = useInView(() => ref.current?.pause())

  // Solo se mueve solo el que está a la vista, y si es corto
  function autoplay() {
    const video = ref.current!
    if (!inView || quiet || mode === 'sound' || !(video.duration <= LOOP_SECONDS)) return
    // Algunos celulares no lo permiten (ahorro de batería): queda la carátula con el botón
    video.play().then(() => setMode((now) => (now === 'still' ? 'loop' : now)), () => {})
  }
  useEffect(() => { autoplay() }, [inView])

  function start() {
    const video = ref.current!
    video.muted = false
    video.loop = false
    video.currentTime = 0
    setMode('sound')
    video.play().catch(() => {}) // Si el navegador no lo deja arrancar, quedan los controles
  }

  return (
    <div ref={box} className={`relative overflow-hidden bg-brand-dark ${shape}`}>
      {/* Lo que todavía no asomó no se baja */}
      <video ref={ref} src={seen ? url.data : undefined} poster={poster} aria-label={alt} muted loop playsInline preload={quiet ? 'none' : 'metadata'} controls={mode === 'sound'}
        onLoadedMetadata={autoplay}
        className={`absolute inset-0 size-full ${mode === 'sound' ? 'bg-black object-contain' : focus}`} />
      {mode !== 'sound' && url.data && (
        <button type="button" onClick={start} aria-label={`Reproducir con sonido: ${alt}`} className="absolute inset-0 grid size-full place-items-center">
          {mode === 'still'
            ? <span className="grid size-16 place-items-center rounded-full bg-accent text-ink shadow-lg"><Play size={30} aria-hidden="true" className="ml-1 fill-current" /></span>
            : <span className="absolute right-3 bottom-3 flex items-center gap-2 rounded-lg bg-white px-3 py-1.5 font-semibold text-ink"><Volume2 size={20} aria-hidden="true" />Con sonido</span>}
        </button>
      )}
      {url.error && <p role="alert" className="absolute inset-x-0 bottom-0 bg-ink p-3 text-center text-white">No pudimos abrir el video. Inténtalo de nuevo en un momento.</p>}
    </div>
  )
}
