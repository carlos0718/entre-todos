import type { Room } from '@/lib/supabase'

type Priority = 'essential' | 'later'
const list: [Room, Priority, string[]][] = [
  ['cocina', 'essential', ['Heladera', 'Cocina', 'Pava eléctrica', 'Ollas y sartenes', 'Vajilla y cubiertos']],
  ['dormitorio', 'essential', ['Cama y colchón', 'Sábanas y acolchado', 'Placard o cómoda']],
  ['bano', 'essential', ['Toallas', 'Cortina de baño']],
  ['comedor', 'essential', ['Mesa y sillas']],
  ['general', 'essential', ['Lámparas y focos']],
  ['lavadero', 'later', ['Lavarropas', 'Tender y plancha']],
  ['cocina', 'later', ['Microondas', 'Licuadora']],
  ['living', 'later', ['Sillón', 'Televisor', 'Cortinas', 'Alfombra', 'Cuadros y portarretratos', 'Plantas']],
]

/** Lista inicial para no arrancar de cero: sin precios, quien organiza los completa. */
export const STARTER_ITEMS = list.flatMap(([room, priority, names]) => names.map((name) => ({ name, room, priority })))
