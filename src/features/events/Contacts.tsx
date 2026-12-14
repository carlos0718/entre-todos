import { MessageCircle } from 'lucide-react'
import { whatsappLink } from '@/lib/phone'
import { ButtonLink } from '@/ui/controls'
import { Avatar, Section } from '@/ui/misc'
import { useMembers } from './api'
import { contactsOf } from './contactList'
import { useEvent } from './EventLayout'

/** Las personas a contactar, con un botón para escribirles si tienen cargado su WhatsApp. Con `about`, el mensaje ya nombra el producto. */
export function Contacts({ about }: { about?: string }) {
  const { event, userId } = useEvent()
  const contacts = contactsOf(useMembers(event.id).data ?? [])
  if (contacts.length === 0) return null
  return (
    <ul className="divide-y-2 divide-line border-y-2 border-line">
      {contacts.map(({ profile, contact_phone: phone }) => {
        const me = profile.id === userId
        return (
          <li key={profile.id} className="flex items-center gap-3 py-3">
            <Avatar name={profile.full_name} url={profile.avatar_url} className="size-12" />
            <span className="min-w-0 flex-1 leading-snug font-semibold wrap-anywhere">{profile.full_name}{me && ' (tú)'}</span>
            {phone && !me && (
              <a href={whatsappLink(phone, `Hola, te escribo por ${event.name}. ${about ? `Tengo una consulta sobre «${about}»: ` : ''}`)} target="_blank" rel="noopener noreferrer" aria-label={`Escribirle a ${profile.full_name} por WhatsApp`}
                className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-lg bg-brand px-4 font-semibold text-white hover:bg-brand-dark"><MessageCircle size={20} aria-hidden="true" />WhatsApp</a>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export function ContactsSection() {
  const { event, base, isAdmin } = useEvent()
  if (!useMembers(event.id).data) return null
  return (
    <Section title="¿A quién contactar?" action={isAdmin && <ButtonLink to={`${base}/organizar/personas#contacto`} variant="quiet" className="-mr-3 shrink-0 px-3">Elegir</ButtonLink>}>
      <Contacts />
    </Section>
  )
}

/** En la página de cada producto: a quién preguntarle por un detalle, como el color o la medida. */
export function ItemContacts({ itemName }: { itemName: string }) {
  const { event } = useEvent()
  if (!useMembers(event.id).data) return null
  return (
    <Section title="¿Dudas sobre este producto?">
      <p className="-mt-1 mb-4 text-soft">Pregunta por el color, la medida u otro detalle antes de elegir.</p>
      <Contacts about={itemName} />
    </Section>
  )
}
