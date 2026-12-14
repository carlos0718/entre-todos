import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { unwrap, useAction } from '@/features/events/api'
import { useEvent } from '@/features/events/EventLayout'
import { backend } from '@/lib/backend'
import { formatPhone, parsePhone, phoneExample } from '@/lib/phone'
import { Button, TextField } from '@/ui/controls'
import { Section } from '@/ui/misc'

/** Cómo contactar a quien está organizando. El nombre es obligatorio; el WhatsApp, no. Cada uno carga solo el suyo. */
export function ContactForm({ name: savedName, phone: savedPhone }: { name: string; phone: string | null }) {
  const { event } = useEvent()
  const { hash } = useLocation()
  const nameInput = useRef<HTMLInputElement>(null)
  const phoneInput = useRef<HTMLInputElement>(null)
  // «Editar contacto», en el inicio, llega directo a estos campos
  useEffect(() => {
    if (hash !== '#contacto') return
    nameInput.current?.focus()
    nameInput.current?.scrollIntoView({ block: 'center' })
  }, [hash])
  const [name, setName] = useState(savedName)
  const [phone, setPhone] = useState(savedPhone ? formatPhone(savedPhone) : '')
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({})
  const save = useAction(event.id, async (contact: { name: string; phone: string | null }) => {
    await unwrap(backend.rpc('set_contact', { p_event_id: event.id, p_name: contact.name, p_phone: contact.phone ?? undefined }))
    setName(contact.name)
    setPhone(contact.phone ? formatPhone(contact.phone) : '')
  }, { done: 'Contacto guardado' })

  function submit() {
    const contact = { name: name.trim(), phone: phone.trim() ? parsePhone(phone, event.currency) : null }
    const wrong = {
      name: contact.name ? undefined : 'Escribe el nombre de la persona a contactar.',
      phone: phone.trim() && !contact.phone ? 'Revisa el número: falta o sobra algo. Si es de otro país, empieza con + y el código.' : undefined,
    }
    setErrors(wrong)
    if (wrong.name) nameInput.current?.focus()
    else if (wrong.phone) phoneInput.current?.focus()
    else save.mutate(contact)
  }

  return (
    <Section title="Tu contacto">
      <p className="-mt-1 mb-4 text-soft">Aparece en el inicio, para que los invitados sepan a quién preguntarle.</p>
      <form noValidate className="space-y-5" onSubmit={(e) => { e.preventDefault(); submit() }}>
        <TextField ref={nameInput} label="Nombre de la persona a contactar" required autoComplete="name" maxLength={60} value={name} error={errors.name} onChange={(e) => { setName(e.target.value); setErrors({ ...errors, name: undefined }) }}
          hint="Como te conocen los invitados." />
        <TextField ref={phoneInput} label="WhatsApp (opcional)" type="tel" autoComplete="tel" maxLength={30} placeholder={phoneExample(event.currency)} value={phone} error={errors.phone} onChange={(e) => { setPhone(e.target.value); setErrors({ ...errors, phone: undefined }) }}
          hint="Si lo pones, sale un botón para escribirte. Solo lo ven las personas invitadas." />
        <Button type="submit" variant="secondary" busy={save.isPending}>Guardar contacto</Button>
      </form>
    </Section>
  )
}
