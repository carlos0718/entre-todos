import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { unwrap, useAction } from '@/features/events/api'
import { ROOMS, ROOM_KEYS } from '@/lib/labels'
import { uploadPhoto } from '@/lib/photos'
import { supabase, type Item } from '@/lib/supabase'
import { MoneyField } from '@/ui/MoneyField'
import { PhotoField, type PhotoChange } from '@/ui/PhotoField'
import { Button, Checkbox, SelectField, TextArea, TextField } from '@/ui/controls'
import { itemSchema, toForm, toRow, type ItemForm as Values } from './itemSchema'

interface Props { eventId: string; item?: Item; mode: 'suggest' | 'publish'; onDone: () => void }

const COPY = {
  suggest: { button: 'Enviar sugerencia', done: '¡Gracias! Quien organiza la va a revisar.' },
  publish: { button: 'Guardar producto', done: 'Producto guardado' },
}

/** Formulario único para sugerir, cargar, editar y aprobar un producto. */
export function ItemForm({ eventId, item, mode, onDone }: Props) {
  const { register, control, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(itemSchema), defaultValues: toForm(item) })
  const [photo, setPhoto] = useState<PhotoChange>()
  const save = useAction(eventId, async (values: Values) => {
    const row = { ...toRow(values), ...(photo !== undefined && { photo_path: photo && (await uploadPhoto(eventId, photo)) }) }
    const approval = mode === 'publish' ? ('published' as const) : ('suggested' as const)
    if (item) await unwrap(supabase.from('items').update({ ...row, approval }).eq('id', item.id).select('id').single())
    else await unwrap(supabase.from('items').insert({ ...row, approval, event_id: eventId }).select('id').single())
    onDone()
  }, { done: COPY[mode].done })

  return (
    <form noValidate className="space-y-5" onSubmit={handleSubmit((values) => save.mutate(values))}>
      <TextField label="¿Qué es?" placeholder="Heladera" error={errors.name?.message} {...register('name')} />
      <SelectField label="Ambiente" {...register('room')}>{ROOM_KEYS.map((key) => <option key={key} value={key}>{ROOMS[key]}</option>)}</SelectField>
      <Controller control={control} name="price" render={({ field: { value, onChange } }) => (
        <MoneyField label="Precio estimado en pesos" hint="Opcional. Sin precio se puede regalar entero, pero no poner una parte." value={value} onChange={onChange} />
      )} />
      <TextField label="Link para comprarlo" type="url" inputMode="url" placeholder="https://" error={errors.link?.message} {...register('link')} />
      <TextArea label="Detalles" hint="Medidas, color, marca o lo que ayude a elegir bien." error={errors.description?.message} {...register('description')} />
      <PhotoField current={item?.photo_path} value={photo} onChange={setPhoto} />
      <Checkbox label="Hace falta para mudarse" hint="Si no, aparece en «Más adelante»." {...register('essential')} />
      <Button type="submit" className="w-full" busy={save.isPending}>{save.isPending ? 'Guardando…' : COPY[mode].button}</Button>
    </form>
  )
}
