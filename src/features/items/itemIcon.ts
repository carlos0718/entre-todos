import {
  Armchair, Baby, Backpack, Balloon, Bath, BedDouble, BedSingle, Blinds, BookOpen, Cake, CakeSlice, Camera, Car, Coffee, CookingPot, CupSoda, Droplets, Fan, Flame, Flower2,
  GlassWater, Gift, Heater, Hotel, Lamp, LampCeiling, LampDesk, Laptop, Luggage, Microwave, Milk, Moon, Music, Package, PartyPopper, Pizza, Plane, Refrigerator, Router, Shirt,
  ShowerHead, Sofa, Speaker, Sprout, Ticket, Toilet, ToyBrick, Trash, Tv, Utensils, WashingMachine, Wine, Wrench, type LucideIcon,
} from 'lucide-react'
import { slugify } from '@/lib/slug'
import type { Room } from '@/lib/backend'
import { Blender, DiningTable, Picture, Rug, Stove, Toaster, Wardrobe } from './homeIcons'

/** Dibujos para los productos sin foto. La clave se guarda en items.icon: no cambiarle el nombre a una ya usada. */
export const DRAWINGS = {
  heladera: ['Refrigeradora', Refrigerator], horno: ['Cocina', Stove], cocina: ['Olla', CookingPot], microondas: ['Microondas', Microwave], licuadora: ['Licuadora', Blender], cafe: ['Taza', Coffee], tostadora: ['Tostadora', Toaster],
  cubiertos: ['Cubiertos', Utensils], vaso: ['Vaso', GlassWater], cama: ['Cama grande', BedDouble], 'cama-chica': ['Cama de una plaza', BedSingle], mueble: ['Ropero', Wardrobe], velador: ['Lámpara de noche', LampDesk],
  sillon: ['Sofá', Sofa], mesa: ['Mesa', DiningTable], silla: ['Silla', Armchair], tele: ['Televisor', Tv], lampara: ['Lámpara', Lamp], 'luz-de-techo': ['Luz de techo', LampCeiling], cortina: ['Cortina', Blinds], cuadro: ['Cuadro', Picture],
  alfombra: ['Alfombra', Rug], planta: ['Planta', Sprout], flores: ['Flores', Flower2], ducha: ['Ducha', ShowerHead], banera: ['Tina', Bath], inodoro: ['Inodoro', Toilet], lavarropas: ['Lavadora', WashingMachine],
  ropa: ['Ropa', Shirt], limpieza: ['Tacho', Trash], calefaccion: ['Estufa', Heater], ventilador: ['Ventilador', Fan], herramientas: ['Herramientas', Wrench], internet: ['Internet', Router], computadora: ['Computadora', Laptop],
  bebe: ['Bebé', Baby], auto: ['Auto', Car], mamadera: ['Biberón', Milk], gotas: ['Gotas', Droplets], luna: ['Luna', Moon], juguete: ['Juguete', ToyBrick], libro: ['Libro', BookOpen],
  torta: ['Torta', Cake], porcion: ['Porción de torta', CakeSlice], comida: ['Comida', Pizza], gaseosa: ['Gaseosa', CupSoda], vino: ['Copa', Wine], globo: ['Globo', Balloon], fiesta: ['Fiesta', PartyPopper], vela: ['Vela', Flame],
  parlante: ['Parlante', Speaker], musica: ['Música', Music], camara: ['Cámara', Camera], entrada: ['Entrada', Ticket], avion: ['Avión', Plane], hotel: ['Hotel', Hotel], valija: ['Maleta', Luggage], mochila: ['Mochila', Backpack],
  regalo: ['Regalo', Gift], caja: ['Caja', Package],
} satisfies Record<string, [string, LucideIcon]>

export type Drawing = keyof typeof DRAWINGS
export const DRAWING_KEYS = Object.keys(DRAWINGS) as Drawing[]

