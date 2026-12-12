import type { ReactNode } from 'react'

const PALETTES = [
  { base: '#17564f', corner: '#f0b63a', heart: '#b23f2a' },
  { base: '#b23f2a', corner: '#f3f6f4', heart: '#17564f' },
  { base: '#f0b63a', corner: '#17564f', heart: '#b23f2a' },
  { base: '#8fb9b8', corner: '#17564f', heart: '#f0b63a' },
]

/** Una baldosa calcárea que se pinta de abajo hacia arriba según cuánto se juntó (fill de 0 a 1). */
export function Tile({ fill, seed = 0, className = '' }: { fill: number; seed?: number; className?: string }) {
  const { base, corner, heart } = PALETTES[seed % PALETTES.length]
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
      <rect width="48" height="48" fill="#fff" />
      <path d="M24 11 37 24 24 37 11 24z" fill="none" stroke="#d3ddd8" strokeWidth="1.5" />
      <g className="tile-paint" style={{ clipPath: `inset(${(1 - fill) * 100}% 0 0 0)` }}>
        <rect width="48" height="48" fill={base} />
        <path fill={corner} d="M0 0h16A16 16 0 0 1 0 16zM48 0v16A16 16 0 0 1 32 0zM0 48V32a16 16 0 0 1 16 16zM48 48H32a16 16 0 0 1 16-16z" />
        <path fill="#f3f6f4" d="M24 11 37 24 24 37 11 24z" />
        <path fill={heart} d="m24 18 6 6-6 6-6-6z" />
      </g>
    </svg>
  )
}

/** Piso decorativo para pantallas sin datos propios (ingreso, vacíos). */
export function TileBand({ fills }: { fills: number[] }) {
  return (
    <div aria-hidden="true" className="grid grid-cols-8 gap-0.5 bg-grout p-0.5">
      {fills.map((fill, i) => <Tile key={i} fill={fill} seed={i + Math.floor(i / 8)} />)}
    </div>
  )
}

export function Meter({ fill, label }: { fill: number; label: string }) {
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(fill * 100)} className="h-3 overflow-hidden rounded-sm bg-grout">
      <div className="h-full bg-bottle" style={{ width: `${fill * 100}%` }} />
    </div>
  )
}

export function Notice({ tone = 'calm', children }: { tone?: 'calm' | 'warm' | 'alert'; children: ReactNode }) {
  const tones = { calm: 'bg-mist', warm: 'bg-mustard-light', alert: 'bg-brick-light' }
  return <div className={`rounded-lg px-4 py-3 ${tones[tone]}`}>{children}</div>
}
