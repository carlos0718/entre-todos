import { z } from 'zod'
import { CURRENCY_CODES, guessCurrency } from '@/lib/currency'
import { isReservedSlug, slugify } from '@/lib/slug'

const slug = (missing: string) =>
  z.string().transform(slugify).refine((value) => value.length > 0, missing)

export const eventSchema = z.object({
  name: z.string().trim().min(1, 'Ponle un nombre al evento').max(60, 'Usa hasta 60 letras'),
  family_name: z.string().trim().min(1, 'Escribe la familia o el grupo').max(60, 'Usa hasta 60 letras'),
  slug: slug('El link necesita al menos una letra o un número').refine((value) => !isReservedSlug(value), 'Esa palabra la usa la app. Prueba con otra'),
  family_slug: slug('El link necesita al menos una letra o un número'),
  target_date: z.string(),
  currency: z.enum(CURRENCY_CODES),
  has_pool: z.boolean(),
  payment_alias: z.string().trim().max(60, 'Usa hasta 60 caracteres'),
  payment_holder: z.string().trim().max(80, 'Usa hasta 80 caracteres'),
  is_surprise: z.boolean(),
})

export type EventForm = z.infer<typeof eventSchema>

export const EMPTY_EVENT: EventForm = {
  currency: guessCurrency(),
  name: '', family_name: '', slug: '', family_slug: '', target_date: '', has_pool: true, payment_alias: '', payment_holder: '', is_surprise: false,
}
