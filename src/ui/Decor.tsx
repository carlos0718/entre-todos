import { useEffect, useId, useState, type CSSProperties, type ReactNode } from 'react'
import { useTheme, type ThemeId } from '@/lib/themes'

/*
 * Adornos de cada plantilla: una guirnalda arriba, dibujos en los bordes y una lluvia corta al abrir el inicio.
 * Son solo decoración: no reciben toques, los lectores de pantalla no los ven y nunca quedan detrás de un texto.
 * Los colores salen de --tile-* (index.css), igual que el mosaico.
 */
const [c1, c2, c3, c4] = [1, 2, 3, 4].map((n) => `var(--tile-${n})`)
const around = (count: number, draw: (angle: number) => ReactNode) => Array.from({ length: count }, (_, i) => draw((360 / count) * i))

// Cada dibujo está centrado en 0,0 y mide unas 32 unidades
const star = (fill: string) => <path fill={fill} d="M0-15l4.2 9.6 10.4 1-7.8 6.9 2.3 10.200L0 7.300l-9.1 5.4 2.3-10.2-7.8-6.9 10.4-1z" />
const heart = (fill: string) => <path fill={fill} d="M0 13S-14 4.5-14-4.500A7.3 7.3 0 0 1 0-7.6 7.3 7.3 0 0 1 14-4.500C14 4.5 0 13 0 13z" />
const leaf = (fill: string) => <path fill={fill} d="M0 13C-9 6-8-6 0-14 8-6 9 6 0 13z" />
const flower = (petal: string, core: string) => <>{around(6, (a) => <ellipse key={a} cy="-8.5" rx="5" ry="6.5" fill={petal} transform={`rotate(${a})`} />)}<circle r="4.5" fill={core} /></>
const snowflake = (stroke: string) => (
  <g fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round">{around(6, (a) => <path key={a} d="M0 0v-14M-3.5-12 0-8.5 3.5-12" transform={`rotate(${a})`} />)}</g>
)
const tree = (
  <>
    <path fill={c2} d="M-2.5 9h5v6h-5z" />
    <path fill={c4} d="M0-15 8-5H4.500L11 3H6l7 8h-26l7-8h-5l6.5-8H-8z" />
    <circle cx="-3" cy="6" r="1.8" fill={c3} /><circle cx="4" cy="1" r="1.8" fill={c2} /><circle cy="-6" r="1.8" fill={c3} />
  </>
)
const bauble = (fill: string) => <><path fill={c3} d="M-3-12h6v4h-6z" /><circle cy="2.5" r="11" fill={fill} /><path d="M-10.8 1Q0 7 10.8 1" fill="none" stroke="#fff" strokeWidth="2" opacity=".7" /></>
const cane = (
  <g fill="none" strokeWidth="6" strokeLinecap="round"><path stroke={c2} d="M-5 14V-5a6 6 0 0 1 12 0v2" /><path stroke="#fff" strokeLinecap="butt" strokeDasharray="4 5" d="M-5 12V-5a6 6 0 0 1 12 0" /></g>
)
const gift = (box: string, ribbon: string) => (
  <><path fill={box} d="M-12-5h24v18h-24z" /><path fill={ribbon} d="M-2.5-5h5v18h-5zM-14-7h28v5h-28z" /><path d="M0-7C-3-15-10-14-8-9q1 2 8 2 7 0 8-2c2-5-5-6-8 2z" fill="none" stroke={ribbon} strokeWidth="2.5" /></>
)
const balloon = (fill: string) => (
  <><path d="M0 6q5 4 0 9" fill="none" stroke="var(--color-soft)" strokeWidth="1.2" /><path fill={fill} d="M0 5.500C-7 2-10-3-10-7a10 10 0 0 1 20 0C10-3 7 2 0 5.500zM-2.5 8 0 4.5 2.5 8z" /><path d="M-5.5-7a5 5 0 0 1 4-5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity=".7" /></>
)
const hat = <><path fill={c1} d="M0-12 10 12q-10 4-20 0z" /><circle cx="-2" cy="7" r="2" fill={c3} /><circle cx="4" cy="3" r="1.7" fill={c4} /><circle cx="-1" cy="-2" r="1.6" fill={c3} /><circle cy="-13" r="3.2" fill={c2} /></>
const cake = (
  <><path fill={c4} d="M-9 3H9L6.5 14h-13z" /><path fill={c1} d="M-11 3a5 5 0 0 1 3-8 8 8 0 0 1 16 0 5 5 0 0 1 3 8z" /><path fill={c3} d="M-1.3-18h2.600v6h-2.600z" /><circle cx="-4" cy="-3" r="1.3" fill={c3} /><circle cx="3" cy="-1" r="1.3" fill="#fff" /></>
)
const streamer = (stroke: string) => <path d="M-13 4q4-12 8 0t8 0 8 0" fill="none" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
const cloud = (fill: string) => <path fill={fill} d="M-9 8a6 6 0 0 1 0-12A8.5 8.5 0 0 1 7-6 7 7 0 0 1 9 8z" />
const moon = (fill: string) => <path fill={fill} d="M5-13A13.5 13.5 0 1 0 12 6 11 11 0 0 1 5-13z" />
const bottle = (
  <><path fill={c2} d="M-2.5-14q2.5-3 5 0v4h-5z" /><path fill={c3} d="M-6-10H6v4H-6z" /><rect x="-7" y="-6" width="14" height="20" rx="3.5" fill={c1} /><path d="M1-1h4M1 3.500h4M1 8h4" stroke="#fff" strokeWidth="1.6" /></>
)
const pacifier = <><circle cy="7" r="6" fill="none" stroke={c3} strokeWidth="3" /><path fill={c2} d="M-12-2Q0-9 12-2 8 5 0 3-8 5-12-2z" /><path fill={c4} d="M-3.5-5v-5a3.5 3.5 0 0 1 7 0v5z" /></>
const rings = <g fill="none" strokeWidth="2.8"><circle cx="-5" cy="3" r="8" stroke={c2} /><circle cx="5" cy="3" r="8" stroke={c1} /><path d="m5-11 4 3-4 4-4-4z" fill={c3} stroke="none" /></g>
const sprig = (fill: string) => (
  <><path d="M0 15Q3 0 0-13" fill="none" stroke={fill} strokeWidth="1.6" />{[-8, -1, 6].map((y) => <g key={y} fill={fill}><ellipse cx="-5" cy={y} rx="5" ry="2.6" transform={`rotate(35 -5 ${y})`} /><ellipse cx="7" cy={y} rx="5" ry="2.6" transform={`rotate(-35 7 ${y})`} /></g>)}</>
)
const toast = (
  <g strokeLinecap="round"><g transform="rotate(-14) translate(-7 0)"><path fill={c3} d="M-4.5-12h9l-1 9a3.5 3.5 0 0 1-7 0z" /><path d="M0 1v10M-4 12h8" stroke={c2} strokeWidth="1.8" /></g><g transform="rotate(14) translate(7 0)"><path fill={c3} d="M-4.5-12h9l-1 9a3.5 3.5 0 0 1-7 0z" /><path d="M0 1v10M-4 12h8" stroke={c2} strokeWidth="1.8" /></g></g>
)
const house = (wall: string, roof: string) => <><path fill={wall} d="M-10-3h20v16h-20z" /><path fill={roof} d="M0-14 14-2h-28z" /><path fill={c3} d="M-3 4h6v9h-6z" /></>
const key = (fill: string) => <g transform="rotate(40)"><circle cy="-8" r="5" fill="none" stroke={fill} strokeWidth="3.4" /><path d="M0-3v17M0 12h5M0 7h4" stroke={fill} strokeWidth="3.4" strokeLinecap="round" /></g>
const plant = <><g fill={c1}><path d="M0 4C-12 3-13-6-12-10-4-9 0-4 0 4zM0 4C12 3 13-6 12-10 4-9 0-4 0 4z" /><path d="M0 4C-6-3-4-11 0-15 4-11 6-3 0 4z" /></g><path fill={c2} d="M-8 4H8L6 14H-6z" /></>
const lamp = <><path d="M0 5v8M-6 14H6" stroke={c1} strokeWidth="2.5" strokeLinecap="round" /><path fill={c3} d="M-5-12H5L11 5h-22z" /></>
const tile = <g transform="rotate(8)"><path fill={c4} d="M-11-11h22v22h-22z" /><path fill={c1} d="M0-8 8 0 0 8-8 0z" /><path fill={c3} d="M0-3 3 0 0 3-3 0z" /></g>
const strip = (fill: string) => <path fill={fill} d="M-4-9h8V9h-8z" />
const dot = (fill: string) => <circle r="6" fill={fill} />

