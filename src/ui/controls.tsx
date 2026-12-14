import { Search, X } from 'lucide-react'
import { useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { Link, type LinkProps } from 'react-router-dom'

const VARIANTS = {
  primary: 'bg-brand text-white hover:bg-brand-dark',
  secondary: 'bg-white text-brand border-2 border-brand hover:bg-tint',
  accent: 'bg-accent text-ink hover:brightness-95',
  quiet: 'text-brand underline underline-offset-4 hover:bg-tint',
  danger: 'bg-white text-alert border-2 border-alert hover:bg-alert-light',
}
type Variant = keyof typeof VARIANTS

const buttonClass = (variant: Variant, className = '') =>
  `inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-5 py-2.5 font-semibold leading-tight transition-colors disabled:opacity-50 ${VARIANTS[variant]} ${className}`

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: Variant; busy?: boolean }

export function Button({ variant = 'primary', busy = false, className, disabled, type = 'button', ...props }: ButtonProps) {
  return <button type={type} disabled={disabled || busy} aria-busy={busy} className={buttonClass(variant, className)} {...props} />
}

export function ButtonLink({ variant = 'primary', className, ...props }: LinkProps & { variant?: Variant; className?: string }) {
  return <Link className={buttonClass(variant, className)} {...props} />
}

const inputClass =
  'w-full min-h-12 rounded-lg border-2 border-line bg-white px-3.5 py-2.5 text-ink placeholder:text-soft/70 focus:border-brand focus:outline-none aria-invalid:border-alert'

interface FieldProps { label: string; hint?: ReactNode; error?: string }

function Field({ label, hint, error, children }: FieldProps & { children: (ids: { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string }) => ReactNode }) {
  const id = useId()
  const note = error ?? hint
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': note ? `${id}-note` : undefined })}
      {note && <p id={`${id}-note`} role={error ? 'alert' : undefined} className={`mt-1.5 text-sm ${error ? 'font-semibold text-alert' : 'text-soft'}`}>{note}</p>}
    </div>
  )
}

export function TextField({ label, hint, error, ...props }: FieldProps & InputHTMLAttributes<HTMLInputElement> & { ref?: React.Ref<HTMLInputElement> }) {
  return <Field {...{ label, hint, error }}>{(ids) => <input className={inputClass} {...ids} {...props} />}</Field>
}

export function TextArea({ label, hint, error, ...props }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: React.Ref<HTMLTextAreaElement> }) {
  return <Field {...{ label, hint, error }}>{(ids) => <textarea rows={3} className={inputClass} {...ids} {...props} />}</Field>
}

export function SelectField({ label, hint, error, ...props }: FieldProps & SelectHTMLAttributes<HTMLSelectElement> & { ref?: React.Ref<HTMLSelectElement> }) {
  return <Field {...{ label, hint, error }}>{(ids) => <select className={inputClass} {...ids} {...props} />}</Field>
}

export function Checkbox({ label, hint, ...props }: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement> & { ref?: React.Ref<HTMLInputElement> }) {
  return (
    <label className="flex items-start gap-3">
      <input type="checkbox" className="mt-1 size-5 shrink-0 accent-brand" {...props} />
      <span><span className="font-semibold">{label}</span>{hint && <span className="block text-sm text-soft">{hint}</span>}</span>
    </label>
  )
}

/** Buscador que filtra mientras se escribe. «Buscar» en el teclado del celular solo lo esconde, para ver los resultados. */
export function SearchField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div role="search" className="relative">
      <Search size={20} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-soft" />
      <input ref={input} type="search" aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
        enterKeyHint="search" autoComplete="off" className={`${inputClass} px-11 [&::-webkit-search-cancel-button]:hidden`} />
      {value && <button type="button" aria-label="Borrar la búsqueda" onClick={() => { onChange(''); input.current?.focus() }} className="absolute top-0 right-0 grid size-12 place-items-center rounded-lg text-soft hover:text-ink"><X size={20} aria-hidden="true" /></button>}
    </div>
  )
}

/** Opciones excluyentes en una fila que se desliza: filtros de la lista. */
export function Chips<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  return (
    <div role="group" aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none]">
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}
          className="min-h-11 shrink-0 rounded-lg border-2 border-line bg-white px-4 text-soft aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:font-semibold aria-pressed:text-white">
          {option.label}
        </button>
      ))}
    </div>
  )
}
