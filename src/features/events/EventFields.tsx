import { Controller, type UseFormReturn } from 'react-hook-form'
import { slugify } from '@/lib/slug'
import { Checkbox, TextField } from '@/ui/controls'
import type { EventForm } from './eventSchema'

/** Campos de un evento. Con autoSlug el link se arma solo mientras se escribe, hasta que alguien lo toca a mano. */
export function EventFields({ form, autoSlug }: { form: UseFormReturn<EventForm>; autoSlug: boolean }) {
  const { register, formState: { errors, dirtyFields }, setValue, watch, control } = form
  const follow = (field: 'slug' | 'family_slug') => (e: { target: { value: string } }) => {
    if (autoSlug && !dirtyFields[field]) setValue(field, slugify(e.target.value))
  }
  const [slug, family] = watch(['slug', 'family_slug'])

  return (
    <div className="space-y-5">
      <TextField label="Nombre del evento" placeholder="Casa abuela" error={errors.name?.message} {...register('name', { onChange: follow('slug') })} />
      <TextField label="Familia o grupo" placeholder="Apellidos, o como se llamen entre ustedes" error={errors.family_name?.message} {...register('family_name', { onChange: follow('family_slug') })} />

      <fieldset className="rounded-lg border-2 border-grout p-4">
        <legend className="px-1 font-semibold">Link del evento</legend>
        <p className="mb-4 break-all text-soft">{window.location.host}/<b className="text-ink">{slugify(slug) || '…'}</b>/<b className="text-ink">{slugify(family) || '…'}</b></p>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Parte del evento" autoCapitalize="none" spellCheck={false} error={errors.slug?.message} {...register('slug')} />
          <TextField label="Parte de la familia" autoCapitalize="none" spellCheck={false} error={errors.family_slug?.message} {...register('family_slug')} />
        </div>
      </fieldset>

      <TextField label="Fecha que esperan" type="date" hint="Opcional. Si no se sabe, dejala vacía y la ponés después." {...register('target_date')} />
      <TextField label="Alias o CBU para transferir" autoCapitalize="none" spellCheck={false} hint="Solo lo ven las personas invitadas. Podés cargarlo más adelante." error={errors.payment_alias?.message} {...register('payment_alias')} />
      <TextField label="A nombre de quién está la cuenta" hint="Así cada uno puede confirmar el titular antes de transferir." error={errors.payment_holder?.message} {...register('payment_holder')} />
      <Controller control={control} name="is_surprise" render={({ field: { value, ...field } }) => (
        <Checkbox label="Es sorpresa" hint="Mostramos un aviso para que nadie lo cuente." checked={value} {...field} />
      )} />
    </div>
  )
}
