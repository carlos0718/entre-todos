import { useState } from 'react'
import { unwrap, useAction } from '@/features/events/api'
import { useEvent, useMoney } from '@/features/events/EventLayout'
import { errorCode, errorMessage } from '@/lib/errors'
import { splitAmount } from '@/lib/progress'
import { supabase, type Item } from '@/lib/supabase'
import { MoneyField } from '@/ui/MoneyField'
import { Sheet } from '@/ui/Sheet'
import { Notice } from '@/ui/Tile'
import { Button, TextField } from '@/ui/controls'
import { CopyButton } from '@/ui/misc'

interface Props { item?: Item; remaining?: number; onClose: () => void }

// El producto se completó mientras la persona transfería: su plata no puede quedar sin registrar
const TAKEN = ['AMOUNT_EXCEEDS_REMAINING', 'ITEM_ALREADY_CLAIMED', 'ITEM_ALREADY_SOLVED', 'ITEM_NOT_FOUND', 'ITEM_WITHOUT_PRICE']

/** Aporte de plata en tres pasos: cuánto, a dónde transferir y aviso. Sin producto, va al pozo común. */
export function MoneySheet({ item, remaining = Infinity, onClose }: Props) {
  const { event } = useEvent()
  const money = useMoney()
  const [step, setStep] = useState<'amount' | 'transfer' | 'done'>('amount')
  const [text, setText] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string>()
  // Se fija al pasar de paso: si el total cambia mientras transfiere, lo que se le mostró no se mueve
  const [split, setSplit] = useState({ toItem: 0, toPool: 0 })
  const amount = money.parse(text)
  const total = split.toItem + split.toPool

  const declare = useAction(event.id, async (parts: { toItem: number; toPool: number }) => {
    const send = (value: number, itemId?: string) =>
      unwrap(supabase.rpc('declare_money', { p_event_id: event.id, p_amount: value, p_item_id: itemId, p_note: note || undefined }))
    if (parts.toItem) {
      await send(parts.toItem, item!.id)
      // Si fallara lo que sigue, al reintentar no se avisa dos veces esta parte
      setSplit({ toItem: 0, toPool: parts.toPool })
    }
    if (parts.toPool) await send(parts.toPool)
    setStep('done')
  }, { silent: true })
  const taken = declare.isError && split.toItem > 0 && TAKEN.includes(errorCode(declare.error))

  function next() {
    if (!amount) return setError('Escribe cuánto quieres poner.')
    setSplit(item ? splitAmount(amount, remaining) : { toItem: 0, toPool: amount })
    setStep('transfer')
  }

  if (step === 'done') {
    return (
      <Sheet title="¡Gracias!" onClose={onClose}>
        <p className="mb-6 text-lg">Ya avisamos. Cuando quien organiza vea la transferencia, la va a confirmar. El monto lo ven solo tú y quienes organizan.</p>
        <Button className="w-full" onClick={onClose}>Listo</Button>
      </Sheet>
    )
  }

  return (
    <Sheet title={item ? `Poner una parte: ${item.name}` : 'Aportar al pozo común'} onClose={onClose}>
      {step === 'amount' ? (
        <form className="space-y-5" noValidate onSubmit={(e) => { e.preventDefault(); next() }}>
          <MoneyField label="¿Cuánto quieres poner?" placeholder={money.toText(money.example)} data-autofocus value={text} error={error} hint={item ? `Faltan ${money.format(remaining)}.` : undefined}
            onChange={(value) => { setText(value); setError(undefined) }} />
          {item && amount !== null && amount > remaining && (
            <Notice tone="warm">Es más de lo que falta. Ponemos {money.format(remaining)} aquí y {money.format(amount - remaining)} en el pozo común.</Notice>
          )}
          <Button type="submit" className="w-full">Seguir</Button>
        </form>
      ) : (
        <div className="space-y-5">
          {event.payment_alias ? (
            <>
              <p className="text-lg">Transfiere <b>{money.format(total)}</b> desde tu banco o billetera digital a:</p>
              <div className="rounded-lg border-2 border-line bg-white p-4">
                <p className="text-sm text-soft">{money.account}</p>
                <p className="mb-3 text-xl font-semibold break-all select-all">{event.payment_alias}</p>
                {event.payment_holder && <p className="mb-3 text-soft">A nombre de <b className="text-ink">{event.payment_holder}</b>. Fíjate que coincida antes de confirmar.</p>}
                <CopyButton text={event.payment_alias} label="Copiar" />
              </div>
            </>
          ) : (
            <Notice tone="warm">Todavía no está cargado a dónde transferir. Pregúntale a quien organiza y, cuando transfieras {money.format(total)}, avisa aquí.</Notice>
          )}
          <TextField label="Mensaje para quien organiza" hint="Opcional. Por ejemplo, desde qué cuenta transferiste." maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />

          {taken ? (
            <Notice tone="alert">
              <p className="mb-3">Mientras tanto, alguien completó este producto. Si ya transferiste, podemos sumar tus {money.format(total)} al pozo común.</p>
              <Button busy={declare.isPending} onClick={() => { const parts = { toItem: 0, toPool: total }; setSplit(parts); declare.mutate(parts) }}>Sumarlo al pozo</Button>
            </Notice>
          ) : (
            <>
              {declare.isError && <p role="alert" className="font-semibold text-alert">{errorMessage(declare.error)}</p>}
              <Button className="w-full" busy={declare.isPending} onClick={() => declare.mutate(split)}>{declare.isPending ? 'Avisando…' : 'Ya transferí'}</Button>
              <Button variant="quiet" className="w-full" onClick={() => setStep('amount')}>Cambiar el monto</Button>
            </>
          )}
        </div>
      )}
    </Sheet>
  )
}
