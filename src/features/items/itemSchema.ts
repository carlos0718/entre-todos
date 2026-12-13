import { z } from 'zod'
import type { Money } from '@/lib/currency'
import { ROOM_KEYS } from '@/lib/labels'
import type { Item, Room } from '@/lib/supabase'

export const itemSchema = z.object({
  name: z.string().trim().min(1, 'Escribe qué es').max(80, 'Usa hasta 80 letras'),
  room: z.enum(ROOM_KEYS as [Room, ...Room[]]),
  price: z.string(),
  link: z.string().trim().max(1000, 'El link es demasiado largo').refine((v) => v === '' || /^https?:\/\/\S+$/i.test(v), 'Pega el link completo, empezando con https://'),
  description: z.string().trim().max(500, 'Usa hasta 500 letras'),
  essential: z.boolean(),
})
export type ItemForm = z.infer<typeof itemSchema>

export const toForm = (item: Item | undefined, money: Money): ItemForm => ({
  name: item?.name ?? '', room: item?.room ?? 'cocina', price: money.toText(item?.price_estimate),
  link: item?.link ?? '', description: item?.description ?? '', essential: item ? item.priority === 'essential' : true,
})

export const toRow = (form: ItemForm, money: Money) => ({
  name: form.name, room: form.room, price_estimate: money.parse(form.price), link: form.link || null,
  description: form.description || null, priority: form.essential ? ('essential' as const) : ('later' as const),
})