interface Decor { pieces: ReactNode[]; rain: ReactNode[]; garland: { width: number; height: number; art: ReactNode } }

/** Altura de un hilo colgado entre 0 y width que arranca en top y baja hasta top + drop. */
const sag = (x: number, width: number, top: number, drop: number) => top + 4 * drop * (x / width) * (1 - x / width)
const hang = (width: number, top: number, drop: number) => `M0 ${top}Q${width / 2} ${top + 2 * drop} ${width} ${top}`
const at = (x: number, y: number, art: ReactNode, scale = 1, turn = 0) => <g key={`${x} ${y}`} transform={`translate(${x} ${y}) rotate(${turn}) scale(${scale})`}>{art}</g>
const peg = (x: number, y: number) => <path key={x} d={`M${x} ${y - 3}v7`} stroke={c3} strokeWidth="2.5" strokeLinecap="round" />

const DECOR: Record<ThemeId, Decor> = {
  // Lámparas y plantas colgadas del techo
  casa: {
    pieces: [plant, key(c3), house(c2, c1), tile, lamp, heart(c2), house(c4, c2), leaf(c1)],
    rain: [leaf(c1), heart(c2), leaf(c4), tile, key(c3), leaf(c1), house(c2, c1)],
    garland: {
      width: 260, height: 54,
      art: (
        <>
          <path d="M40 0v18M105 0v10M170 0v22M232 0v9" stroke="var(--color-soft)" strokeWidth="1.5" />
          <path fill={c3} d="M33 18h14l9 16H24z" /><circle cx="40" cy="36" r="4" fill={c2} />
          <path fill={c1} d="M105 0v0M94 20q-7 8-4 20 6-6 8-18zM116 20q7 8 4 20-6-6-8-18zM101 22q-2 14 4 24 6-10 4-24z" /><path fill={c2} d="M93 10h24l-4 14H97z" />
          <path fill={c4} d="M154 40a16 16 0 0 1 32 0z" /><circle cx="170" cy="42" r="4" fill={c3} />
          <path fill={c1} d="M222 19q-6 6-3 16 5-5 7-14zM242 19q6 6 3 16-5-5-7-14zM229 21q-2 11 3 19 5-8 3-19z" /><path fill={c4} d="M221 9h22l-4 13h-14z" />
        </>
      ),
    },
  },
  // Luces de colores
  navidad: {
    pieces: [tree, snowflake(c1), bauble(c2), star(c3), cane, gift(c1, c3), snowflake(c4), bauble(c4)],
    rain: [snowflake(c1), dot('#fff'), snowflake(c1), star(c3), dot(c1), snowflake(c4)],
    garland: {
      width: 160, height: 46,
      art: (
        <>
          <path d={hang(160, 5, 16)} fill="none" stroke={c4} strokeWidth="2.5" />
          {[10, 38, 66, 94, 122, 150].map((x, i) => {
            const y = sag(x, 160, 5, 16)
            return <g key={x}><path fill="var(--color-ink)" d={`M${x - 3} ${y - 1}h6v5h-6z`} /><path fill={[c2, c3, c1, c2, c3, c4][i]} d={`M${x} ${y + 20}c-6-5-7-9-5-16h10c2 7 1 11-5 16z`} /></g>
          })}
        </>
      ),
    },
  },
  // Ropita en la soga
  bebe: {
    pieces: [cloud(c1), star(c3), pacifier, moon(c3), heart(c2), bottle, cloud(c4), star(c2)],
    rain: [star(c3), heart(c2), cloud(c1), star(c4), dot(c3), heart(c1)],
    garland: {
      width: 300, height: 56,
      art: (
        <>
          <path d={hang(300, 4, 10)} fill="none" stroke="var(--color-soft)" strokeWidth="1.5" />
          {/* Body, babero, medias, gorrito y enterito */}
          <path fill={c1} d="M22 9l8 3q6 5 12 0l8-3 9 9-6 6-4-3v13q-5 3-7 10h-12q-2-7-7-10V21l-4 3-6-6z" />
          <path fill={c2} d="M90 12h6q8 9 16 0h6q8 24-14 26-22-2-14-26z" /><path fill="#fff" d="M104 33s-6-3.5-6-7.500a3 3 0 0 1 6-1 3 3 0 0 1 6 1c0 4-6 7.5-6 7.500z" />
          <path fill={c3} d="M143 14h11v16q9 2 9 6t-5 4h-9q-6 0-6-7zM172 14h11v16q9 2 9 6t-5 4h-9q-6 0-6-7z" />
          <path fill={c4} d="M213 32q0-19 15-19t15 19z" /><path fill={c1} d="M210 31h36v6h-36z" /><circle cx="228" cy="13" r="4" fill={c2} />
          <path fill={c2} d="M262 8h6q6 5 12 0h6l3 22-4 20h-8l-3-13-3 13h-8l-4-20z" />
          {[24, 48, 92, 116, 148, 178, 264, 284].map((x) => peg(x, sag(x, 300, 4, 10)))}
        </>
      ),
    },
  },
  // Banderines
  cumple: {
    pieces: [balloon(c1), streamer(c4), hat, gift(c4, c3), cake, balloon(c3), streamer(c2), star(c3)],
    rain: [strip(c1), strip(c3), dot(c4), strip(c2), streamer(c1), strip(c4), dot(c3), strip(c1), streamer(c2)],
    garland: {
      width: 176, height: 52,
      art: (
        <>
          {[22, 66, 110, 154].map((x, i) => {
            const [left, right, middle] = [x - 18, x + 18, x].map((point) => sag(point, 176, 4, 12))
            return <g key={x}><path fill={[c1, c3, c4, c2][i]} d={`M${x - 18} ${left}L${x + 18} ${right}L${x} ${middle + 32}z`} /><circle cx={x} cy={middle + 11} r="4" fill="var(--color-paper)" /></g>
          })}
          <path d={hang(176, 4, 12)} fill="none" stroke="var(--color-ink)" strokeWidth="2" />
        </>
      ),
    },
  },
  // Hojas y flores
  casamiento: {
    pieces: [flower(c3, c1), sprig(c2), rings, heart(c3), toast, sprig(c4), flower(c1, c3), leaf(c2)],
    rain: [leaf(c3), leaf(c4), heart(c3), leaf(c2), flower(c3, c1), leaf(c3)],
    garland: {
      width: 180, height: 46,
      art: (
        <>
          <path d={hang(180, 5, 16)} fill="none" stroke={c2} strokeWidth="2" />
          {Array.from({ length: 12 }, (_, i) => 7.5 + i * 15).map((x, i) => {
            const y = sag(x, 180, 5, 16)
            return <g key={x}>{at(x, y + 7, leaf(i % 2 ? c2 : c4), 0.62, i % 2 ? 24 : -24)}{at(x + 5, y - 4, leaf(i % 2 ? c4 : c2), 0.5, i % 2 ? 140 : 60)}</g>
          })}
          {at(90, 22, flower(c3, c1), 0.95)}{at(62, 20, flower(c1, c3), 0.55)}{at(118, 20, flower(c1, c3), 0.55)}{at(0, 9, flower(c3, c2), 0.6)}{at(180, 9, flower(c3, c2), 0.6)}
        </>
      ),
    },
  },
}

