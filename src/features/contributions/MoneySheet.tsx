import { useState } from 'react'
import { unwrap, useAction } from '@/features/events/api'
import { useEvent, useMoney } from '@/features/events/EventLayout'
import { Organizers } from '@/features/events/Organizers'
import { errorMessage } from '@/lib/errors'
import { backend } from '@/lib/backend'
import { MoneyField } from '@/ui/MoneyField'
import { Sheet } from '@/ui/Sheet'
import { Notice } from '@/ui/Tile'
import { Button, TextField } from '@/ui/controls'
import { CopyButton } from '@/ui/misc'

/** Aporte al pozo común en tres pasos: cuánto, a dónde transferir y aviso. `wish` llega escrito si se entra desde un producto. */
export function MoneySheet({ wish: initialWish = '', onClose }: { wish?: string; onClose: () => void }) {
  const { event } = useEvent()
  const money = useMoney()
  const [step, setStep] = useState<'amount' | 'transfer' | 'done'>('amount')
  const [text, setText] = useState('')
  const [wish, setWish] = useState(initialWish)
  const [note, setNote] = useState('')
  const [error, setError] = useState<string>()
  const amount = money.parse(text)

  const declare = useAction(event.id, async () => {
    await unwrap(backend.rpc('declare_money', { p_event_id: event.id, p_amount: amount!, p_note: note || undefined, p_wish: wish || undefined }))
    setStep('done')
  }, { silent: true })

  if (step === 'done') {
    return (
      <Sheet title="¡Gracias!" onClose={onClose}>
        <p className="mb-6 text-lg">Ya avisamos. Cuando quien organiza vea la transferencia, la va a confirmar. El monto lo ven solo tú y quienes organizan.</p>
        <Button className="w-full" onClick={onClose}>Listo</Button>
      </Sheet>
    )
  }

  return (
    <Sheet title="Aportar al pozo común" onClose={onClose}>
      {step === 'amount' ? (
        <form className="space-y-5" noValidate onSubmit={(e) => { e.preventDefault(); if (amount) setStep('transfer'); else setError('Escribe cuánto quieres poner.') }}>
          <MoneyField label="¿Cuánto quieres poner?" placeholder={money.toText(money.example)} data-autofocus value={text} error={error} onChange={(value) => { setText(value); setError(undefined) }} />
          <TextField label="¿Para qué te gustaría que se use?" hint="Opcional. Es una idea para quien organiza, no reserva nada." maxLength={80} value={wish} onChange={(e) => setWish(e.target.value)} />
          <Button type="submit" className="w-full">Seguir</Button>
        </form>
      ) : (
        <div className="space-y-5">
          {event.payment_alias ? (
            <>
              <p className="text-lg">Transfiere <b>{money.format(amount!)}</b> desde tu banco o billetera digital a:</p>
              <div className="rounded-lg border-2 border-line bg-white p-4">
                <p className="text-sm text-soft">{money.account}</p>
                <p className="mb-3 text-xl font-semibold break-all select-all">{event.payment_alias}</p>
                {event.payment_holder && <p className="mb-3 text-soft">A nombre de <b className="text-ink">{event.payment_holder}</b>. Fíjate que coincida antes de confirmar.</p>}
                <CopyButton text={event.payment_alias} label="Copiar" />
              </div>
            </>
          ) : (
            <>
              <Notice tone="warm">Todavía no está cargado a dónde transferir. Pregúntale a quien organiza y, cuando transfieras {money.format(amount!)}, avisa aquí.</Notice>
              <Organizers />
            </>
          )}
          <TextField label="Mensaje para quien organiza" hint="Opcional. Por ejemplo, desde qué cuenta transferiste." maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
          {declare.isError && <p role="alert" className="font-semibold text-alert">{errorMessage(declare.error)}</p>}
          <Button className="w-full" busy={declare.isPending} onClick={() => declare.mutate()}>{declare.isPending ? 'Avisando…' : 'Ya transferí'}</Button>
          <Button variant="quiet" className="w-full" onClick={() => setStep('amount')}>Cambiar el monto</Button>
        </div>
      )}
    </Sheet>
  )
}
