import { Check, Hammer, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { unwrap, useAction, useStages, useWorkUpdates } from '@/features/events/api'
import { targetText } from '@/features/events/EventHome'
import { useEvent } from '@/features/events/EventLayout'
import { formatDate } from '@/lib/format'
import { STAGES } from '@/lib/labels'
import { uploadPhoto, usePhotoUrl } from '@/lib/photos'
import { supabase, type StageStatus, type WorkStage } from '@/lib/supabase'
import { PhotoField, type PhotoChange } from '@/ui/PhotoField'
import { Sheet } from '@/ui/Sheet'
import { Button, ButtonLink, TextArea, TextField } from '@/ui/controls'
import { ConfirmButton, LoadError, Loading, Section } from '@/ui/misc'

export function WorksPage() {
  const { event, base, isAdmin } = useEvent()
  const stages = useStages(event.id)
  const updates = useWorkUpdates(event.id)
  const [open, setOpen] = useState<'update' | 'stage' | null>(null)
  if (stages.error || updates.error) return <LoadError onRetry={() => { stages.refetch(); updates.refetch() }} />
  if (!stages.data || !updates.data) return <Loading />

  return (
    <>
      <h1 className="text-4xl">La obra</h1>
      <p className="mt-2 text-lg">{targetText(event.target_date)}</p>
      {isAdmin && <ButtonLink to={`${base}/organizar/evento`} variant="quiet" className="-ml-3 px-3">Cambiar la fecha</ButtonLink>}

      <Section title="Etapas" action={isAdmin && <Button variant="quiet" className="-mr-3 px-3" onClick={() => setOpen('stage')}><Plus size={20} />Agregar</Button>}>
        {stages.data.length === 0 ? <p className="text-soft">Todavía no hay etapas cargadas.</p> : (
          <ol className="divide-y-2 divide-grout border-y-2 border-grout">{stages.data.map((stage) => <StageRow key={stage.id} stage={stage} editable={isAdmin} />)}</ol>
        )}
      </Section>

      <Section title="Novedades" action={isAdmin && <Button variant="quiet" className="-mr-3 px-3" onClick={() => setOpen('update')}><Plus size={20} />Contar algo</Button>}>
        {updates.data.length === 0 ? <p className="text-soft">Todavía no hay novedades.</p> : (
          <ul className="space-y-7">
            {updates.data.map((u) => <UpdateCard key={u.id} id={u.id} eventId={event.id} body={u.body} photoPath={u.photo_path} caption={`${u.author.full_name}, ${formatDate(u.created_at)}`} editable={isAdmin} />)}
          </ul>
        )}
      </Section>
      {open === 'update' && <UpdateSheet eventId={event.id} onClose={() => setOpen(null)} />}
      {open === 'stage' && <StageSheet eventId={event.id} position={Math.max(0, ...stages.data.map((s) => s.position)) + 1} onClose={() => setOpen(null)} />}
    </>
  )
}

const ICON_STYLE: Record<StageStatus, string> = { done: 'bg-bottle text-white', in_progress: 'bg-mustard text-ink', pending: 'border-2 border-grout bg-white' }

function StageRow({ stage, editable }: { stage: WorkStage; editable: boolean }) {
  const update = useAction(stage.event_id, (status: StageStatus) => unwrap(supabase.from('work_stages').update({ status, updated_at: new Date().toISOString() }).eq('id', stage.id).select('id').single()))
  const remove = useAction(stage.event_id, () => unwrap(supabase.from('work_stages').delete().eq('id', stage.id)))
  return (
    <li className="flex items-center gap-3 py-3">
      <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded ${ICON_STYLE[stage.status]} ${editable ? 'max-sm:hidden' : ''}`}>
        {stage.status === 'done' ? <Check size={20} /> : stage.status === 'in_progress' ? <Hammer size={18} /> : null}
      </span>
      <span className="min-w-0 flex-1 font-semibold">{stage.name}</span>
      {editable ? (
        <>
          <select aria-label={`Estado de ${stage.name}`} value={stage.status} disabled={update.isPending} onChange={(e) => update.mutate(e.target.value as StageStatus)} className="min-h-11 rounded-lg border-2 border-grout bg-white px-2">
            {Object.entries(STAGES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <button type="button" aria-label={`Borrar ${stage.name}`} disabled={remove.isPending} onClick={() => remove.mutate()} className="grid size-11 shrink-0 place-items-center rounded-lg text-soft hover:bg-brick-light hover:text-brick"><Trash2 size={20} /></button>
        </>
      ) : <span className="text-soft">{STAGES[stage.status]}</span>}
    </li>
  )
}

function UpdateCard({ id, eventId, body, photoPath, caption, editable }: { id: string; eventId: string; body: string; photoPath: string | null; caption: string; editable: boolean }) {
  const photo = usePhotoUrl(photoPath)
  const remove = useAction(eventId, () => unwrap(supabase.from('work_updates').delete().eq('id', id)), { done: 'Novedad borrada' })
  return (
    <li>
      {photo && <img src={photo} alt="Foto de la obra" loading="lazy" className="mb-3 max-h-[28rem] w-full rounded-lg object-cover" />}
      <p className="text-lg whitespace-pre-line">{body}</p>
      <p className="text-sm text-soft">{caption}</p>
      {editable && <div className="mt-2"><ConfirmButton busy={remove.isPending} onConfirm={() => remove.mutate()} question="Se borra para todos y no se puede deshacer.">Borrar</ConfirmButton></div>}
    </li>
  )
}

function UpdateSheet({ eventId, onClose }: { eventId: string; onClose: () => void }) {
  const [body, setBody] = useState('')
  const [photo, setPhoto] = useState<PhotoChange>()
  const [error, setError] = useState<string>()
  const save = useAction(eventId, async () => {
    const photo_path = photo ? await uploadPhoto(eventId, photo) : null
    await unwrap(supabase.from('work_updates').insert({ event_id: eventId, body: body.trim(), photo_path }).select('id').single())
    onClose()
  }, { done: 'Novedad publicada' })
  return (
    <Sheet title="Contar una novedad" onClose={onClose}>
      <form noValidate className="space-y-5" onSubmit={(e) => { e.preventDefault(); if (body.trim()) save.mutate(); else setError('Contá qué pasó.') }}>
        <TextArea label="¿Cómo viene la obra?" placeholder="Terminaron los cerámicos del living" maxLength={500} value={body} error={error} onChange={(e) => { setBody(e.target.value); setError(undefined) }} />
        <PhotoField value={photo} onChange={setPhoto} />
        <Button type="submit" className="w-full" busy={save.isPending}>{save.isPending ? 'Publicando…' : 'Publicar'}</Button>
      </form>
    </Sheet>
  )
}

function StageSheet({ eventId, position, onClose }: { eventId: string; position: number; onClose: () => void }) {
  const [name, setName] = useState('')
  const [error, setError] = useState<string>()
  const save = useAction(eventId, async () => {
    await unwrap(supabase.from('work_stages').insert({ event_id: eventId, name: name.trim(), position }).select('id').single())
    onClose()
  })
  return (
    <Sheet title="Agregar una etapa" onClose={onClose}>
      <form noValidate className="space-y-5" onSubmit={(e) => { e.preventDefault(); if (name.trim()) save.mutate(); else setError('Escribí el nombre de la etapa.') }}>
        <TextField label="Nombre" placeholder="Muebles de cocina" maxLength={60} value={name} error={error} onChange={(e) => { setName(e.target.value); setError(undefined) }} />
        <Button type="submit" className="w-full" busy={save.isPending}>Agregar etapa</Button>
      </form>
    </Sheet>
  )
}
