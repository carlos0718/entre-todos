interface Currency {
  /** Como aparece en el selector. */
  label: string
  /** Para completar "Precio estimado en …". */
  plural: string
  symbol: string
  locale: string
  /** Separador decimal, o null si en la práctica no se usan centavos. */
  decimal: ',' | '.' | null
  /** Zonas horarias donde se propone por defecto. */
  zone?: RegExp
  /** Cómo se llaman ahí los datos para recibir una transferencia. */
  account: string
  example: number
}

const ACCOUNT = 'Cuenta para transferir'

// La base acepta esta misma lista (events_currency_supported)
export const CURRENCIES = {
  ARS: { label: 'Peso argentino', plural: 'pesos argentinos', symbol: '$', locale: 'es-AR', decimal: null, zone: /Argentina|Buenos_Aires/, account: 'Alias o CBU', example: 20000 },
  PEN: { label: 'Sol peruano', plural: 'soles', symbol: 'S/ ', locale: 'es-PE', decimal: '.', zone: /Lima/, account: 'Yape, Plin o cuenta (CCI)', example: 50 },
  USD: { label: 'Dólar estadounidense', plural: 'dólares', symbol: 'US$ ', locale: 'en-US', decimal: '.', zone: /Guayaquil|El_Salvador|Panama|New_York|Chicago|Los_Angeles/, account: ACCOUNT, example: 20 },
  EUR: { label: 'Euro', plural: 'euros', symbol: '€ ', locale: 'es-ES', decimal: ',', zone: /Madrid|Canary/, account: 'Bizum o IBAN', example: 20 },
  BOB: { label: 'Boliviano', plural: 'bolivianos', symbol: 'Bs ', locale: 'es-BO', decimal: ',', zone: /La_Paz/, account: ACCOUNT, example: 100 },
  BRL: { label: 'Real brasileño', plural: 'reales', symbol: 'R$ ', locale: 'pt-BR', decimal: ',', zone: /Sao_Paulo/, account: 'Clave Pix', example: 50 },
  CLP: { label: 'Peso chileno', plural: 'pesos chilenos', symbol: '$', locale: 'es-CL', decimal: null, zone: /Santiago/, account: ACCOUNT, example: 10000 },
  COP: { label: 'Peso colombiano', plural: 'pesos colombianos', symbol: '$', locale: 'es-CO', decimal: null, zone: /Bogota/, account: 'Nequi, Daviplata o cuenta', example: 50000 },
  MXN: { label: 'Peso mexicano', plural: 'pesos mexicanos', symbol: '$', locale: 'es-MX', decimal: '.', zone: /Mexico_City|Monterrey|Tijuana/, account: 'CLABE o tarjeta', example: 200 },
  PYG: { label: 'Guaraní paraguayo', plural: 'guaraníes', symbol: '₲ ', locale: 'es-PY', decimal: null, zone: /Asuncion/, account: ACCOUNT, example: 50000 },
  UYU: { label: 'Peso uruguayo', plural: 'pesos uruguayos', symbol: '$U ', locale: 'es-UY', decimal: ',', zone: /Montevideo/, account: ACCOUNT, example: 500 },
  VES: { label: 'Bolívar venezolano', plural: 'bolívares', symbol: 'Bs. ', locale: 'es-VE', decimal: ',', zone: /Caracas/, account: 'Pago Móvil o cuenta', example: 500 },
} satisfies Record<string, Currency>

export type CurrencyCode = keyof typeof CURRENCIES
export const CURRENCY_CODES = Object.keys(CURRENCIES) as [CurrencyCode, ...CurrencyCode[]]

export function guessCurrency(zone = Intl.DateTimeFormat().resolvedOptions().timeZone): CurrencyCode {
  return CURRENCY_CODES.find((code) => CURRENCIES[code].zone.test(zone)) ?? 'USD'
}

export interface Money extends Omit<Currency, 'zone'> {
  code: CurrencyCode
  /** 1500 → "S/ 1,500.00". Los centavos van siempre, salvo en las monedas donde no se usan ("$1.500"). */
  format: (amount: number) => string
  /** Igual que format pero sin símbolo, para cargar un campo. */
  toText: (amount: number | null | undefined) => string
  /** Acomoda lo que se va escribiendo: "1299.9" → "1,299.9". */
  mask: (text: string, deleting?: boolean) => string
  /** "1,299.90" → 1299.9. Vacío o cero → null. */
  parse: (text: string) => number | null
}

export function moneyFor(code: string): Money {
  const currency: Currency & { code: CurrencyCode } = code in CURRENCIES
    ? { ...CURRENCIES[code as CurrencyCode], code: code as CurrencyCode }
    : { ...CURRENCIES.USD, code: 'USD' }
  const { symbol, locale, decimal } = currency
  // 'always': en España y otros lugares "1200" va sin separador y al escribir parecería que falla
  const whole = new Intl.NumberFormat(locale, { maximumFractionDigits: 0, useGrouping: 'always' })
  const cents = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' })
  const number = (amount: number) => (decimal ? cents : whole).format(amount)

  /**
   * Separa enteros y centavos. Los miles siempre van de a tres, así que un punto o una coma con menos de tres dígitos
   * detrás son centavos, aunque el separador sea el de otro país ("25,50" en soles). La excepción es al borrar:
   * "1,234" pasa por "1,23" y ahí la coma sigue siendo la de los miles.
   */
  function split(text: string, deleting = false) {
    const tail = text.search(/[.,]\d{0,2}$/)
    const foreign = tail >= 0 && text[tail] !== decimal
    const at = tail >= 0 && !(foreign && deleting) ? tail : decimal ? text.lastIndexOf(decimal) : -1
    const digits = (part: string) => part.replace(/\D/g, '')
    if (at < 0) return { units: digits(text).slice(0, 9), cents: null }
    return { units: digits(text.slice(0, at)).slice(0, 9), cents: decimal && digits(text.slice(at + 1)).slice(0, 2) }
  }

  return {
    ...currency,
    format: (amount) => `${symbol.replace(' ', ' ')}${number(amount)}`,
    toText: (amount) => (amount ? number(amount) : ''),
    mask(text, deleting) {
      const parts = split(text, deleting)
      if (!parts.units && !parts.cents) return ''
      return whole.format(Number(parts.units)) + (parts.cents === null ? '' : decimal + parts.cents)
    },
    parse(text) {
      const parts = split(text)
      const amount = Number(`${parts.units || 0}.${parts.cents || 0}`)
      return amount > 0 ? amount : null
    },
  }
}
