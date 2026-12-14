import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { errorCode, errorMessage } from '@/lib/errors'
import { eventPath } from '@/lib/slug'
import { backend } from '@/lib/backend'
import { ThemeContext, THEMES, useApplyTheme, type ThemeId } from '@/lib/themes'
import { useToast } from '@/ui/Toast'
import { Button, ButtonLink } from '@/ui/controls'
import { unwrap } from './api'
import { EventFields } from './EventFields'
import { EMPTY_EVENT, eventSchema, type EventForm } from './eventSchema'
import { Decorated } from '@/ui/Decor'
import { ThemePicker } from './ThemePicker'

export function NewEventPage() {
  const form = useForm<EventForm>({ resolver: zodResolver(eventSchema), defaultValues: EMPTY_EVENT })
  const [theme, setTheme] = useState<ThemeId>('casa')
  useApplyTheme(theme)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { fail } = useToast()

  const save = form.handleSubmit(async (values) => {
    try {
      await unwrap(backend.rpc('create_event', {
        p_name: values.name, p_family_name: values.family_name, p_slug: values.slug, p_family_slug: values.family_slug,
        p_target_date: values.target_date || undefined, p_payment_alias: values.payment_alias, p_payment_holder: values.payment_holder, p_is_surprise: values.is_surprise, p_currency: values.currency, p_theme: theme, p_has_pool: values.has_pool,
      }))
      await queryClient.invalidateQueries({ queryKey: ['my-events'] })
      navigate(`${eventPath(values)}/organizar`, { replace: true })
    } catch (error) {
      if (errorCode(error) === 'EVENT_LINK_TAKEN') form.setError('slug', { message: errorMessage(error) }, { shouldFocus: true })
      else fail(error)
    }
  })

  return (
    <ThemeContext value={THEMES[theme]}>
      <Decorated>
        <main className="mx-auto max-w-lg px-4 py-8">
          <h1 className="mb-6 text-4xl">Crear un evento</h1>
          <form onSubmit={save} noValidate>
            <h2 className="text-xl">¿Para qué es?</h2>
            <p className="mt-1 mb-4 text-soft">Elige una plantilla. Después la puedes cambiar.</p>
            <ThemePicker value={theme} onChange={setTheme} />
            <div className="mt-8"><EventFields form={form} autoSlug /></div>
            <div className="mt-8 flex flex-col gap-2">
              <Button type="submit" busy={form.formState.isSubmitting}>Crear evento</Button>
              <ButtonLink to="/" variant="quiet">Cancelar</ButtonLink>
            </div>
          </form>
        </main>
      </Decorated>
    </ThemeContext>
  )
}
