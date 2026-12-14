import type { ReactNode } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { CURRENCIES, CURRENCY_CODES } from '@/lib/currency'
import { slugify } from '@/lib/slug'
import { useTheme } from '@/lib/themes'
import { Checkbox, SelectField, TextField } from '@/ui/controls'
import type { EventForm } from './eventSchema'

/** Campos de un evento. Con autoSlug el link se arma solo mientras se escribe, hasta que alguien lo toca a mano. */
export function EventFields({ form, autoSlug, afterCurrency, poolNote }: { form: UseFormReturn<EventForm>; autoSlug: boolean; afterCurrency?: ReactNode; poolNote?: ReactNode }) {
  const { register, formState: { errors, dirtyFields }, setValue, watch, control } = form
  const follow = (field: 'slug' | 'family_slug') => (e: { target: { value: string } }) => {
    if (autoSlug && !dirtyFields[field]) setValue(field, slugify(e.target.value))
  }
  const [slug, family, currency, hasPool] = watch(['slug', 'family_slug', 'currency', 'has_pool'])

  return (
    <div className="space-y-5">
      <TextField label="Nombre del evento" placeholder={useTheme().eventExample} error={errors.name?.message} {...register('name', { onChange: follow('slug') })} />
      <TextField label="Familia o grupo" placeholder="Apellidos, o como se llamen entre ustedes" error={errors.family_name?.message} {...register('family_name', { onChange: follow('family_slug') })} />

      <fieldset className="rounded-lg border-2 border-line p-4">
        <legend className="px-1 font-semibold">Link del evento</legend>
        <p className="mb-4 break-all text-soft">{window.location.host}/<b className="text-ink">{slugify(slug) || '…'}</b>/<b className="text-ink">{slugify(family) || '…'}</b></p>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Parte del evento" autoCapitalize="none" spellCheck={false} error={errors.slug?.message} {...register('slug')} />
          <TextField label="Parte de la familia" autoCapitalize="none" spellCheck={false} error={errors.family_slug?.message} {...register('family_slug')} />
        </div>
      </fieldset>

      <TextField label="Fecha que esperan" type="date" hint="Opcional. Si no se sabe, déjala vacía y la pones después." {...register('target_date')} />
      <SelectField label="Moneda" hint={hasPool ? 'Se usa en los precios, los aportes y el pozo.' : 'Se usa en los precios.'} {...register('currency')}>
        {CURRENCY_CODES.map((code) => <option key={code} value={code}>{CURRENCIES[code].label} ({CURRENCIES[code].symbol.trim()})</option>)}
      </SelectField>
      {afterCurrency}
      <Controller control={control} name="has_pool" render={({ field: { value, ...field } }) => (
        <Checkbox label="Tener un pozo común" hint="Además de regalar productos, cada uno puede transferir lo que quiera. Si lo quitas, solo se regalan productos." checked={value} {...field} />
      )} />
      {poolNote}
      {/* Al quitar el pozo los datos no se borran: si se vuelve a poner, siguen cargados */}
      {hasPool && (
        <>
          <TextField label={CURRENCIES[currency].account} autoCapitalize="none" spellCheck={false} hint="A dónde transferir. Solo lo ven las personas invitadas. Puedes cargarlo más adelante." error={errors.payment_alias?.message} {...register('payment_alias')} />
          <TextField label="A nombre de quién está la cuenta" hint="Así cada uno puede confirmar el titular antes de transferir." error={errors.payment_holder?.message} {...register('payment_holder')} />
        </>
      )}
      <Controller control={control} name="is_surprise" render={({ field: { value, ...field } }) => (
        <Checkbox label="Es sorpresa" hint="Mostramos un aviso para que nadie lo cuente." checked={value} {...field} />
      )} />
    </div>
  )
}
