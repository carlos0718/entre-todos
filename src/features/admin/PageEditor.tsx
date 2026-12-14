import { ArrowDown, ArrowUp, Check, Eye } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { unwrap, useAction, useGallery } from '@/features/events/api'
import { useEvent } from '@/features/events/EventLayout'
import { LOOP_SECONDS } from '@/features/events/PersonMedia'
import { moveSection, sectionName, SECTIONS, visibleSections, type SectionId } from '@/features/events/sections'
import { ThemePicker } from '@/features/events/ThemePicker'
import { removeFiles, uploadMedia, type MediaChoice } from '@/lib/media'
import { backend, type EventMedia, type EventRow } from '@/lib/backend'
import { useTheme } from '@/lib/themes'
import { MediaPicker } from '@/ui/MediaPicker'
import { MediaPlayer, MediaPoster } from '@/ui/MediaView'
import { Sheet } from '@/ui/Sheet'
import { Notice } from '@/ui/Tile'
import { useToast } from '@/ui/Toast'
import { Button, Checkbox, TextArea, TextField } from '@/ui/controls'
import { ConfirmButton, LoadError, Loading, Section } from '@/ui/misc'

type PageColumns = Partial<Pick<EventRow, 'theme' | 'sections' | 'story_title' | 'description' | 'cover_id' | 'show_cover' | 'show_decor'>>

function usePageUpdate(done?: string) {
  const { event } = useEvent()
  return useAction(event.id, (values: PageColumns) => unwrap(backend.from('events').update(values).eq('id', event.id).select('id').single()), { done })
}

export function PageEditor() {
  const { event, showAsGuest } = useEvent()
  const theme = useTheme()
  const save = usePageUpdate()
  const setTheme = usePageUpdate('Plantilla cambiada')
  return (
    <>
      <Button variant="accent" className="w-full" onClick={showAsGuest}><Eye size={20} aria-hidden="true" />Ver como invitado</Button>
      <CoverEditor />
      <Section title="Plantilla">
        <p className="mb-4 text-soft">Cambia los colores, la letra, el dibujo y las palabras de todo el evento. Tus productos y aportes quedan igual.</p>
        <ThemePicker value={theme.id} disabled={setTheme.isPending} onChange={(id) => setTheme.mutate({ theme: id })} />
        <div className="mt-4"><Checkbox label="Mostrar los adornos" hint="La guirnalda de arriba, los dibujos de los bordes y la lluvia al abrir el inicio." checked={event.show_decor} disabled={save.isPending} onChange={(e) => save.mutate({ show_decor: e.target.checked })} /></div>
      </Section>
      <Gallery />
      <StoryForm />
      <SectionsEditor />
    </>
  )
}

/** Sube archivos a la galería. El primero queda de portada si todavía no hay, o siempre con asCover. */
function useUpload(asCover = false) {
  const { event } = useEvent()
  const { say } = useToast()
  const [status, setStatus] = useState<string | null>(null)
  const add = useAction(event.id, async (choices: MediaChoice[]) => {
    let needsCover = asCover || event.cover_id === null
    try {
      for (const [i, choice] of choices.entries()) {
        setStatus(choice.kind === 'video' ? 'Preparando el video…' : choices.length > 1 ? `Subiendo ${i + 1} de ${choices.length}…` : 'Subiendo…')
        const media = await uploadMedia(event.id, choice, (done) => setStatus(done < 1 ? `Preparando el video, ${Math.round(done * 100)}%` : 'Subiendo el video…'))
        const { id } = await unwrap(backend.from('event_media').insert({ event_id: event.id, ...media }).select('id').single())
        if (needsCover) await unwrap(backend.from('events').update({ cover_id: id }).eq('id', event.id).select('id').single())
        needsCover = false
      }
      say(asCover ? 'Listo, sale primero en el inicio' : choices.length > 1 ? 'Fotos agregadas' : 'Agregado a la galería')
    } finally {
      setStatus(null)
    }
  })
  return { add, status }
}

const UploadStatus = ({ status, idle }: { status: string | null; idle: string }) => (
  <p role="status" className="mt-3 text-sm text-soft">{status ? <b className="text-ink">{status} No cierres esta pantalla.</b> : idle}</p>
)

