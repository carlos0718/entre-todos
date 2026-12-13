import { useLayoutEffect, useRef, type ChangeEvent } from 'react'
import { useMoney } from '@/features/events/EventLayout'
import { TextField } from './controls'

const digits = (text: string) => text.replace(/\D/g, '')

/** Posición justo después del dígito número `count`. */
function afterDigit(text: string, count: number): number {
  let position = 0
  for (let seen = 0; seen < count && position < text.length; position++) if (/\d/.test(text[position])) seen++
  return position
}

/** Campo de plata en la moneda del evento: acomoda los separadores al escribir y completa los centavos al salir. */
export function MoneyField({ value, onChange, ...props }: { label: string; value: string; onChange: (value: string) => void; hint?: string; error?: string; 'data-autofocus'?: boolean; placeholder?: string }) {
  const money = useMoney()
  const input = useRef<HTMLInputElement>(null)
  const caret = useRef<number | null>(null)

  // Al cambiar los separadores el navegador manda el cursor al final: se lo devuelve a donde estaba
  useLayoutEffect(() => {
    if (caret.current !== null && input.current === document.activeElement) input.current?.setSelectionRange(caret.current, caret.current)
    caret.current = null
  })

  function change(e: ChangeEvent<HTMLInputElement>) {
    const text = e.target.value
    const at = e.target.selectionStart ?? text.length
    const deleting = (e.nativeEvent as InputEvent).inputType?.startsWith('delete') ?? false
    const inside = at < text.length
    // Borrar solo el punto de "400.00" daría 40,000: el separador queda y el cursor lo saltea
    const next = deleting && inside && digits(text) === digits(value) ? value : money.mask(text, deleting)
    if (inside) caret.current = afterDigit(next, digits(text.slice(0, at)).length)
    if (next === value && caret.current !== null) {
      // React no vuelve a dibujar si el valor es el mismo
      e.target.value = value
      e.target.setSelectionRange(caret.current, caret.current)
    }
    onChange(next)
  }

  function complete() {
    const amount = money.parse(value)
    if (amount !== null && money.toText(amount) !== value) onChange(money.toText(amount))
  }

  return <TextField ref={input} inputMode={money.decimal ? 'decimal' : 'numeric'} autoComplete="off" {...props} value={value} onChange={change} onBlur={complete} />
}
