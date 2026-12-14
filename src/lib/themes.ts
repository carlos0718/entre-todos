import { createContext, useContext, useLayoutEffect } from 'react'
import { daysUntil, formatDate } from './format'
import type { Room } from './backend'

type Priority = 'essential' | 'later'
type Starter = [Room, Priority, string[]]

/**
 * Una plantilla cambia la cara y las palabras de todo el evento. Los colores y la tipografía están en index.css
 * ([data-theme='…']) y el dibujo de sus piezas en ui/Tile.tsx. La base acepta esta misma lista (events_theme_supported).
 */
export interface Theme {
  id: ThemeId
  name: string
  summary: string
  /** Categorías que se ofrecen al cargar un producto. */
  rooms: Room[]
  roomNames?: Partial<Record<Room, string>>
  roomLabel: string
  anyRoom: string
  /** Cómo se lee el mosaico de fotos del inicio, con productos y sin ellos. */
  mosaic: string
  emptyMosaic: string
  date: string
  datePending: string
  essential: string
  essentialFirst: string
  essentialNeed: string
  delivered: string
  works: string
  worksAsk: string
  worksExample: string
  worksTeaser: string
  eventExample: string
  starterSummary: string
  starter: Starter[]
  /** Lo que se suma a la lista inicial en el catálogo. */
  more: Starter[]
}

export type ThemeId = 'casa' | 'navidad' | 'bebe' | 'cumple' | 'casamiento'

const home = {
  rooms: ['cocina', 'living', 'comedor', 'dormitorio', 'bano', 'lavadero', 'comida', 'general'],
  roomNames: { lavadero: 'Lavandería y limpieza', comida: 'Víveres', general: 'Toda la casa' },
  roomLabel: 'Ambiente',
  anyRoom: 'Todos los ambientes',
  date: 'Mudanza estimada',
  datePending: 'Mudanza: fecha a confirmar',
  essential: 'Para mudarse',
  essentialFirst: 'Lo primero para mudarse',
  essentialNeed: 'Hace falta para mudarse',
  delivered: 'Ya está en la casa',
  works: 'La obra',
  worksAsk: '¿Cómo va la obra?',
  worksExample: 'Terminaron el piso de la sala',
  worksTeaser: 'Mira cómo va la casa',
  eventExample: 'Casa abuela',
  starterSummary: 'cosas típicas de una casa, como refrigeradora, cama y vajilla',
  starter: [
    ['cocina', 'essential', ['Refrigeradora', 'Cocina', 'Hervidor eléctrico', 'Ollas y sartenes', 'Vajilla y cubiertos']],
    ['dormitorio', 'essential', ['Cama', 'Colchón', 'Sábanas y edredón', 'Ropero o cómoda']],
    ['bano', 'essential', ['Toallas', 'Cortina de baño', 'Pack de jabones']],
    ['lavadero', 'essential', ['Combo de escoba, recogedor y trapeador', 'Detergente para ropa']],
    ['comedor', 'essential', ['Mesa y sillas']],
    ['comida', 'essential', ['Canasta de víveres']],
    ['general', 'essential', ['Lámparas y focos']],
    ['lavadero', 'later', ['Lavadora', 'Tendedero y plancha']],
    ['cocina', 'later', ['Microondas', 'Licuadora']],
    ['living', 'later', ['Sofá', 'Televisor', 'Cortinas', 'Alfombra', 'Cuadros y portarretratos', 'Plantas']],
  ],
  more: [
    ['cocina', 'later', ['Congeladora', 'Olla arrocera', 'Horno eléctrico', 'Cafetera', 'Tostadora', 'Batidora', 'Sanguchera', 'Vasos y copas', 'Cuchillos y tabla de picar', 'Táperes', 'Escurridor de platos', 'Tacho de basura']],
    ['living', 'later', ['Mesa de centro', 'Estante para libros', 'Lámpara de pie', 'Mueble para televisor', 'Reloj de pared', 'Parlante']],
    ['comedor', 'later', ['Manteles', 'Individuales', 'Aparador con estantes']],
    ['dormitorio', 'later', ['Almohadas', 'Frazada', 'Mesa de noche o velador', 'Lámpara de noche', 'Espejo', 'Colgadores']],
    ['bano', 'later', ['Botiquín', 'Alfombra de baño', 'Champú y acondicionador', 'Papel higiénico', 'Pasta y cepillos de dientes', 'Cesto para ropa']],
    ['lavadero', 'later', ['Secadora', 'Aspiradora', 'Limpiadores y desinfectantes', 'Lavavajillas', 'Suavizante', 'Esponjas y paños', 'Guantes de limpieza', 'Balde', 'Bolsas de basura']],
    ['comida', 'later', ['Arroz', 'Fideos', 'Aceite', 'Azúcar y sal', 'Menestras', 'Conservas', 'Leche', 'Huevos', 'Frutas y verduras', 'Café e infusiones', 'Agua']],
    ['general', 'later', ['Estufa', 'Ventilador', 'Aire acondicionado', 'Internet', 'Herramientas']],
  ],
} satisfies Partial<Theme>