const mediaName = (media: EventMedia) => media.caption || (media.video_path || media.youtube_id ? 'video' : 'foto')

/** Las fotos y videos arriba del inicio: prenderlos o apagarlos, y elegir cuál sale primero. */
function CoverEditor() {
  const { event } = useEvent()
  const gallery = useGallery(event.id)
  const { hash } = useLocation()
  const save = usePageUpdate()
  const { add, status } = useUpload(true)
  const busy = save.isPending || add.isPending
  const ready = gallery.data !== undefined
  useEffect(() => { if (hash === '#portada' && ready) document.getElementById('portada')?.scrollIntoView({ block: 'center' }) }, [hash, ready])
  return (
    <div id="portada">
      <Section title="La persona en el inicio">
        <Checkbox label="Mostrar fotos y videos arriba del inicio" hint="Si hay más de uno, se pasan deslizando. Si lo apagas, se ven en «Para quién es»." checked={event.show_cover} disabled={busy} onChange={(e) => save.mutate({ show_cover: e.target.checked })} />
        {event.show_cover && gallery.data && (
          <div className="mt-4">
            {gallery.data.length > 0 && (
              <>
                <p className="mb-2">Toca la que quieres que salga primero, o sube una nueva:</p>
                <ul className="-mx-4 mb-2 flex gap-3 overflow-x-auto px-4 py-1.5 [scrollbar-width:thin]">
                  {gallery.data.map((media) => {
                    const chosen = media.id === event.cover_id
                    return (
                      <li key={media.id} className="shrink-0">
                        <button type="button" aria-pressed={chosen} aria-label={`Poner primero: ${mediaName(media)}`} disabled={busy} onClick={() => { if (!chosen) save.mutate({ cover_id: media.id }) }}
                          className="relative block rounded-xl outline-3 outline-offset-2 outline-transparent aria-pressed:outline-brand focus-visible:outline-accent">
                          <MediaPoster media={media} alt="" className="size-28 rounded-xl" />
                          {chosen && <span aria-hidden="true" className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full bg-brand text-white"><Check size={18} /></span>}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </>
            )}
            <MediaPicker disabled={busy} onPick={(choices) => add.mutate(choices)} />
            <UploadStatus status={status} idle={`Un video de hasta ${LOOP_SECONDS} segundos se mueve solo, sin sonido, y se escucha al tocarlo. Los más largos esperan a que los toquen.`} />
          </div>
        )}
      </Section>
    </div>
  )
}

function Gallery() {
  const { event } = useEvent()
  const gallery = useGallery(event.id)
  const { add, status } = useUpload()
  const [editing, setEditing] = useState<EventMedia | null>(null)

  if (gallery.error) return <LoadError onRetry={() => gallery.refetch()} />
  if (!gallery.data) return <Loading />
  return (
    <Section title="Fotos y videos">
      <p className="mb-4 text-soft">De la persona, la familia o lo que quieras contar. Toca una para escribirle algo o borrarla.</p>
      {gallery.data.length > 0 && (
        <ul className="mb-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {gallery.data.map((media) => (
            <li key={media.id}>
              <button type="button" onClick={() => setEditing(media)} aria-label={`Editar ${mediaName(media)}`} className="relative block w-full">
                <MediaPoster media={media} alt="" className="aspect-square w-full rounded-lg" />
                {event.show_cover && media.id === event.cover_id && <span className="absolute inset-x-1 bottom-1 rounded bg-accent px-1 text-center text-sm font-semibold text-ink">Va primero</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <MediaPicker multiple disabled={add.isPending} onPick={(choices) => add.mutate(choices)} />
      <UploadStatus status={status} idle="Los videos se comprimen en el celular antes de subirse. Hasta unos 5 minutos." />
      {editing && <MediaSheet media={editing} onClose={() => setEditing(null)} />}
    </Section>
  )
}

function MediaSheet({ media, onClose }: { media: EventMedia; onClose: () => void }) {
  const [caption, setCaption] = useState(media.caption ?? '')
  const save = useAction(media.event_id, async () => {
    await unwrap(backend.from('event_media').update({ caption: caption.trim() || null }).eq('id', media.id).select('id').single())
    onClose()
  }, { done: 'Texto guardado' })
  const remove = useAction(media.event_id, async () => {
    await unwrap(backend.from('event_media').delete().eq('id', media.id))
    await removeFiles(media)
    onClose()
  }, { done: 'Borrado de la galería' })
  return (
    <Sheet title={media.video_path || media.youtube_id ? 'Video' : 'Foto'} onClose={onClose}>
      {media.video_path || media.youtube_id ? <MediaPoster media={media} alt="" className="aspect-video w-full rounded-lg" /> : <MediaPlayer media={media} alt={media.caption ?? 'Foto'} className="max-h-72 rounded-lg" />}
      <form className="mt-4" onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
        <TextField label="Texto" hint="Opcional. Se ve debajo." maxLength={120} placeholder="En el patio, con sus plantas" value={caption} onChange={(e) => setCaption(e.target.value)} />
        <Button type="submit" className="mt-3 w-full" busy={save.isPending}>Guardar texto</Button>
      </form>
      <div className="mt-3">
        <ConfirmButton busy={remove.isPending} onConfirm={() => remove.mutate()} question="Se borra para todos y no se puede deshacer.">Borrar</ConfirmButton>
      </div>
    </Sheet>
  )
}

function StoryForm() {
  const { event } = useEvent()
  const [title, setTitle] = useState(event.story_title ?? '')
  const [text, setText] = useState(event.description ?? '')
  const save = usePageUpdate('Mensaje guardado')
  return (
    <Section title="Mensaje">
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save.mutate({ story_title: title.trim() || null, description: text.trim() || null }) }}>
        <TextField label="Título" maxLength={60} placeholder="Para quién es" value={title} onChange={(e) => setTitle(e.target.value)} />
        <TextArea label="Cuenta quién es y por qué lo hacen" rows={5} maxLength={1500} value={text} onChange={(e) => setText(e.target.value)} />
        <Button type="submit" className="w-full" busy={save.isPending}>Guardar mensaje</Button>
      </form>
    </Section>
  )
}

function SectionsEditor() {
  const { event } = useEvent()
  const theme = useTheme()
  const save = usePageUpdate()
  // Sin pozo común su sección no se ofrece, pero si estaba visible se recuerda por si lo vuelven a poner
  const offered = (id: SectionId) => id !== 'pool' || event.has_pool
  const visible = visibleSections(event.sections).filter(offered)
  const rows: SectionId[] = [...visible, ...SECTIONS.filter((id) => offered(id) && !visible.includes(id))]
  const saveSections = (sections: SectionId[]) => save.mutate({ sections: [...sections, ...visibleSections(event.sections).filter((id) => !offered(id))] })
  const arrow = 'grid size-11 place-items-center rounded-lg text-brand hover:bg-tint disabled:opacity-25'
  return (
    <Section title="Qué se ve en el inicio">
      <ul className="divide-y-2 divide-line border-y-2 border-line">
        {rows.map((id) => {
          const position = visible.indexOf(id)
          const name = sectionName(id, theme)
          return (
            <li key={id} className="flex min-h-14 items-center justify-between gap-2">
              <Checkbox label={name} checked={position >= 0} disabled={save.isPending} onChange={(e) => saveSections(e.target.checked ? [...visible, id] : visible.filter((other) => other !== id))} />
              {position >= 0 && (
                <span className="flex">
                  <button type="button" aria-label={`Subir ${name}`} disabled={save.isPending || position === 0} onClick={() => saveSections(moveSection(visible, id, -1))} className={arrow}><ArrowUp size={22} /></button>
                  <button type="button" aria-label={`Bajar ${name}`} disabled={save.isPending || position === visible.length - 1} onClick={() => saveSections(moveSection(visible, id, 1))} className={arrow}><ArrowDown size={22} /></button>
                </span>
              )}
            </li>
          )
        })}
      </ul>
      {!visible.includes('works') && <div className="mt-4"><Notice>«{theme.works}» tampoco aparece en el menú de abajo mientras esté oculta.</Notice></div>}
    </Section>
  )
}
