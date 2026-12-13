import type { Ref } from 'react'
import { useBoard, useItems } from '@/features/events/api'
import { CURRENCIES, moneyFor, type CurrencyCode } from '@/lib/currency'
import { convertPrice, exchangeFor, parseRate } from '@/lib/exchange'
import { Notice } from '@/ui/Tile'
import { TextField } from '@/ui/controls'

interface Props {
  eventId: string
  from: CurrencyCode
  to: CurrencyCode
  convert: boolean
  onConvert: (convert: boolean) => void
  rate: string
  onRate: (rate: string) => void
  error?: string
  rateRef: Ref<HTMLInputElement>
}

/** Qué hacer con los precios al cambiar la moneda: convertirlos o dejar el mismo número. Muestra cómo quedan antes de guardar. */
export function CurrencyChange({ eventId, from, to, convert, onConvert, rate, onRate, error, rateRef }: Props) {
  const items = useItems(eventId)
  const board = useBoard(eventId)
  const [before, after] = [moneyFor(from), moneyFor(to)]
  const exchange = exchangeFor(from, to)
  const value = parseRate(rate, exchange.weak)

  // Los más caros primero: ahí se nota enseguida un tipo de cambio mal escrito
  const priced = (items.data ?? []).filter((item) => item.price_estimate !== null).sort((a, b) => b.price_estimate! - a.price_estimate!)
  const given = board.data ? board.data.pool.balance + board.data.pool.declared + board.data.pool.used
    + Object.values(board.data.items).reduce((sum, item) => sum + item.confirmed + item.declared, 0) : 0

  return (
    <div className="space-y-5 empty:hidden">
      {priced.length > 0 && (
        <fieldset className="rounded-lg border-2 border-line p-4">
          <legend className="px-1 font-semibold">Precios de la lista</legend>
          <div className="space-y-3">
            <Choice checked={convert} onChange={() => onConvert(true)} label={`Convertirlos a ${after.plural}`} hint="Con el tipo de cambio que escribas." />
            <Choice checked={!convert} onChange={() => onConvert(false)} label="Dejar los mismos números" hint={`Si ya los habías cargado en ${after.plural}.`} />
          </div>
          {convert && (
            <div className="mt-5">
              <TextField ref={rateRef} label={`¿Cuántos ${before.code === exchange.weak ? before.plural : after.plural} vale 1 ${CURRENCIES[exchange.strong].label.toLowerCase()}?`}
                inputMode="decimal" autoComplete="off" value={rate} onChange={(e) => onRate(e.target.value)} error={error} />
              {value !== null && (
                <div className="mt-4" aria-live="polite">
                  <p className="font-semibold">{priced.length === 1 ? 'Así queda el precio:' : `Así quedan los ${priced.length} precios:`}</p>
                  <ul className="mt-1 divide-y-2 divide-line">
                    {priced.slice(0, 3).map((item) => (
                      <li key={item.id} className="py-2.5">
                        {item.name}
                        <span className="block text-soft">{before.format(item.price_estimate!)} → <b className="text-ink">{after.format(convertPrice(item.price_estimate!, value, exchange, to))}</b></span>
                      </li>
                    ))}
                  </ul>
                  {priced.length > 3 && <p className="text-sm text-soft">Y {priced.length - 3} más.</p>}
                </div>
              )}
            </div>
          )}
        </fieldset>
      )}
      {given > 0 && (
        <Notice tone="alert">
          Ya hay {before.format(given)} en aportes y no se convierten: van a figurar como {after.format(given)}. {convert && priced.length > 0 && 'Los productos que ya tienen aportes pueden mostrar mal cuánto falta. '}
          Lo mejor es cambiar la moneda antes de recibir plata.
        </Notice>
      )}
    </div>
  )
}

function Choice({ label, hint, ...props }: { label: string; hint: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex items-start gap-3">
      <input type="radio" name="currency-prices" className="mt-1 size-5 shrink-0 accent-brand" {...props} />
      <span><span className="font-semibold">{label}</span><span className="block text-sm text-soft">{hint}</span></span>
    </label>
  )
}