/** Dibujo que se repite hasta llenar el ancho y, si no se le dan filas, también el alto. */
function Repeat({ width, height, rows, shiftY = 0, className, children }: { width: number; height: number; rows?: number; shiftY?: number; className: string; children: ReactNode }) {
  const id = useId()
  return (
    <svg aria-hidden="true" height={rows && rows * height - 1} className={`pointer-events-none ${className}`}>
      <defs><pattern id={id} width={width} height={height} y={shiftY} patternUnits="userSpaceOnUse">{children}</pattern></defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}

// Dónde va cada dibujo del borde: x, y, tamaño y giro. En el celular solo asoman en el margen, que mide 1rem.
const NARROW = [[2, 70, 0.95, -12], [3, 250, 0.85, 14], [1, 430, 0.95, -8], [3, 610, 0.85, 18], [2, 790, 0.95, 10], [3, 970, 0.85, -16], [1, 1150, 0.95, 8], [3, 1330, 0.85, -10]]
const WIDE = [[42, 70, 1.5, -12], [134, 130, 1.1, 14], [50, 215, 1.2, 10], [138, 265, 1.45, -8], [72, 340, 1.35, 16], [36, 430, 1.1, -14], [132, 455, 1.25, 8], [78, 540, 1.4, -6]]

function Edge({ side }: { side: 'left' | 'right' }) {
  const { pieces } = DECOR[useTheme().id]
  const right = side === 'right'
  // El otro lado va espejado, corrido y con los dibujos en otro orden, así no parecen calcados
  const place = (spots: number[][]) => spots.map(([x, y, scale, turn], i) => at(x, y, pieces[(right ? i + 3 : i) % pieces.length], scale, turn))
  const position = right ? 'right-0 -scale-x-100' : 'left-0'
  return (
    <>
      <Repeat width={100} height={1440} shiftY={right ? 90 : 0} className={`absolute inset-y-0 -z-10 h-full w-4 lg:hidden ${position}`}>{place(NARROW)}</Repeat>
      <Repeat width={200} height={600} shiftY={right ? 235 : 0} className={`decor-wide absolute inset-y-0 -z-10 hidden h-full lg:block ${position}`}>{place(WIDE)}</Repeat>
    </>
  )
}

/** Página con los adornos de la plantilla actual. */
export function Decorated({ on = true, children }: { on?: boolean; children: ReactNode }) {
  const { garland } = DECOR[useTheme().id]
  if (!on) return children
  return (
    <div className="relative isolate">
      <Edge side="left" /><Edge side="right" />
      <Repeat width={garland.width} height={garland.height} rows={1} className="block w-full">{garland.art}</Repeat>
      {children}
    </div>
  )
}

const rained = new Set<string>()
const RAIN_SECONDS = 8

/** Lluvia corta con los dibujos de la plantilla. Se ve una vez por cada `id` hasta que se recarga la página. */
export function Rain({ id }: { id: string }) {
  const { rain } = DECOR[useTheme().id]
  const [on, setOn] = useState(() => !rained.has(id))
  useEffect(() => {
    rained.add(id)
    const timer = setTimeout(() => setOn(false), RAIN_SECONDS * 1000)
    return () => clearTimeout(timer)
  }, [id])
  if (!on) return null
  return (
    <div aria-hidden="true" className="rain pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {Array.from({ length: 36 }, (_, i) => {
        // Números repartidos sin azar: la proporción áurea evita que se junten en un lado
        const spread = (i * 0.618) % 1
        const style = { left: `${spread * 100}%`, width: 14 + ((i * 7) % 13), animationDuration: `${3.6 + ((i * 5) % 9) / 4}s`, animationDelay: `${((i * 11) % 20) / 10}s`, '--drift': `${((i * 37) % 120) - 60}px`, '--spin': `${((i * 83) % 540) - 270}deg` } as CSSProperties
        return <svg key={i} viewBox="-17 -17 34 34" style={style} className="rain-piece absolute bottom-full">{rain[i % rain.length]}</svg>
      })}
    </div>
  )
}
