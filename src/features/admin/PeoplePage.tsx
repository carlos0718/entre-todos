import { unwrap, useAction, useInviteCode, useMembers } from '@/features/events/api'
import { useEvent } from '@/features/events/EventLayout'
import { backend, type Role } from '@/lib/backend'
import { Button } from '@/ui/controls'
import { Avatar, ConfirmButton, LoadError, Loading, Section } from '@/ui/misc'
import { ContactForm } from './ContactForm'
import { InvitePanel } from './InvitePanel'

export function PeoplePage() {
  const { event, userId } = useEvent()
  const members = useMembers(event.id)
  const invite = useInviteCode(event.id)
  const setRole = useAction(event.id, ({ id, role }: { id: string; role: Role }) => unwrap(backend.rpc('set_member_role', { p_event_id: event.id, p_user_id: id, p_role: role })), { done: 'Permisos actualizados' })
  const remove = useAction(event.id, (id: string) => unwrap(backend.rpc('remove_member', { p_event_id: event.id, p_user_id: id })), { done: 'Ya no tiene acceso' })
  if (members.error) return <LoadError onRetry={() => members.refetch()} />
  // Se espera también el link: si apareciera después, empujaría el resto de la página
  if (!members.data || invite.isPending) return <Loading />

  const me = members.data.find((member) => member.profile.id === userId)

  return (
    <>
      <InvitePanel canRotate />
      <ContactForm name={me?.contact_name ?? me?.profile.full_name ?? ''} phone={me?.contact_phone ?? null} />
      <Section title="Quiénes entraron">
        <ul className="divide-y-2 divide-line border-y-2 border-line">
          {members.data.map(({ role, profile }) => (
            <li key={profile.id} className="py-4">
              <div className="flex items-center gap-3">
                <Avatar name={profile.full_name} url={profile.avatar_url} className="size-11" />
                <div><p className="font-semibold">{profile.full_name}{profile.id === userId && ' (tú)'}</p><p className="text-soft">{role === 'admin' ? 'Organiza' : 'Colabora'}</p></div>
              </div>
              {profile.id !== userId && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button variant="secondary" busy={setRole.isPending} onClick={() => setRole.mutate({ id: profile.id, role: role === 'admin' ? 'member' : 'admin' })}>{role === 'admin' ? 'Que ya no organice' : 'Que también organice'}</Button>
                  <ConfirmButton busy={remove.isPending} onConfirm={() => remove.mutate(profile.id)} question={`${profile.full_name} deja de ver el evento y se liberan los regalos que reservó. Si no quieres que vuelva a entrar, renueva también el link.`}>Quitar</ConfirmButton>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Section>
    </>
  )
}
