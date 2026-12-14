import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Board } from '@/lib/progress'
import { backend, type EventRow, type Item } from '@/lib/backend'
import { useToast } from '@/ui/Toast'

/** Devuelve los datos o lanza el error, para que lo maneje TanStack Query. */
export async function unwrap<T>(query: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<NonNullable<T>> {
  const { data, error } = await query
  if (error) throw error
  return data as NonNullable<T>
}

export const useMyEvents = (userId: string) =>
  useQuery({
    queryKey: ['my-events', userId],
    queryFn: async () => {
      const events = await unwrap(backend.from('events').select('*, event_members(role)').eq('event_members.user_id', userId).order('created_at', { ascending: false }))
      return events.map(({ event_members: membership, ...event }) => ({ ...event, isAdmin: membership[0]?.role === 'admin' }))
    },
  })

export interface OpenEvent { event: EventRow; isAdmin: boolean }

/** Abre un evento por su link. Con clave, primero suma a la persona. Devuelve null si no tiene acceso. */
export function useOpenEvent(slug: string, family: string, code: string | null, userId: string) {
  return useQuery({
    queryKey: ['open-event', slug, family, code, userId],
    queryFn: async (): Promise<OpenEvent | null> => {
      if (code) await unwrap(backend.rpc('join_event', { p_slug: slug, p_family_slug: family, p_code: code }))
      const { data, error } = await backend
        .from('events').select('*, event_members(role)').eq('slug', slug).eq('family_slug', family).eq('event_members.user_id', userId).maybeSingle()
      if (error) throw error
      if (!data) return null
      const { event_members: membership, ...event } = data
      return { event, isAdmin: membership[0]?.role === 'admin' }
    },
  })
}

// Todo lo que cuelga de un evento usa la clave ['event', id, …]: después de cada acción se refresca junto
const key = (eventId: string, ...rest: string[]) => ['event', eventId, ...rest]

export const useItems = (eventId: string) =>
  useQuery({ queryKey: key(eventId, 'items'), queryFn: () => unwrap(backend.from('items').select('*').eq('event_id', eventId).order('priority').order('room').order('created_at').order('name')) })

/** Marca o desmarca un producto como importante (solo quien organiza). */
export const useSetImportant = (eventId: string) =>
  useAction(eventId, (item: Item) => unwrap(backend.from('items').update({ important: !item.important }).eq('id', item.id).select('id').single()), { done: 'Cambio guardado' })

export const useBoard = (eventId: string) =>
  useQuery({ queryKey: key(eventId, 'board'), queryFn: async () => (await unwrap(backend.rpc('get_event_board', { p_event_id: eventId }))) as unknown as Board })

export const useStages = (eventId: string) =>
  useQuery({ queryKey: key(eventId, 'stages'), queryFn: () => unwrap(backend.from('work_stages').select('*').eq('event_id', eventId).order('position').order('updated_at')) })

export const useWorkUpdates = (eventId: string) =>
  useQuery({
    queryKey: key(eventId, 'updates'),
    queryFn: () => unwrap(backend.from('work_updates').select('*, author:profiles(full_name)').eq('event_id', eventId).order('created_at', { ascending: false })),
  })

export const useGallery = (eventId: string) =>
  useQuery({ queryKey: key(eventId, 'gallery'), queryFn: () => unwrap(backend.from('event_media').select('*').eq('event_id', eventId).order('created_at')) })

export const useMembers = (eventId: string) =>
  useQuery({
    queryKey: key(eventId, 'members'),
    queryFn: () => unwrap(backend.from('event_members').select('role, joined_at, is_contact, contact_phone, profile:profiles(id, full_name, avatar_url)').eq('event_id', eventId).order('joined_at')),
  })

export const useMyContributions = (eventId: string, userId: string) =>
  useQuery({
    queryKey: key(eventId, 'mine', userId),
    queryFn: () => unwrap(backend.from('contributions').select('*').eq('event_id', eventId).eq('user_id', userId).neq('status', 'cancelled').order('created_at', { ascending: false })),
  })

/** Solo para admins: la base devuelve los aportes de todos únicamente a quien organiza. */
export const useAllContributions = (eventId: string, enabled = true) =>
  useQuery({
    queryKey: key(eventId, 'all-contributions'),
    enabled,
    queryFn: () =>
      unwrap(backend.from('contributions').select('*, person:profiles!contributions_user_id_fkey(full_name, avatar_url)').eq('event_id', eventId).neq('status', 'cancelled').order('created_at', { ascending: false })),
  })

export const useAllocations = (eventId: string) =>
  useQuery({ queryKey: key(eventId, 'allocations'), queryFn: () => unwrap(backend.from('pool_allocations').select('*').eq('event_id', eventId).order('created_at')) })

/** La clave del evento, para armar links. La base se la da solo a sus miembros. */
export const useInviteCode = (eventId: string) =>
  useQuery({ queryKey: key(eventId, 'invite'), queryFn: () => unwrap(backend.rpc('get_invite_code', { p_event_id: eventId })) })

/** Acción sobre un evento: al terminar refresca sus datos (también si falló, porque quizás otro se adelantó). */
export function useAction<Input = void, Output = unknown>(
  eventId: string,
  run: (input: Input) => Promise<Output>,
  options: { done?: string; silent?: boolean } = {},
) {
  const queryClient = useQueryClient()
  const { say, fail } = useToast()
  return useMutation({
    mutationFn: run,
    onSuccess: () => { if (options.done) say(options.done) },
    onError: (error) => { if (!options.silent) fail(error) },
    onSettled: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: key(eventId) }),
      queryClient.invalidateQueries({ queryKey: ['open-event'] }),
      queryClient.invalidateQueries({ queryKey: ['my-events'] }),
    ]),
  })
}
