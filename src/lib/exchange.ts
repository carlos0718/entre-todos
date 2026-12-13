import { CURRENCIES, moneyFor, type CurrencyCode } from './currency'

export interface Exchange {
  /** La moneda que vale más: el tipo de cambio se pide como se dice en la calle, "1 sol = 400 pesos". */
  strong: CurrencyCode
  weak: CurrencyCode
  /** true si para pasar a la moneda nueva hay que dividir. */
  divide: boolean
}

/** El monto de ejemplo de cada moneda alcanza para saber cuál vale más: cuanto más chico, más vale. */
export function exchangeFor(from: CurrencyCode, to: CurrencyCode): Exchange {
  const divide = CURRENCIES[to].example <= CURRENCIES[from].example
  return divide ? { strong: to, weak: from, divide } : { strong: from, weak: to, divide }
}

/**
 * Lee un tipo de cambio. A diferencia de los montos puede tener muchos decimales ("3.745"), así que un separador solo es de
 * miles si está donde esa moneda los usa: "1.450" son 1450 pesos argentinos, pero 1,45 soles.
 */
export function parseRate(text: string, weak: CurrencyCode): number | null {
  const clean = text.replace(/\s/g, '')
  if (!/^\d[\d.,]*$/.test(clean)) return null
  const thousands = moneyFor(weak).toText(1000)[1]
  const last = Math.max(clean.lastIndexOf('.'), clean.lastIndexOf(','))
  const separator = clean[last]
  const repeated = last >= 0 && clean.indexOf(separator) !== last
  const isThousands = repeated || (separator === thousands && /^[1-9]\d{0,2}([.,]\d{3})+$/.test(clean))
  const digits = (part: string) => part.replace(/\D/g, '')
  const rate = last < 0 || isThousands ? Number(digits(clean)) : Number(`${digits(clean.slice(0, last))}.${digits(clean.slice(last + 1)) || 0}`)
  return rate > 0 && rate < 1e9 ? rate : null
}

/** La misma cuenta que hace change_currency en la base: sirve para mostrar cómo van a quedar los precios. */
export function convertPrice(price: number, rate: number, { divide }: Exchange, to: CurrencyCode): number {
  const unit = moneyFor(to).decimal ? 100 : 1
  const exact = divide ? price / rate : price * rate
  // toPrecision saca los restos de la cuenta en binario (1.005 * 100 = 100.49999…)
  return Math.max(1, Math.round(Number((exact * unit).toPrecision(14)))) / unit
}
