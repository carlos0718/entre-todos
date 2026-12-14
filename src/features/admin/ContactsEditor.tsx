import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { unwrap, useAction, useMembers } from '@/features/events/api'
import { contactMessage } from '@/features/events/contactList'
import { useEvent } from '@/features/events/EventLayout'
import { backend } from '@/lib/backend'
import { formatPhone, parsePhone, phoneExample } from '@/lib/phone'
import { Button, SelectField, TextArea, TextField } from '@/ui/controls'
import { Avatar, Section } from '@/ui/misc'

type Member = NonNullable<ReturnType<typeof useMembers>['data']>[number]

/** A quién contactar: se elige entre quienes ya entraron con Google, para que salgan con su nombre y su foto. */
export function ContactsEditor({ members }: { members: Member[] }) {
  const { event, userId } = useEvent()
  const { hash } = useLocation()
  const section = useRef<HTMLDivElement>(null)
  // «Elegir», en el inicio, llega directo aquí
  useEffect(() => { if (hash === '#contacto') section.current?.scrollIntoView({ block: 'start' }) }, [hash])
  const chosen = members.filter((member) => member.is_contact)
  const rest = members.filter((member) => !member.is_contact)
  const [picked, setPicked] = useState('')
  const add = useAction(event.id, async (id: string) => {
    await unwrap(backend.rpc('set_contact', { p_event_id: event.id, p_user_id: id }))
    setPicked('')
  }, { done: 'Agregado a los contactos' })
  const label = ({ profile, role }: Member) => `${profile.full_name}${profile.id === userId ? ' (tú)' : role === 'admin' ? ' (organiza)' : ''}`

  return (
    <div ref={section}>
      <Section title="A quién contactar">
        <p className="-mt-1 mb-4 text-soft">Aparecen en el inicio y en cada producto, con su nombre y su foto de Google, para que los invitados sepan a quién preguntarle.{chosen.length === 0 && ' Mientras no elijas a nadie, aparecen quienes organizan.'}</p>
        {chosen.length > 0 && (
          <ul className="mb-5 divide-y-2 divide-line border-y-2 border-line">
            {chosen.map((member) => <ContactRow key={member.profile.id} member={member} name={label(member)} />)}
          </ul>
        )}
        {rest.length > 0 && (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (picked) add.mutate(picked) }}>
            <SelectField label={chosen.length > 0 ? 'Agregar a otra persona' : 'Elige a una persona'} hint="Salen quienes ya entraron al evento. Si falta alguien, envíale el link primero." value={picked} onChange={(e) => setPicked(e.target.value)}>
              <option value="">Elegir…</option>
              {rest.map((member) => <option key={member.profile.id} value={member.profile.id}>{label(member)}</option>)}
            </SelectField>
            <Button type="submit" variant="secondary" busy={add.isPending} disabled={!picked}>Agregar a los contactos</Button>
          </form>
        )}
        <MessageForm />
      </Section>
    </div>
  )
}

/** El saludo con el que los invitados escriben por WhatsApp. Se ve cómo llega antes de guardarlo. */
function MessageForm() {
  const { event } = useEvent()
  const saved = event.contact_message ?? ''
  const [text, setText] = useState(saved)
  const save = useAction(event.id, async (message: string) => {
    await unwrap(backend.from('events').update({ contact_message: message || null }).eq('id', event.id).select('id').single())
    setText(message)
  }, { done: 'Mensaje guardado' })
  const changed = text.trim() !== saved

  return (
    <form className="mt-6 space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate(text.trim()) }}>
      <TextArea label="Mensaje de WhatsApp (opcional)" maxLength={200} placeholder={`Hola, te escribo por ${event.name}.`} value={text} onChange={(e) => setText(e.target.value)}
        hint="Es el saludo que ya sale escrito cuando alguien toca «WhatsApp». Si lo dejas vacío, se usa el de ejemplo." />
      <p className="text-sm text-soft wrap-anywhere">Desde un producto llega así: <span className="text-ink">«{contactMessage({ name: event.name, contact_message: text }, 'Cortinas').trim()}…»</span></p>
      {changed && <Button type="submit" variant="secondary" busy={save.isPending}>Guardar mensaje</Button>}
    </form>
  )
}

function ContactRow({ member: { profile, contact_phone: saved }, name }: { member: Member; name: string }) {
  const { event, userId } = useEvent()
  const [text, setText] = useState(saved ? formatPhone(saved) : '')
  const [error, setError] = useState<string>()
  const save = useAction(event.id, async (phone: string | null) => {
    await unwrap(backend.rpc('set_contact', { p_event_id: event.id, p_user_id: profile.id, p_phone: phone ?? undefined }))
    setText(phone ? formatPhone(phone) : '')
  }, { done: 'Contacto guardado' })
  const remove = useAction(event.id, () => unwrap(backend.rpc('remove_contact', { p_event_id: event.id, p_user_id: profile.id })), { done: 'Ya no aparece como contacto' })
  const changed = text.trim() !== (saved ? formatPhone(saved) : '')

  function submit() {
    const phone = text.trim() ? parsePhone(text, event.currency) : null
    if (text.trim() && !phone) setError('Revisa el número: falta o sobra algo. Si es de otro país, empieza con + y el código.')
    else save.mutate(phone)
  }

  return (
    <li className="py-4">
      <div className="flex items-center gap-3">
        <Avatar name={profile.full_name} url={profile.avatar_url} className="size-12" />
        <p className="min-w-0 flex-1 leading-snug font-semibold wrap-anywhere">{name}</p>
        <Button variant="quiet" className="-mr-3 shrink-0 px-3" aria-label={`Quitar a ${profile.full_name} de los contactos`} busy={remove.isPending} onClick={() => remove.mutate()}>Quitar</Button>
      </div>
      <form noValidate className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); submit() }}>
        <TextField label="WhatsApp (opcional)" type="tel" autoComplete="off" maxLength={30} placeholder={phoneExample(event.currency)} value={text} error={error} onChange={(e) => { setText(e.target.value); setError(undefined) }}
          hint={profile.id === userId ? 'Si lo pones, sale un botón para escribirte. Lo ven todos los invitados.' : 'Si lo pones, sale un botón para escribirle. Lo ven todos los invitados, así que confirma que esté de acuerdo.'} />
        {changed && <Button type="submit" variant="secondary" busy={save.isPending}>Guardar número</Button>}
      </form>
    </li>
  )
}