const party = {
  roomLabel: 'Categoría',
  anyRoom: 'Todas las categorías',
  essential: 'Para la fiesta',
  essentialFirst: 'Lo primero para la fiesta',
  essentialNeed: 'Hace falta para la fiesta',
  delivered: 'Ya lo tenemos',
  works: 'Preparativos',
  worksAsk: '¿Cómo van los preparativos?',
  worksTeaser: 'Mira cómo va la fiesta',
} satisfies Partial<Theme>

export const THEMES: Record<ThemeId, Theme> = {
  casa: {
    ...home,
    id: 'casa',
    name: 'Casa nueva',
    summary: 'Losetas de piso antiguo',
    mosaic: 'En gris, lo que todavía falta para la casa. A color y con un check, lo que ya conseguimos.',
    emptyMosaic: 'Cuando se carguen productos, aquí vas a ver la foto de cada cosa para la casa.',
  },
  navidad: {
    ...home,
    id: 'navidad',
    name: 'Casa para Navidad',
    summary: 'Una noche de estrellas',
    mosaic: 'En gris, lo que todavía falta para la casa. A color y con un check, lo que ya conseguimos.',
    emptyMosaic: 'Cuando se carguen productos, aquí vas a ver la foto de cada cosa para la casa.',
  },
  bebe: {
    id: 'bebe',
    name: 'Bebé en camino',
    summary: 'Retazos suaves con pespunte',
    rooms: ['ropa', 'dormitorio', 'bano', 'comida', 'paseo', 'general'],
    roomNames: { dormitorio: 'Cuarto', comida: 'Para comer', general: 'Otras cosas' },
    roomLabel: 'Categoría',
    anyRoom: 'Todas las categorías',
    mosaic: 'En gris, lo que todavía falta para el bebé. A color y con un check, lo que ya conseguimos.',
    emptyMosaic: 'Cuando se carguen productos, aquí vas a ver la foto de cada cosa para el bebé.',
    date: 'Llegada estimada',
    datePending: 'Llegada: fecha a confirmar',
    essential: 'Para cuando llegue',
    essentialFirst: 'Lo primero para cuando llegue',
    essentialNeed: 'Hace falta para cuando llegue',
    delivered: 'Ya lo tenemos',
    works: 'La espera',
    worksAsk: '¿Qué novedades hay?',
    worksExample: 'Ya está armada la cuna',
    worksTeaser: 'Mira cómo va todo',
    eventExample: 'Llega Mateo',
    starterSummary: 'cosas típicas para un bebé, como cuna, pañales y coche',
    starter: [
      ['dormitorio', 'essential', ['Cuna y colchón', 'Sábanas de cuna', 'Cambiador']],
      ['ropa', 'essential', ['Bodies y enterizos', 'Mantas']],
      ['bano', 'essential', ['Tina de bebé', 'Pañales', 'Toallas con capucha']],
      ['paseo', 'essential', ['Coche', 'Silla para el auto', 'Pañalera']],
      ['comida', 'later', ['Biberones', 'Silla para comer', 'Baberos']],
      ['general', 'later', ['Móvil para la cuna', 'Monitor', 'Juguetes', 'Libros de cuentos']],
    ],
    more: [
      ['dormitorio', 'later', ['Cómoda', 'Lámpara de noche', 'Sillón de lactancia', 'Humidificador', 'Cortinas']],
      ['ropa', 'later', ['Ropa de abrigo', 'Colgadores', 'Gorros y medias', 'Zapatitos']],
      ['bano', 'later', ['Toallitas húmedas', 'Champú y jabón', 'Crema y aceite', 'Termómetro', 'Bacinica']],
      ['paseo', 'later', ['Canguro o portabebé', 'Coche ligero', 'Cuna de viaje']],
      ['comida', 'later', ['Extractor de leche', 'Esterilizador', 'Almohada de lactancia', 'Platos y cubiertos', 'Vasos con tapa']],
      ['general', 'later', ['Chupones', 'Alfombra de juegos', 'Mecedora para bebé', 'Peluches', 'Álbum de fotos']],
    ],
  },
  cumple: {
    ...party,
    id: 'cumple',
    name: 'Cumpleaños',
    summary: 'Banderines de papel de colores',
    rooms: ['comida', 'decoracion', 'musica', 'regalos', 'general'],
    roomNames: { general: 'Otras cosas' },
    mosaic: 'En gris, lo que todavía falta para la fiesta. A color y con un check, lo que ya conseguimos.',
    emptyMosaic: 'Cuando se carguen productos, aquí vas a ver la foto de cada cosa para la fiesta.',
    date: 'La fiesta',
    datePending: 'La fiesta: fecha a confirmar',
    worksExample: 'Ya está reservado el local',
    eventExample: 'Los 80 de Rosa',
    starterSummary: 'cosas típicas de un cumpleaños, como torta, bebidas y música',
    starter: [
      ['comida', 'essential', ['Torta', 'Bebidas', 'Comida', 'Vajilla descartable']],
      ['decoracion', 'essential', ['Globos y guirnaldas', 'Manteles', 'Velas']],
      ['musica', 'essential', ['Parlante']],
      ['regalos', 'later', ['Regalo principal', 'Álbum de fotos', 'Recuerdos para invitados']],
      ['general', 'later', ['Alquiler del local', 'Fotógrafo']],
    ],
    more: [
      ['comida', 'later', ['Mesa de dulces', 'Bocaditos', 'Cupcakes', 'Canchita', 'Sándwiches', 'Parrilla', 'Gaseosas', 'Cerveza', 'Vino', 'Café', 'Hielo']],
      ['decoracion', 'later', ['Flores', 'Luces', 'Centros de mesa', 'Carteles', 'Fondo para fotos', 'Gorritos de fiesta', 'Pica pica y serpentinas', 'Piñata']],
      ['musica', 'later', ['DJ o banda', 'Karaoke', 'Hora loca']],
      ['regalos', 'later', ['Ramo de flores', 'Tarjeta con mensajes', 'Bolsitas de sorpresa', 'Viaje sorpresa']],
      ['general', 'later', ['Mesas y sillas', 'Toldo', 'Invitaciones', 'Juegos para niños', 'Show infantil', 'Movilidad para invitados']],
    ],
  },
  casamiento: {
    ...party,
    id: 'casamiento',
    name: 'Matrimonio',
    summary: 'Flores de jardín',
    rooms: ['comida', 'decoracion', 'musica', 'viaje', 'cocina', 'dormitorio', 'living', 'general'],
    roomNames: { general: 'Otras cosas' },
    mosaic: 'En gris, lo que todavía falta para los novios. A color y con un check, lo que ya conseguimos.',
    emptyMosaic: 'Cuando se carguen productos, aquí vas a ver la foto de cada cosa para los novios.',
    date: 'El gran día',
    datePending: 'El gran día: fecha a confirmar',
    worksExample: 'Ya elegimos el menú',
    eventExample: 'Lu y Martín',
    starterSummary: 'cosas típicas de un matrimonio, entre la fiesta, el viaje y la casa',
    starter: [
      ['comida', 'essential', ['Torta', 'Bebidas', 'Mesa de dulces']],
      ['decoracion', 'essential', ['Flores', 'Centros de mesa', 'Luces']],
      ['musica', 'essential', ['Música y sonido']],
      ['viaje', 'later', ['Pasajes', 'Noches de hotel', 'Maletas']],
      ['cocina', 'later', ['Vajilla', 'Cafetera', 'Batidora']],
      ['dormitorio', 'later', ['Juego de sábanas', 'Edredón']],
      ['living', 'later', ['Lámpara de pie']],
    ],
    more: [
      ['comida', 'later', ['Comida', 'Bocaditos', 'Vino', 'Barra de tragos', 'Copas para el brindis']],
      ['decoracion', 'later', ['Arco de flores', 'Ramo de flores', 'Velas', 'Manteles', 'Carteles']],
      ['musica', 'later', ['DJ o banda', 'Hora loca']],
      ['viaje', 'later', ['Excursiones', 'Traslados', 'Maletín de mano']],
      ['cocina', 'later', ['Ollas y sartenes', 'Olla arrocera', 'Hervidor eléctrico', 'Licuadora', 'Microondas']],
      ['dormitorio', 'later', ['Cama', 'Colchón', 'Almohadas', 'Toallas', 'Mesa de noche o velador', 'Lámparas de noche']],
      ['living', 'later', ['Sofá', 'Televisor', 'Cuadros y portarretratos', 'Alfombra', 'Plantas']],
      ['general', 'later', ['Anillos', 'Vestido y terno', 'Alquiler del local', 'Fotógrafo', 'Invitaciones', 'Recuerdos para invitados']],
    ],
  },
}

