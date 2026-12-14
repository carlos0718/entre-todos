import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef, type KeyboardEvent, type ReactElement } from 'react'
import { slideAt } from './slides'

const arrow = 'grid size-12 place-items-center rounded-full bg-tint text-brand hover:bg-line aria-disabled:opacity-35 aria-disabled:hover:bg-tint'

/** Una diapositiva a la vez: se pasa deslizando, con los botones o con las flechas del teclado. Nunca avanza solo. Con una sola no hay controles. */
export function Carousel({ label, slides, index, onIndex }: { label: string; slides: ReactElement[]; index: number; onIndex: (index: number) => void }) {
  const track = useRef<HTMLDivElement>(null)
  if (slides.length < 2) return slides
  const last = slides.length - 1

  function go(to: number) {
    const box = track.current!
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    box.scrollTo({ left: Math.min(Math.max(to, 0), last) * box.clientWidth, behavior: still ? 'auto' : 'smooth' })
  }

  function onKeyDown(e: KeyboardEvent) {
    const target = e.target as Element
    // En un video las flechas adelantan, y con una ventana abierta no se mueve lo de atrás
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || target.closest('video, dialog')) return
    e.preventDefault()
    // La diapositiva que sale queda inactiva: el foco pasa a la fila para no perderse
    if (target !== track.current && track.current!.contains(target)) track.current!.focus({ preventScroll: true })
    go(index + (e.key === 'ArrowLeft' ? -1 : 1))
  }

  return (
    <div role="group" aria-roledescription="carrusel" aria-label={label} onKeyDown={onKeyDown}>
      <div ref={track} role="group" aria-label="Pasa con las flechas" tabIndex={0} onScroll={(e) => onIndex(slideAt(e.currentTarget.scrollLeft, e.currentTarget.clientWidth, slides.length))}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] focus-visible:-outline-offset-3 [&::-webkit-scrollbar]:hidden">
        {slides.map((slide, i) => (
          <div key={slide.key} role="group" aria-roledescription="diapositiva" aria-label={`${i + 1} de ${slides.length}`} inert={i !== index}
            className="flex w-full shrink-0 snap-start snap-always flex-col justify-center bg-brand-dark [&_button:focus-visible]:-outline-offset-4">
            {slide}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3 px-3 pt-3">
        {/* aria-disabled y no disabled: en la punta el botón conserva el foco */}
        <button type="button" aria-label="Anterior" aria-disabled={index === 0} onClick={() => go(index - 1)} className={arrow}><ChevronLeft size={28} aria-hidden="true" /></button>
        <p aria-live="polite" aria-atomic="true" className="font-semibold text-soft">{index + 1} de {slides.length}</p>
        <button type="button" aria-label="Siguiente" aria-disabled={index === last} onClick={() => go(index + 1)} className={arrow}><ChevronRight size={28} aria-hidden="true" /></button>
      </div>
    </div>
  )
}
