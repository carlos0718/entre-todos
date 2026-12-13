import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { expect, test, vi } from 'vitest'
import { moneyFor } from '@/lib/currency'
import { MoneyField } from './MoneyField'

const currency = vi.hoisted(() => ({ code: 'PEN' }))
vi.mock('@/features/events/EventLayout', () => ({ useMoney: () => moneyFor(currency.code) }))

function setup(code: string, initial = '') {
  currency.code = code
  function Field() {
    const [value, setValue] = useState(initial)
    return <MoneyField label="Monto" value={value} onChange={setValue} />
  }
  render(<Field />)
  const input = screen.getByLabelText<HTMLInputElement>('Monto')
  input.focus()
  const edit = (text: string, caret = text.length, inputType = 'insertText') => {
    // Como el navegador: primero cambia el texto y el cursor, después avisa
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text)
    input.setSelectionRange(caret, caret)
    fireEvent(input, new InputEvent('input', { bubbles: true, inputType }))
  }
  return { input, edit }
}

test('en soles completa los centavos al salir del campo', () => {
  const { input, edit } = setup('PEN')
  edit('1500')
  expect(input.value).toBe('1,500')
  fireEvent.blur(input)
  expect(input.value).toBe('1,500.00')
})

test('en pesos argentinos no agrega centavos', () => {
  const { input, edit } = setup('ARS')
  edit('1500')
  fireEvent.blur(input)
  expect(input.value).toBe('1.500')
})

test('corregir un dígito del medio no manda el cursor al final', () => {
  const { input, edit } = setup('PEN', '400.00')
  edit('4500.00', 2)
  expect(input.value).toBe('4,500.00')
  expect(input.selectionStart).toBe(3)
})

test('borrar el punto de los centavos no multiplica el monto', () => {
  const { input, edit } = setup('PEN', '400.00')
  edit('40000', 3, 'deleteContentBackward')
  expect(input.value).toBe('400.00')
  expect(input.selectionStart).toBe(3)
})
