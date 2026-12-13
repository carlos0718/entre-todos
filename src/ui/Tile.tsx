import type { ReactNode } from 'react'
import { useTheme, type ThemeId } from '@/lib/themes'

interface Motif { outline: ReactNode; paint: (base: string, light: string, heart: string) => ReactNode }

const diamond = 'M24 11 37 24 24 37 11 24z'
const star = 'M24 5l4.6 14.4L43 24l-14.4 4.6L24 43l-4.6-14.4L5 24l14.4-4.6z'
const heart = 'M24 36S11 28.5 11 19.5a6.8 6.8 0 0 1 13-2.8 6.8 6.8 0 0 1 13 2.8C37 28.5 24 36 24 36z'
const bunting = 'M3 3h42v27l-7 7-7-7-7 7-7-7-7 7-7-7z'
const petals = [0, 60, 120, 180, 240, 300]

// El dibujo de cada plantilla, siempre en 48×48. Los colores salen de --tile-* (index.css).
const MOTIFS: Record<ThemeId, Motif> = {
  // Loseta calcárea
  casa: {
    outline: <path d={diamond} />,
    paint: (base, light, core) => (
      <>
        <path fill={base} d="M0 0h48v48H0z" />
        <path fill={light} d="M0 0h16A16 16 0 0 1 0 16zM48 0v16A16 16 0 0 1 32 0zM0 48V32a16 16 0 0 1 16 16zM48 48H32a16 16 0 0 1 16-16z" />
        <path fill="var(--color-paper)" d={diamond} />
        <path fill={core} d="m24 18 6 6-6 6-6-6z" />
      </>
    ),
  },
  // Estrella sobre la noche
  navidad: {
    outline: <path d={star} />,
    paint: (base, light, core) => (
      <>
        <path fill={base} d="M0 0h48v48H0z" />
        <path fill={core} d={star} transform="rotate(45 24 24) translate(7.2 7.2) scale(.7)" />
        <path fill={light} d={star} />
        <path fill="var(--color-paper)" d="M8 7.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM43 40.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z" />
      </>
    ),
  },
  // Retazo con pespunte
  bebe: {
    outline: <path d={heart} />,
    paint: (base, _light, core) => (
      <>
        <path fill={base} d="M0 0h48v48H0z" />
        <path fill="#fff" d="M0 0h48L0 48z" opacity=".45" />
        <rect x="4" y="4" width="40" height="40" rx="3" fill="none" stroke="var(--color-paper)" strokeWidth="1.6" strokeDasharray="4 3" />
        <path fill={core} d={heart} />
      </>
    ),
  },
  // Papel picado
  cumple: {
    outline: <path d={bunting} />,
    paint: (base, light, core) => (
      <>
        <path fill="var(--color-paper)" d="M0 0h48v48H0z" />
        <path fill={base} d="M0 0h48v31l-8 8-8-8-8 8-8-8-8 8-8-8z" />
        <path fill={light} d="M24 7 31 17 24 27 17 17z" />
        <circle cx="24" cy="17" r="3.2" fill={core} />
        <path fill="var(--color-paper)" d="M10.5 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM43.5 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM15 28.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM37 28.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0z" />
      </>
    ),
  },
  // Flor
  casamiento: {
    outline: <>{petals.map((angle) => <ellipse key={angle} cx="24" cy="14" rx="5.5" ry="8.5" transform={`rotate(${angle} 24 24)`} />)}</>,
    paint: (base, light, core) => (
      <>
        <path fill={base} d="M0 0h48v48H0z" />
        {petals.map((angle) => <ellipse key={angle} cx="24" cy="13.5" rx="6.200" ry="9.200" fill={light} transform={`rotate(${angle} 24 24)`} />)}
        <circle cx="24" cy="24" r="5.5" fill={core} />
      </>
    ),
  },
}

// Cada pieza combina tres de los cuatro colores del mosaico
const COMBOS = [[1, 3, 2], [2, 4, 1], [3, 1, 2], [4, 1, 3]]
const color = (n: number) => `var(--tile-${n})`

/** Una pieza del mosaico que se pinta de abajo hacia arriba según cuánto se juntó (fill de 0 a 1). */
export function Tile({ fill, seed = 0, className = '' }: { fill: number; seed?: number; className?: string }) {
  const motif = MOTIFS[useTheme().id]
  const [base, light, core] = COMBOS[seed % COMBOS.length]
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
      <rect width="48" height="48" fill="#fff" />
      <g fill="none" stroke="var(--color-line)" strokeWidth="1.5">{motif.outline}</g>
      <g className="tile-paint" style={{ clipPath: `inset(${(1 - fill) * 100}% 0 0 0)` }}>{motif.paint(color(base), color(light), color(core))}</g>
    </svg>
  )
}

/** Mosaico decorativo para pantallas sin datos propios (ingreso, vacíos). */
export function TileBand({ fills }: { fills: number[] }) {
  return (
    <div aria-hidden="true" className="grid grid-cols-8 gap-0.5 bg-line p-0.5">
      {fills.map((fill, i) => <Tile key={i} fill={fill} seed={i + Math.floor(i / 8)} />)}
    </div>
  )
}

export function Meter({ fill, label }: { fill: number; label: string }) {
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(fill * 100)} className="h-3 overflow-hidden rounded-sm bg-line">
      <div className="h-full bg-brand" style={{ width: `${fill * 100}%` }} />
    </div>
  )
}

export function Notice({ tone = 'calm', children }: { tone?: 'calm' | 'warm' | 'alert'; children: ReactNode }) {
  const tones = { calm: 'bg-tint', warm: 'bg-accent-light', alert: 'bg-alert-light' }
  return <div className={`rounded-lg px-4 py-3 ${tones[tone]}`}>{children}</div>
}
