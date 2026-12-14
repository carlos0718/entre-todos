import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { unwrap, useAction } from '@/features/events/api'
import { useEvent, useMoney } from '@/features/events/EventLayout'
import { ROOM_KEYS, roomName } from '@/lib/labels'
import { removeFiles } from '@/lib/media'
import { photoColumns } from '@/lib/photos'
import { useTheme } from '@/lib/themes'
import { backend, type Item } from '@/lib/backend'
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
  const money = useMoney()
  const { event } = useEvent()
  const theme = useTheme()
  // Si el producto se cargó con otra plantilla, su categoría sigue disponible
  const rooms = ROOM_KEYS.filter((key) => theme.rooms.includes(key) || key === item?.room)
  const { register, control, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(itemSchema), defaultValues: { ...toForm(item, money), ...(!item && { room: theme.rooms[0] }) } })
  const [photo, setPhoto] = useState<PhotoChange>()
  const save = useAction(eventId, async (values: Values) => {
    const row = { ...toRow(values, money), ...(photo !== undefined && (await photoColumns(eventId, photo))) }
    const approval = mode === 'publish' ? ('published' as const) : ('suggested' as const)
    if (item) await unwrap(backend.from('items').update({ ...row, approval }).eq('id', item.id).select('id').single())
    else await unwrap(backend.from('items').insert({ ...row, approval, event_id: eventId }).select('id').single())
    if (photo !== undefined && item?.photo_path) await removeFiles({ photo_path: item.photo_path, video_path: null, youtube_id: null })
    onDone()
  }, { done: COPY[mode].done })

  return (
    <form noValidate className="space-y-5" onSubmit={handleSubmit((values) => save.mutate(values))}>
      <TextField label="¿Qué es?" placeholder={theme.starter[0][2][0]} error={errors.name?.message} {...register('name')} />
      <SelectField label={theme.roomLabel} {...register('room')}>{rooms.map((key) => <option key={key} value={key}>{roomName(key, theme)}</option>)}</SelectField>
      <Controller control={control} name="price" render={({ field: { value, onChange } }) => (
        <MoneyField label={`Precio estimado en ${money.plural}`} hint={`Opcional. Ayuda a elegir qué regalar${event.has_pool ? ' y a saber para qué alcanza el pozo' : ''}.`} value={value} onChange={onChange} />
      )} />
      <TextField label="Link para comprarlo" type="url" inputMode="url" placeholder="https://" error={errors.link?.message} {...register('link')} />
      <TextArea label="Detalles" hint="Medidas, color, marca o lo que ayude a elegir bien." error={errors.description?.message} {...register('description')} />
      <PhotoField current={item} value={photo} onChange={setPhoto} />
      <Checkbox label={theme.essentialNeed} hint="Si no, aparece en «Más adelante»." {...register('essential')} />
      <Button type="submit" className="w-full" busy={save.isPending}>{save.isPending ? 'Guardando…' : COPY[mode].button}</Button>
    </form>
  )
}
