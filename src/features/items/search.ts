import type { Item } from '@/lib/backend'
import { roomName } from '@/lib/labels'
import { plain } from '@/lib/slug'
import type { Theme } from '@/lib/themes'

// Cada uno escribe como habla: quien busca «heladera» o «nevera» tiene que encontrar «Refrigeradora»
const SAME_THING = [
  ['refrigeradora', 'heladera', 'nevera'], ['congeladora', 'freezer'], ['televisor', 'tv'], ['sofa', 'sillon'], ['frazada', 'manta', 'cobija'],
  ['ropero', 'armario', 'placard', 'closet'], ['lavadora', 'lavarropas'], ['hervidor', 'pava', 'tetera'], ['tacho', 'basurero'],
  ['velador', 'mesita-de-luz', 'mesa-de-luz', 'mesita-de-noche'], ['sanguchera', 'sandwichera'], ['taper', 'tupper'],
]

// «sillas» encuentra «Silla» y «sillones» encuentra «Sillón»
const singular = (word: string) => word.replace(word.length > 5 ? /(es|s)$/ : word.length > 3 ? /s$/ : /$^/, '')

/** Cada palabra buscada tiene que ser el comienzo de alguna del texto: así «olla» no trae «cebolla». */
const starts = (text: string, query: string) => query.split('-').every((word) => `-${text}`.includes(`-${singular(word)}`))

/** Igual, pero con palabras enteras: «cama» es «Cama» o «Camas», no «Cámara». */
const whole = (text: string, query: string) => query.split('-').every((word) => text.split('-').some((other) => singular(other) === singular(word)))

/** Lo que se escribió y, si ya se reconoce, las otras formas de decirlo. */
const wordings = (query: string) => [
  query,
  ...(SAME_THING.find((group) => group.some((name) => name === singular(query) || name === query || (query.length > 2 && name.startsWith(query)))) ?? []),
]

/** Productos que coinciden por nombre, descripción o ambiente. Primero los que se llaman así, después los que empiezan así. */
export function searchItems<T extends Pick<Item, 'name' | 'description' | 'room'>>(items: T[], text: string, theme: Theme): T[] {
  const query = plain(text)
  if (!query) return items
  const options = wordings(query)
  const rank = (item: T) => {
    const name = plain(item.name)
    if (options.some((option) => whole(name, option))) return 0
    if (options.some((option) => starts(name, option))) return 1
    const all = plain(`${item.name} ${item.description ?? ''} ${roomName(item.room, theme)}`)
    return options.some((option) => starts(all, option)) ? 2 : 3
  }
  return items.map((item) => ({ item, rank: rank(item) })).filter((found) => found.rank < 3).sort((a, b) => a.rank - b.rank).map((found) => found.item)
}
