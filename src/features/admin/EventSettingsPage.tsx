import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useLocation, useNavigate } from 'react-router-dom'
import { unwrap, useAction, useBoard, useItems } from '@/features/events/api'
import { EventFields } from '@/features/events/EventFields'
import { useEvent, useMoney } from '@/features/events/EventLayout'
import { eventSchema, type EventForm } from '@/features/events/eventSchema'
import type { CurrencyCode } from '@/lib/currency'
import { exchangeFor, parseRate } from '@/lib/exchange'
import { eventPath, slugify } from '@/lib/slug'
import { backend } from '@/lib/backend'
import { Notice } from '@/ui/Tile'
import { Button } from '@/ui/controls'
import { CurrencyChange } from './CurrencyChange'

export function EventSettingsPage() {
  const { event } = useEvent()
  const navigate = useNavigate()
  const { hash } = useLocation()
  const form = useForm<EventForm>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      name: event.name, family_name: event.family_name, slug: event.slug, family_slug: event.family_slug, target_date: event.target_date ?? '',
      has_pool: event.has_pool, payment_alias: event.payment_alias ?? '', payment_holder: event.payment_holder ?? '', is_surprise: event.is_surprise,
      currency: event.currency as CurrencyCode,
    },
  })
  const { setFocus } = form
  // «Personalizar link» y los avisos de «falta cargar a dónde transferir» llevan directo a su campo
  useEffect(() => {
    if (hash === '#transferir') setFocus('payment_alias')
    if (hash === '#link') setFocus('slug')
  }, [hash, setFocus])
  const [slug, family] = form.watch(['slug', 'family_slug'])
  const from = event.currency as CurrencyCode
  const currency = form.watch('currency')
  const currencyChanges = currency !== from
  const items = useItems(event.id)
  const money = useMoney()
  const pool = useBoard(event.id).data?.pool
  const inPool = pool ? pool.balance + pool.declared : 0
  const hasPrices = items.data?.some((item) => item.price_estimate !== null) ?? true
  const [convert, setConvert] = useState(true)
  // El tipo de cambio es de un par de monedas: si se elige otra, se pide de nuevo
  const [typed, setTyped] = useState({ currency, rate: '' })
  const rate = typed.currency === currency ? typed.rate : ''
  const rateInput = useRef<HTMLInputElement>(null)
  const [rateError, setRateError] = useState<string>()
  const linkChanges = slugify(slug) !== event.slug || slugify(family) !== event.family_slug

  const save = useAction(event.id, async ({ currency: to, ...values }: EventForm) => {
    const exchange = exchangeFor(from, to)
    const factor = to !== from && convert && hasPrices ? parseRate(rate, exchange.weak) : null
    await unwrap(backend.from('events').update({
      ...values, target_date: values.target_date || null, payment_alias: values.payment_alias || null, payment_holder: values.payment_holder || null,
    }).eq('id', event.id).select('id').single()).catch((error) => {
      // Al guardar en la tabla, Amplify solo avisa que hubo un conflicto. Acá el único posible es el link repetido.
      throw error?.code === 'WRITE_CONFLICT' ? new Error('EVENT_LINK_TAKEN') : error
    })
    if (to !== from) {
      await unwrap(backend.rpc('change_currency', { p_event_id: event.id, p_from: from, p_to: to, ...(factor !== null && { p_rate: factor, p_divide: exchange.divide }) }))
      setTyped({ currency: to, rate: '' })
    }
    if (eventPath(values) !== eventPath(event)) navigate(`${eventPath(values)}/organizar/evento`, { replace: true })
  }, { done: 'Cambios guardados' })

  function submit(values: EventForm) {
    if (currencyChanges && convert && hasPrices && parseRate(rate, exchangeFor(from, values.currency).weak) === null) {
      setRateError('Escribe el tipo de cambio, o elige dejar los mismos números.')
      rateInput.current?.focus()
      return
    }
    save.mutate(values)
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(submit)}>
      <EventFields form={form} autoSlug={false} afterCurrency={currencyChanges && (
        <CurrencyChange eventId={event.id} from={from} to={currency} convert={convert} onConvert={setConvert} rateRef={rateInput}
          rate={rate} onRate={(value) => { setTyped({ currency, rate: value }); setRateError(undefined) }} error={rateError} />
      )} poolNote={!form.watch('has_pool') && inPool > 0 && (
        <Notice tone="warm">El pozo ya tiene {money.format(inPool)}{pool!.declared > 0 && ', contando lo que falta confirmar'}. Nadie más va a poder aportar, pero esa plata no se pierde: la sigues viendo en «Pozo» y puedes usarla para comprar.</Notice>
      )} />
      {linkChanges && <div className="mt-5"><Notice tone="alert">Cambiaste el link: los que ya enviaste van a dejar de funcionar. Acuérdate de compartir el nuevo.</Notice></div>}
      <Button type="submit" className="mt-6 w-full" busy={save.isPending} disabled={currencyChanges && !items.data}>Guardar cambios</Button>
    </form>
  )
}
