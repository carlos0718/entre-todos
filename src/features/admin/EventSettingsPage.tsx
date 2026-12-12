import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { unwrap, useAction } from '@/features/events/api'
import { EventFields } from '@/features/events/EventFields'
import { useEvent } from '@/features/events/EventLayout'
import { eventSchema, type EventForm } from '@/features/events/eventSchema'
import { eventPath, slugify } from '@/lib/slug'
import { supabase } from '@/lib/supabase'
import { Notice } from '@/ui/Tile'
import { Button } from '@/ui/controls'

export function EventSettingsPage() {
  const { event } = useEvent()
  const navigate = useNavigate()
  const form = useForm<EventForm>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      name: event.name, family_name: event.family_name, slug: event.slug, family_slug: event.family_slug, target_date: event.target_date ?? '',
      payment_alias: event.payment_alias ?? '', payment_holder: event.payment_holder ?? '', is_surprise: event.is_surprise,
    },
  })
  const [slug, family] = form.watch(['slug', 'family_slug'])
  const linkChanges = slugify(slug) !== event.slug || slugify(family) !== event.family_slug

  const save = useAction(event.id, async (values: EventForm) => {
    await unwrap(supabase.from('events').update({
      ...values, target_date: values.target_date || null, payment_alias: values.payment_alias || null, payment_holder: values.payment_holder || null,
    }).eq('id', event.id).select('id').single())
    if (eventPath(values) !== eventPath(event)) navigate(`${eventPath(values)}/organizar/evento`, { replace: true })
  }, { done: 'Cambios guardados' })

  return (
    <form noValidate onSubmit={form.handleSubmit((values) => save.mutate(values))}>
      <EventFields form={form} autoSlug={false} />
      {linkChanges && <div className="mt-5"><Notice tone="alert">Cambiaste el link: los que ya mandaste van a dejar de funcionar. Acordate de compartir el nuevo.</Notice></div>}
      <Button type="submit" className="mt-6 w-full" busy={save.isPending}>Guardar cambios</Button>
    </form>
  )
}
