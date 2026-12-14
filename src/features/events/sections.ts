import type { Item, Room } from '@/lib/backend'
import { isCovered, type ItemState } from '@/lib/progress'
import type { Theme } from '@/lib/themes'

/** Secciones del inicio que se pueden ordenar u ocultar. La base acepta esta misma lista (events_sections_supported). */
export const SECTIONS = ['story', 'items', 'done', 'works', 'pool'] as const
export type SectionId = (typeof SECTIONS)[number]

export const visibleSections = (sections: string[]) => sections.filter((id, i): id is SectionId => SECTIONS.includes(id as SectionId) && sections.indexOf(id) === i)

export const sectionName = (id: SectionId, theme: Theme) => ({ story: 'Para quién es', items: 'Lo que falta', done: 'Ya lo conseguimos', works: theme.works, pool: 'Pozo común' })[id]

/** Mueve una sección un lugar hacia arriba (-1) o hacia abajo (1). */
export function moveSection(sections: SectionId[], id: SectionId, step: -1 | 1): SectionId[] {
  const from = sections.indexOf(id)
  const to = from + step
  if (from < 0 || to < 0 || to >= sections.length) return sections
  const next = [...sections]
  next[from] = next[to]
  next[to] = id
  return next
}

/** Primero uno de cada categoría y después el resto, para no mostrar cuatro cosas de la cocina juntas. */
export function varied<T extends { item: { room: Room } }>(rows: T[]): T[] {
  const first = rows.filter((row, i) => rows.findIndex((other) => other.item.room === row.item.room) === i)
  return [...first, ...rows.filter((row) => !first.includes(row))]
}

/** Lugares de la cuadrícula resumida de la portada: 3 filas de 4 en el celular y 2 de 8 en la computadora. Si no entra todo, el último es la flecha. */
export const PHONE_SPOTS = 12
export const WIDE_SPOTS = 16

/** Orden de la cuadrícula: lo conseguido, lo que falta marcado como importante, lo que urge y el resto. Dentro de cada grupo queda el orden de la lista. */
export function homeOrder<T extends { item: Pick<Item, 'important' | 'priority'>; state: ItemState }>(rows: T[]): T[] {
  const rank = ({ item, state }: T) => (isCovered(state) ? 0 : item.important ? 1 : item.priority === 'essential' ? 2 : 3)
  return [...rows].sort((a, b) => rank(a) - rank(b))
}

/** Tarjeta de lo conseguido. */
export function coveredText(covered: number, total: number): { big: string; text: string } {
  if (total === 0) return { big: 'La lista', text: 'está por empezar' }
  if (covered === total) return { big: '¡Todo!', text: 'La lista está completa' }
  if (covered === 0) return { big: total === 1 ? '1 cosa' : `${total} cosas`, text: 'para conseguir entre todos' }
  return { big: `${covered} de ${total}`, text: covered === 1 ? 'cosa ya conseguida' : 'cosas ya conseguidas' }
}

/** Columnas del mosaico: las que dejen menos huecos en la última fila; si empatan, la que va antes. De 6 a 8 en pantallas anchas. */
export function mosaicColumns(count: number, options = [8, 7, 6]): number {
  const gaps = (columns: number) => (columns - (count % columns)) % columns
  return options.reduce((best, columns) => (gaps(columns) < gaps(best) ? columns : best))
}

/** En el celular van menos columnas para que se reconozca cada foto; de a 3 solo si la lista es corta, para no estirar la página. */
export const phoneMosaicColumns = (count: number) => mosaicColumns(count, count > 15 ? [4, 5] : [4, 3])
