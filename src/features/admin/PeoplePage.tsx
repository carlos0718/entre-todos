import { unwrap, useAction, useMembers } from '@/features/events/api'
import { useEvent } from '@/features/events/EventLayout'
import { supabase, type Role } from '@/lib/supabase'
import { Button } from '@/ui/controls'
import { Avatar, ConfirmButton, LoadError, Loading } from '@/ui/misc'
import { InvitePanel } from './InvitePanel'

export function PeoplePage() {
  const { event, userId } = useEvent()
  const members = useMembers(event.id)
  const setRole = useAction(event.id, ({ id, role }: { id: string; role: Role }) => unwrap(supabase.rpc('set_member_role', { p_event_id: event.id, p_user_id: id, p_role: role })), { done: 'Permisos actualizados' })
  const remove = useAction(event.id, (id: string) => unwrap(supabase.rpc('remove_member', { p_event_id: event.id, p_user_id: id })), { done: 'Ya no tiene acceso' })
  if (members.error) return <LoadError onRetry={() => members.refetch()} />
  if (!members.data) return <Loading />

  return (
    <>
      <InvitePanel canRotate />
      <ul className="mt-8 divide-y-2 divide-grout border-y-2 border-grout">
        {members.data.map(({ role, profile }) => (
          <li key={profile.id} className="py-4">
            <div className="flex items-center gap-3">
              <Avatar name={profile.full_name} url={profile.avatar_url} className="size-11" />
              <div><p className="font-semibold">{profile.full_name}{profile.id === userId && ' (vos)'}</p><p className="text-soft">{role === 'admin' ? 'Organiza' : 'Colabora'}</p></div>
            </div>
            {profile.id !== userId && (
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="secondary" busy={setRole.isPending} onClick={() => setRole.mutate({ id: profile.id, role: role === 'admin' ? 'member' : 'admin' })}>{role === 'admin' ? 'Que ya no organice' : 'Que también organice'}</Button>
                <ConfirmButton busy={remove.isPending} onConfirm={() => remove.mutate(profile.id)} question={`${profile.full_name} deja de ver el evento y se liberan los regalos que reservó. Si no querés que vuelva a entrar, renová también el link.`}>Sacar</ConfirmButton>
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