export const THEME_IDS = Object.keys(THEMES) as ThemeId[]
export const themeFor = (id: string): Theme => THEMES[id as ThemeId] ?? THEMES.casa

export const ThemeContext = createContext<Theme>(THEMES.casa)
export const useTheme = () => useContext(ThemeContext)

/** Productos para no arrancar de cero: sin precios, quien organiza los completa. */
const flat = (groups: Starter[]) => groups.flatMap(([room, priority, names]) => names.map((name) => ({ name, room, priority })))
export const starterItems = (theme: Theme) => flat(theme.starter)

/** Todo lo precargado, para elegir de a uno. Las fotos se buscan por el nombre (src/features/items/catalogPhotos.json). */
export const catalogItems = (theme: Theme) => flat([...theme.starter, ...theme.more])

export function targetText(date: string | null, theme: Theme): string {
  if (!date) return theme.datePending
  const days = daysUntil(date)
  const when = days > 1 ? `, faltan ${days} días` : days === 1 ? ', ¡es mañana!' : days === 0 ? ', ¡es hoy!' : ''
  return `${theme.date}: ${formatDate(date)}${when}`
}

/** Tarjeta de la fecha en el inicio. */
export function countdown(date: string | null, theme: Theme, today?: Date): { big: string; text: string } {
  if (!date) return { big: '¿Cuándo?', text: theme.datePending }
  const days = daysUntil(date, today)
  const text = `${theme.date}: ${formatDate(date)}`
  if (days < 0) return { big: formatDate(date), text: theme.date }
  return { big: days === 0 ? '¡Es hoy!' : days === 1 ? '¡Mañana!' : `${days} días`, text }
}

/** Viste toda la página con la plantilla mientras el componente está montado. */
export function useApplyTheme(id: ThemeId) {
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = id
    return () => { delete document.documentElement.dataset.theme }
  }, [id])
}
