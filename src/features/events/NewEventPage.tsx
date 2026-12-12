import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { errorCode, errorMessage } from '@/lib/errors'
import { eventPath } from '@/lib/slug'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/ui/Toast'
import { Button, ButtonLink } from '@/ui/controls'
import { unwrap } from './api'
import { EventFields } from './EventFields'
import { EMPTY_EVENT, eventSchema, type EventForm } from './eventSchema'

export function NewEventPage() {
  const form = useForm<EventForm>({ resolver: zodResolver(eventSchema), defaultValues: EMPTY_EVENT })
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { fail } = useToast()

  const save = form.handleSubmit(async (values) => {
    try {
      await unwrap(supabase.rpc('create_event', {
        p_name: values.name, p_family_name: values.family_name, p_slug: values.slug, p_family_slug: values.family_slug,
        p_target_date: values.target_date || undefined, p_payment_alias: values.payment_alias, p_payment_holder: values.payment_holder, p_is_surprise: values.is_surprise,
      }))
      await queryClient.invalidateQueries({ queryKey: ['my-events'] })
      navigate(`${eventPath(values)}/organizar`, { replace: true })
    } catch (error) {
      if (errorCode(error) === 'EVENT_LINK_TAKEN') form.setError('slug', { message: errorMessage(error) }, { shouldFocus: true })
      else fail(error)
    }
  })

  return (
    <main className="mx-auto max-w-lg px-4 py-8">
      <h1 className="mb-6 text-4xl">Crear un evento</h1>
      <form onSubmit={save} noValidate>
        <EventFields form={form} autoSlug />
        <div className="mt-8 flex flex-col gap-2">
          <Button type="submit" busy={form.formState.isSubmitting}>Crear evento</Button>
          <ButtonLink to="/" variant="quiet">Cancelar</ButtonLink>
        </div>
      </form>
    </main>
  )
}
