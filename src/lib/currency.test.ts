import { describe, expect, test } from 'vitest'
import { CURRENCY_CODES, guessCurrency, moneyFor } from './currency'

const soles = moneyFor('PEN')
const pesos = moneyFor('ARS')
/** Escribe letra por letra, como en el celular. */
const type = (money: typeof soles, keys: string) => [...keys].reduce((text, key) => money.mask(text + key), '')

describe('soles', () => {
  test('muestra siempre los centavos', () => {
    expect(soles.format(400)).toBe('S/\u00a0400.00')
    expect(soles.format(1500)).toBe('S/\u00a01,500.00')
    expect(soles.format(1250000)).toBe('S/\u00a01,250,000.00')
    expect(soles.format(0)).toBe('S/\u00a00.00')
    expect(soles.format(1299.9)).toBe('S/ 1,299.90')
  })

  test('escribir centavos no multiplica el monto', () => {
    expect(type(soles, '25.50')).toBe('25.50')
    expect(soles.parse(type(soles, '25.50'))).toBe(25.5)
    expect(soles.parse(type(soles, '1299.90'))).toBe(1299.9)
    expect(soles.parse(type(soles, '25.999'))).toBe(25.99)
  })

  test('acepta la coma si el teclado es de otro país', () => expect(soles.parse(type(soles, '1299,90'))).toBe(1299.9))

  test('borrar un dígito no convierte los miles en centavos', () => expect(soles.mask('1,23', true)).toBe('123'))

  test.each([['25,50', 25.5], ['25.5', 25.5], ['1.299,90', 1299.9], ['S/ 1,299.90', 1299.9], ['1,299', 1299], ['1299', 1299]])('pegar %j', (text, amount) =>
    expect(soles.parse(soles.mask(text))).toBe(amount),
  )

  test('borrar centavos de a uno', () => expect(soles.mask('25.5', true)).toBe('25.5'))
})

describe('pesos argentinos', () => {
  test('sin centavos y con punto de miles', () => {
    expect(pesos.format(1250000)).toBe('$1.250.000')
    expect(type(pesos, '1250000')).toBe('1.250.000')
    expect(pesos.parse('$1.250.000')).toBe(1250000)
  })

  test('al pegar con centavos los descarta, no multiplica', () => {
    expect(pesos.mask('1.500,50')).toBe('1.500')
    expect(pesos.mask('1.50', true)).toBe('150')
  })
})

test.each(CURRENCY_CODES)('%s: lo que se muestra en un campo se vuelve a leer igual', (code) => {
  const money = moneyFor(code)
  for (const amount of [5, 1200, 850000, ...(money.decimal ? [0.5, 1299.9, 10.05] : [])]) {
    const text = money.toText(amount)
    expect(money.parse(text)).toBe(amount)
    expect(money.mask(text)).toBe(text)
  }
  expect(money.parse('')).toBeNull()
  expect(money.parse('0')).toBeNull()
})

test('propone la moneda según el lugar', () => {
  expect(guessCurrency('America/Lima')).toBe('PEN')
  expect(guessCurrency('America/Argentina/Cordoba')).toBe('ARS')
  expect(guessCurrency('America/Buenos_Aires')).toBe('ARS')
  expect(guessCurrency('Asia/Tokyo')).toBe('USD')
})
