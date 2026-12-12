import { Camera, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { PHOTO_TYPES, usePhotoUrl } from '@/lib/photos'
import { Button } from './controls'

/** undefined = sin cambios, null = quitar la foto, File = foto nueva. */
export type PhotoChange = File | null | undefined

export function PhotoField({ current = null, value, onChange }: { current?: string | null; value: PhotoChange; onChange: (value: PhotoChange) => void }) {
  const saved = usePhotoUrl(current)
  const [preview, setPreview] = useState<string>()

  useEffect(() => {
    if (!(value instanceof File)) return setPreview(undefined)
    const url = URL.createObjectURL(value)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [value])

  const shown = value === null ? undefined : (preview ?? saved)
  return (
    <div>
      {shown && <img src={shown} alt="Foto elegida" className="mb-3 max-h-56 w-full rounded-lg object-cover" />}
      <div className="flex flex-wrap gap-2">
        <label className="inline-flex min-h-12 items-center gap-2 rounded-lg border-2 border-bottle bg-white px-5 font-semibold text-bottle focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-mustard hover:bg-mist">
          <Camera size={20} aria-hidden="true" />{shown ? 'Cambiar foto' : 'Agregar foto'}
          <input type="file" accept={PHOTO_TYPES} className="sr-only" onChange={(e) => { if (e.target.files?.[0]) onChange(e.target.files[0]); e.target.value = '' }} />
        </label>
        {shown && <Button variant="quiet" onClick={() => onChange(null)}><X size={20} />Quitar</Button>}
      </div>
    </div>
  )
}
