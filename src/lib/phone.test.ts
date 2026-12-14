import { expect, test } from 'vitest'
import { formatPhone, parsePhone, whatsappLink } from './phone'

test('completa el código de país según el evento', () => {
  for (const text of ['987654321', '987 654 321', '987-654-321', '+51 987 654 321', '0051 987654321', '51987654321']) expect(parsePhone(text, 'PEN')).toBe('51987654321')
  expect(parsePhone('(11) 98765-4321', 'BRL')).toBe('5511987654321')
  expect(parsePhone('099 123 456', 'UYU')).toBe('59899123456')
})
test('acepta un número de otro país si trae el código', () => {
  expect(parsePhone('+34 612 345 678', 'PEN')).toBe('34612345678')
  expect(parsePhone('+1 (305) 555-0100', 'PEN')).toBe('13055550100')
})
test('en Argentina agrega el 9 que pide WhatsApp, una sola vez', () => {
  expect(parsePhone('11 2345 6789', 'ARS')).toBe('5491123456789')
  expect(parsePhone('+54 11 2345 6789', 'PEN')).toBe('5491123456789')
  expect(parsePhone('+54 9 11 2345 6789', 'PEN')).toBe('5491123456789')
})
test('avisa si falta o sobra un dígito, o si no es un teléfono', () => {
  for (const text of ['', '98765432', '9876543210', '+51 98765432', 'mi número', '987 654 321 casa']) expect(parsePhone(text, 'PEN')).toBeNull()
})
test('con dólares hay que escribir el código de país', () => {
  expect(parsePhone('3055550100', 'USD')).toBeNull()
  expect(parsePhone('+593 99 123 4567', 'USD')).toBe('593991234567')
})
test('lo muestra fácil de leer y vuelve a entenderlo', () => {
  expect(formatPhone('51987654321')).toBe('+51 987 654 321')
  for (const phone of ['51987654321', '5491123456789', '59171234567', '13055550100']) expect(parsePhone(formatPhone(phone), 'PEN')).toBe(phone)
})
test('arma el link del chat', () => expect(whatsappLink('51987654321', 'Hola & chau')).toBe('https://wa.me/51987654321?text=Hola%20%26%20chau'))
