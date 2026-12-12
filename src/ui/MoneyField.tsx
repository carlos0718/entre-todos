import { formatThousands, parseMoney } from '@/lib/format'
import { TextField } from './controls'

/** Campo de pesos: agrega los puntos de miles mientras se escribe. */
export function MoneyField({ value, onChange, ...props }: { label: string; value: string; onChange: (value: string) => void; hint?: string; error?: string; 'data-autofocus'?: boolean; placeholder?: string }) {
  return <TextField inputMode="numeric" autoComplete="off" {...props} value={formatThousands(parseMoney(value))} onChange={(e) => onChange(e.target.value)} />
}
