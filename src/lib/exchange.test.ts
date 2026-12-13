import { describe, expect, test } from 'vitest'
import { convertPrice, exchangeFor, parseRate } from './exchange'

test('el tipo de cambio se pide por una unidad de la moneda que vale más', () => {
  expect(exchangeFor('ARS', 'PEN')).toEqual({ strong: 'PEN', weak: 'ARS', divide: true })
  expect(exchangeFor('PEN', 'ARS')).toEqual({ strong: 'PEN', weak: 'ARS', divide: false })
  expect(exchangeFor('PEN', 'USD')).toEqual({ strong: 'USD', weak: 'PEN', divide: true })
})

describe('leer el tipo de cambio', () => {
  test.each([
    ['400', 'ARS', 400], ['1.450', 'ARS', 1450], ['1450', 'ARS', 1450], ['1.450,50', 'ARS', 1450.5], ['412,5', 'ARS', 412.5], ['412.5', 'ARS', 412.5],
    ['3.745', 'PEN', 3.745], ['3,75', 'PEN', 3.75], ['3.7', 'PEN', 3.7], ['1,200', 'PEN', 1200], ['0.923', 'EUR', 0.923], ['0,923', 'PEN', 0.923],
    ['1.234.567', 'COP', 1234567], ['12.', 'PEN', 12],
  ] as const)('%s en %s', (text, weak, rate) => expect(parseRate(text, weak)).toBe(rate))

  test.each(['', '0', '0,00', 'hola', '-3', '.', '9999999999'])('«%s» no sirve', (text) => expect(parseRate(text, 'PEN')).toBeNull())
})

describe('convertir', () => {
  const to = (from: 'ARS' | 'PEN', code: 'ARS' | 'PEN', price: number, rate: number) => convertPrice(price, rate, exchangeFor(from, code), code)

  test('de pesos a soles queda con centavos', () => {
    expect(to('ARS', 'PEN', 600000, 400)).toBe(1500)
    expect(to('ARS', 'PEN', 100000, 412.5)).toBe(242.42)
  })
  test('de soles a pesos queda sin centavos', () => expect(to('PEN', 'ARS', 25.5, 412.5)).toBe(10519))
  test('la mitad justa redondea para arriba, como en la base', () => expect(to('PEN', 'ARS', 1.5, 1)).toBe(2))
  test('nunca queda en cero', () => {
    expect(to('ARS', 'PEN', 1, 400)).toBe(0.01)
    expect(to('PEN', 'ARS', 0.01, 1)).toBe(1)
  })
})
