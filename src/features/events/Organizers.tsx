import { MessageCircle } from 'lucide-react'
import { whatsappLink } from '@/lib/phone'
import { ButtonLink } from '@/ui/controls'
import { Avatar, Section } from '@/ui/misc'
import { useMembers } from './api'
import { useEvent } from './EventLayout'

function useOrganizers() {
  const { event } = useEvent()
  return useMembers(event.id).data?.filter((member) => member.role === 'admin') ?? []
}

/** Quiénes organizan, con un botón para escribirles si cargaron su WhatsApp. */
export function Organizers() {
  const { event, base, userId, isAdmin } = useEvent()
  const organizers = useOrganizers()
  if (organizers.length === 0) return null
  return (
    <ul className="divide-y-2 divide-line border-y-2 border-line">
      {organizers.map(({ profile, contact_name, contact_phone: phone }) => {
        const name = contact_name ?? profile.full_name
        const me = isAdmin && profile.id === userId
        return (
          <li key={profile.id} className="flex items-center gap-3 py-3">
            <Avatar name={name} url={profile.avatar_url} className="size-12" />
            <span className="min-w-0 flex-1 leading-snug font-semibold wrap-anywhere">{name}{me && ' (tú)'}</span>
            {me ? <ButtonLink to={`${base}/organizar/personas#contacto`} variant="quiet" className="-mr-3 shrink-0 px-3">Editar contacto</ButtonLink> : phone && (
              <a href={whatsappLink(phone, `Hola, te escribo por ${event.name}. `)} target="_blank" rel="noopener noreferrer" aria-label={`Escribirle a ${name} por WhatsApp`}
                className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-lg bg-brand px-4 font-semibold text-white hover:bg-brand-dark"><MessageCircle size={20} aria-hidden="true" />WhatsApp</a>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export function OrganizersSection() {
  const organizers = useOrganizers()
  if (organizers.length === 0) return null
  return <Section title={`¿Dudas? Habla con ${organizers.length === 1 ? 'quien organiza' : 'quienes organizan'}`}><Organizers /></Section>
}
