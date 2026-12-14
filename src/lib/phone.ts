import type { CurrencyCode } from './currency'

/** Código de país y dígitos de un celular donde se usa cada moneda. El dólar se usa en muchos países: ahí hay que escribirlo completo. */
const PHONES: Partial<Record<CurrencyCode, { dial: string; digits: number }>> = {
  ARS: { dial: '54', digits: 10 }, PEN: { dial: '51', digits: 9 }, EUR: { dial: '34', digits: 9 }, BOB: { dial: '591', digits: 8 }, BRL: { dial: '55', digits: 11 }, CLP: { dial: '56', digits: 9 },
  COP: { dial: '57', digits: 10 }, MXN: { dial: '52', digits: 10 }, PYG: { dial: '595', digits: 9 }, UYU: { dial: '598', digits: 8 }, VES: { dial: '58', digits: 10 },
}
const countryOf = (phone: string) => Object.values(PHONES).find(({ dial }) => phone.startsWith(dial))

/**
 * "987 654 321" → "51987654321", como lo pide WhatsApp. Sin código de país se usa el del lugar del evento.
 * Devuelve null si falta algo o sobra algún dígito.
 */
export function parsePhone(text: string, currency: string): string | null {
  if (!/^[\d\s+().-]+$/.test(text.trim())) return null
  const international = /^\s*(\+|00)/.test(text)
  const digits = text.replace(/\D/g, '').replace(/^0+/, '')
  const local = PHONES[currency as CurrencyCode]
  let phone = digits
  if (!international) {
    if (!local) return null
    if (digits.length === local.digits) phone = local.dial + digits
    else if (!digits.startsWith(local.dial)) return null
  }
  const country = countryOf(phone)
  // En Argentina, WhatsApp pide un 9 después del código de país
  if (country?.dial === '54' && phone.length === 12) phone = `549${phone.slice(2)}`
  const extra = country?.dial === '54' ? 1 : 0
  if (country && phone.length !== country.dial.length + country.digits + extra) return null
  return /^[1-9]\d{7,14}$/.test(phone) ? phone : null
}

/** "51987654321" → "+51 987 654 321" */
export function formatPhone(phone: string): string {
  const dial = countryOf(phone)?.dial
  return dial ? `+${dial} ${phone.slice(dial.length).replace(/(\d{3})(?=\d)/g, '$1 ')}` : `+${phone}`
}

export const phoneExample = (currency: string) => (currency === 'PEN' ? '987 654 321' : `+${PHONES[currency as CurrencyCode]?.dial ?? '1'} …`)

export const whatsappLink = (phone: string, message: string) => `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
