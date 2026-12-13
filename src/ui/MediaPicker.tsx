import { Camera, Link2, Video, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { youtubeId, type MediaChoice } from '@/lib/media'
import { PHOTO_TYPES } from '@/lib/photos'
import { Button, TextField } from './controls'

const fileButton = 'inline-flex min-h-12 items-center gap-2 rounded-lg border-2 border-brand bg-white px-4 font-semibold text-brand focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-accent hover:bg-tint has-disabled:opacity-50'

/** Botones para sumar fotos, un video del teléfono o un link de YouTube. */
export function MediaPicker({ onPick, multiple = false, disabled = false }: { onPick: (choices: MediaChoice[]) => void; multiple?: boolean; disabled?: boolean }) {
  const [link, setLink] = useState<string | null>(null)
  const [error, setError] = useState<string>()
  const pick = (kind: 'photo' | 'video') => (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])]
    e.target.value = ''
    if (files.length > 0) onPick(files.map((file) => ({ kind, file })))
  }
  function addLink() {
    const id = youtubeId(link ?? '')
    if (!id) return setError('No parece un link de YouTube. Cópialo con el botón «Compartir» del video.')
    onPick([{ kind: 'youtube', id }])
    setLink(null)
    setError(undefined)
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <label className={fileButton}><Camera size={20} aria-hidden="true" />{multiple ? 'Agregar fotos' : 'Foto'}<input type="file" accept={PHOTO_TYPES} multiple={multiple} disabled={disabled} className="sr-only" onChange={pick('photo')} /></label>
        <label className={fileButton}><Video size={20} aria-hidden="true" />{multiple ? 'Agregar video' : 'Video'}<input type="file" accept="video/*" disabled={disabled} className="sr-only" onChange={pick('video')} /></label>
        <Button variant="secondary" className="px-4" disabled={disabled} aria-expanded={link !== null} onClick={() => setLink(link === null ? '' : null)}><Link2 size={20} aria-hidden="true" />YouTube</Button>
      </div>
      {link !== null && (
        <div className="mt-3 rounded-lg bg-tint p-4">
          <TextField label="Link del video" type="url" inputMode="url" autoFocus placeholder="https://youtu.be/…" value={link} error={error}
            hint="Sirve para videos largos. En YouTube ponlo «No listado», así no aparece en las búsquedas."
            onChange={(e) => { setLink(e.target.value); setError(undefined) }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addLink() } }} />
          <Button className="mt-3" onClick={addLink}>Agregar</Button>
        </div>
      )}
    </div>
  )
}

/** Lo elegido, antes de publicarlo. */
export function MediaChoicePreview({ choice, onClear }: { choice: MediaChoice; onClear: () => void }) {
  const [url, setUrl] = useState<string>()
  const file = choice.kind === 'youtube' ? null : choice.file
  useEffect(() => {
    if (!file) return
    const next = URL.createObjectURL(file)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [file])
  const shape = 'max-h-56 w-full rounded-lg object-cover'
  return (
    <div>
      {choice.kind === 'photo' && url && <img src={url} alt="Foto elegida" className={shape} />}
      {choice.kind === 'video' && url && <video src={url} controls muted playsInline aria-label="Video elegido" className={`${shape} bg-black`} />}
      {choice.kind === 'youtube' && <img src={`https://i.ytimg.com/vi/${choice.id}/hqdefault.jpg`} alt="Video de YouTube elegido" referrerPolicy="no-referrer" className={shape} />}
      <Button variant="quiet" className="mt-1" onClick={onClear}><X size={20} aria-hidden="true" />Quitar</Button>
    </div>
  )
}
