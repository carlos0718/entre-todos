import { Camera, Link2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { errorMessage } from '@/lib/errors'
import { readImageLink } from '@/lib/imageLink'
import { PHOTO_TYPES, useItemPhoto, type ItemPhoto, type NewPhoto } from '@/lib/photos'
import { Button, TextField } from './controls'

/** undefined = sin cambios, null = quitar la foto. */
export type PhotoChange = NewPhoto | null | undefined

export function PhotoField({ current, value, onChange }: { current?: ItemPhoto; value: PhotoChange; onChange: (value: PhotoChange) => void }) {
  const saved = useItemPhoto(current)
  const [preview, setPreview] = useState<string>()

  useEffect(() => {
    if (!(value instanceof Blob)) return setPreview(value ?? undefined)
    const url = URL.createObjectURL(value)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [value])

  const shown = value === null ? undefined : (preview ?? saved)
  return (
    <div>
      {shown && <img src={shown} alt="Foto elegida" referrerPolicy="no-referrer" className="mb-3 max-h-56 w-full rounded-lg bg-white object-contain" />}
      <div className="flex flex-wrap gap-2">
        <label className="inline-flex min-h-12 items-center gap-2 rounded-lg border-2 border-brand bg-white px-5 font-semibold text-brand focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-accent hover:bg-tint">
          <Camera size={20} aria-hidden="true" />{shown ? 'Cambiar foto' : 'Agregar foto'}
          <input type="file" accept={PHOTO_TYPES} className="sr-only" onChange={(e) => { if (e.target.files?.[0]) onChange(e.target.files[0]); e.target.value = '' }} />
        </label>
        <ImageLink onImage={onChange} />
        {shown && <Button variant="quiet" onClick={() => onChange(null)}><X size={20} />Quitar</Button>}
      </div>
    </div>
  )
}

/** Botón que abre un campo para pegar el link de una imagen. Va dentro de una fila flex-wrap: el campo ocupa el renglón siguiente. */
export function ImageLink({ onImage, disabled = false, className = '' }: { onImage: (photo: NewPhoto) => void; disabled?: boolean; className?: string }) {
  const [text, setText] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState<string>()

  async function use(link: string) {
    setChecking(true)
    setError(undefined)
    try {
      onImage(await readImageLink(link))
      setText(null)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setChecking(false)
    }
  }

  return (
    <>
      <Button variant="secondary" className={className} disabled={disabled || checking} aria-expanded={text !== null} onClick={() => { setText(text === null ? '' : null); setError(undefined) }}><Link2 size={20} aria-hidden="true" />Pegar un link</Button>
      {text !== null && (
        <div className="order-last w-full rounded-lg bg-tint p-4">
          <TextField label="Link de la imagen" inputMode="url" autoComplete="off" autoCapitalize="none" spellCheck={false} autoFocus placeholder="https://" value={text} error={error} readOnly={checking}
            hint="En la tienda, mantén presionada la foto (o clic derecho) y elige «Copiar dirección de la imagen»."
            onChange={(e) => {
              const next = e.target.value
              // Entró mucho texto de una: lo pegaron, no hace falta otro toque
              const pasted = next.length - text.length > 8
              setText(next)
              setError(undefined)
              if (pasted) void use(next)
            }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (!checking) void use(text) } }} />
          <Button className="mt-3" busy={checking} disabled={text.trim() === ''} onClick={() => use(text)}>{checking ? 'Buscando la imagen…' : 'Usar esta imagen'}</Button>
        </div>
      )}
    </>
  )
}
