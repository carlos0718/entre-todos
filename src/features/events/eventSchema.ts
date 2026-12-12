import { z } from 'zod'
import { isReservedSlug, slugify } from '@/lib/slug'

const slug = (missing: string) =>
  z.string().transform(slugify).refine((value) => value.length > 0, missing)

export const eventSchema = z.object({
  name: z.string().trim().min(1, 'Ponele un nombre al evento').max(60, 'Usá hasta 60 letras'),
  family_name: z.string().trim().min(1, 'Escribí la familia o el grupo').max(60, 'Usá hasta 60 letras'),
  slug: slug('El link necesita al menos una letra o un número').refine((value) => !isReservedSlug(value), 'Esa palabra la usa la app. Probá con otra'),
  family_slug: slug('El link necesita al menos una letra o un número'),
  target_date: z.string(),
  payment_alias: z.string().trim().max(60, 'Usá hasta 60 caracteres'),
  payment_holder: z.string().trim().max(80, 'Usá hasta 80 caracteres'),
  is_surprise: z.boolean(),
})

export type EventForm = z.infer<typeof eventSchema>

export const EMPTY_EVENT: EventForm = {
  name: '', family_name: '', slug: '', family_slug: '', target_date: '', payment_alias: '', payment_holder: '', is_surprise: false,
}