// Reconoce los nombres de Perú y los de otros países, porque cada uno escribe como habla.
// Se busca en el nombre ya sin tildes ni mayúsculas. Gana la primera que coincide, así que lo específico va antes.
const BY_NAME: [RegExp, Drawing][] = [
  [/canasta|viveres|abarrotes/, 'comida'], [/azucar/, 'vaso'], [/jabon|champu|acondicionador|detergente|suavizante|cepillos/, 'gotas'],
  [/(^|-)tina/, 'banera'], [/panalera/, 'mochila'], [/movil|monitor/, 'luna'],
  [/silla-para-el-auto|butaca/, 'auto'], [/silla-para-comer|trona/, 'bebe'], [/(^|-)coche|silla-de-paseo|bebe|bodies|enteri[tz]o/, 'bebe'], [/cuna|cambiador/, 'cama-chica'],
  [/lamparas?-de-(noche|mesa)/, 'velador'], [/velador|mesa-de-(luz|noche)/, 'mesa'], [/tostadora|sandwich/, 'tostadora'],
  [/heladera|refri|nevera|freezer|congelador/, 'heladera'], [/microondas/, 'microondas'], [/licuadora|batidora|procesadora/, 'licuadora'], [/pava|cafetera|hervidor|tetera/, 'cafe'],
  [/olla|sarten/, 'cocina'], [/cocina|horno|anafe/, 'horno'], [/vaso|copas|hielo/, 'vaso'], [/vajilla|cubierto|plato/, 'cubiertos'], [/mamadera|biberon|esterilizador/, 'mamadera'],
  [/torta/, 'torta'], [/^comida|pizza|empanada/, 'comida'], [/mesa-(de-)?dulce|postre|bocadito/, 'porcion'], [/gaseosa/, 'gaseosa'], [/bebida|vino|copa/, 'vino'], [/globo/, 'globo'], [/guirnalda|banderin|cotillon|pica-pica|serpentina|hora-loca|pinata|carteles/, 'fiesta'], [/vela(s|$)/, 'vela'],
  [/cama|colchon|sommier/, 'cama'], [/sabana|acolchado|edredon|frazada|manta|almohada/, 'cama-chica'], [/placard|comoda|ropero|armario|estante|biblioteca|botiquin|rack/, 'mueble'],
  [/ducha|cortina-de-bano/, 'ducha'], [/inodoro/, 'inodoro'], [/toall|banera/, 'banera'], [/panal|crema/, 'gotas'], [/tacho|basura|escoba|limpi(eza|ador)|aspiradora|balde|esponja|lavavajilla/, 'limpieza'],
  [/lavarropas|lavadora|secarropas|secadora/, 'lavarropas'], [/plancha|tender|tendedero|ropa|babero|percha|colgador/, 'ropa'],
  [/sillon|sofa/, 'sillon'], [/(^|-)(tele|tv|smart)/, 'tele'], [/cortina/, 'cortina'], [/alfombra/, 'alfombra'], [/cuadro|portarretrato|espejo/, 'cuadro'], [/flor|centros-de-mesa/, 'flores'], [/planta/, 'planta'],
  [/estufa|calefactor|caloventor/, 'calefaccion'], [/ventilador|aire-acondicionado/, 'ventilador'], [/herramienta|taladro/, 'herramientas'], [/internet|wifi|router/, 'internet'],
  [/lamparas|foco|luces|luz/, 'luz-de-techo'], [/lampara/, 'lampara'], [/mantel|mesa/, 'mesa'], [/silla/, 'silla'],
  [/parlante|sonido/, 'parlante'], [/musica|dj/, 'musica'], [/foto|album/, 'camara'], [/juguete|peluche/, 'juguete'], [/libro|cuento/, 'libro'],
  [/pasaje|vuelo/, 'avion'], [/hotel/, 'hotel'], [/valija|maleta|maletin/, 'valija'], [/bolso|mochila/, 'mochila'], [/excursion|entrada|invitacion/, 'entrada'], [/regalo|recuerdo|souvenir/, 'regalo'],
]

const BY_ROOM: Record<Room, Drawing> = {
  cocina: 'cocina', living: 'sillon', comedor: 'cubiertos', dormitorio: 'cama', bano: 'banera', lavadero: 'lavarropas', general: 'caja',
  ropa: 'ropa', paseo: 'bebe', comida: 'porcion', decoracion: 'fiesta', musica: 'musica', regalos: 'regalo', viaje: 'avion',
}

/** El dibujo que le toca solo: por su nombre y, si no se reconoce, por su categoría. */
export function suggestedDrawing(name: string, room: Room): Drawing {
  const slug = slugify(name)
  return BY_NAME.find(([pattern]) => pattern.test(slug))?.[1] ?? BY_ROOM[room]
}

/** El dibujo de un producto sin foto: el elegido a mano o el que le toca solo. */
export const drawingFor = (item: { name: string; room: Room; icon?: string | null }): Drawing =>
  item.icon && Object.hasOwn(DRAWINGS, item.icon) ? (item.icon as Drawing) : suggestedDrawing(item.name, item.room)
