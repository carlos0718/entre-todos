import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Board } from '../../src/lib/progress'

// Las claves del stack local se piden al CLI en el momento: no se guardan en el repo
const env = Object.fromEntries(
  execFileSync('npx', ['supabase', 'status', '-o', 'env'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    .split('\n')
    .map((line) => line.match(/^(\w+)="?(.*?)"?$/))
    .filter((m) => m !== null)
    .map((m) => [m[1], m[2]]),
)
const url = env.API_URL
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url ?? '')) throw new Error('Estas pruebas solo corren contra el Supabase local')

const options = { auth: { persistSession: false, autoRefreshToken: false } }
export const service = createClient(url, env.SERVICE_ROLE_KEY, options)
export const anonymous = () => createClient(url, env.ANON_KEY, options)

export interface TestUser { id: string; name: string; db: SupabaseClient }

export async function newUser(name: string): Promise<TestUser> {
  const email = `${randomUUID()}@example.test`
  const password = randomUUID()
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } })
  if (error) throw error
  const db = anonymous()
  const signIn = await db.auth.signInWithPassword({ email, password })
  if (signIn.error) throw signIn.error
  return { id: data.user.id, name, db }
}

/** Devuelve el resultado o lanza un error con el código de la base. */
export async function ok<T>(query: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<NonNullable<T>> {
  const { data, error } = await query
  if (error) throw new Error(error.message)
  return data as NonNullable<T>
}

/** Devuelve el mensaje de error, o falla si la operación salió bien. */
export async function fails(query: PromiseLike<{ error: { message: string } | null }>): Promise<string> {
  const { error } = await query
  if (!error) throw new Error('Se esperaba un error y la operación salió bien')
  return error.message
}

export async function newEvent(admin: TestUser, overrides: Record<string, unknown> = {}) {
  const slug = `casa-${randomUUID().slice(0, 8)}`
  const id = await ok<string>(
    admin.db.rpc('create_event', { p_name: 'Casa abuela', p_family_name: 'Perez Gil', p_slug: slug, p_family_slug: 'perez-gil', p_payment_alias: 'alias.de.prueba', ...overrides }),
  )
  const secret = await ok<{ invite_code: string }>(admin.db.from('event_secrets').select('invite_code').eq('event_id', id).single())
  return { id, slug, familySlug: 'perez-gil', code: secret.invite_code }
}

export const join = (user: TestUser, event: { slug: string; familySlug: string; code: string }) =>
  user.db.rpc('join_event', { p_slug: event.slug, p_family_slug: event.familySlug, p_code: event.code })

export async function newItem(admin: TestUser, eventId: string, values: Record<string, unknown> = {}) {
  const row = await ok<{ id: string }>(
    admin.db.from('items').insert({ event_id: eventId, name: 'Heladera', price_estimate: 1000, approval: 'published', ...values }).select('id').single(),
  )
  return row.id
}

export const money = (user: TestUser, eventId: string, itemId: string | null, amount: number) =>
  user.db.rpc('declare_money', { p_event_id: eventId, p_item_id: itemId, p_amount: amount })

export const board = (user: TestUser, eventId: string) => ok<Board>(user.db.rpc('get_event_board', { p_event_id: eventId }))
