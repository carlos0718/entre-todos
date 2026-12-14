import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { createClient, type BackendClient } from '@aws-amplifygen3/backend-client-js'
import type { Board } from '../../src/lib/progress'
import { localFiles } from '../../scripts/local-files.mjs'

// La base local se levanta con «npm run dev:all». Su clave pública es siempre esta; no hay ninguna secreta.
const url = execFileSync('aws', ['amplifygen3', 'local', 'status', '--output', 'text', '--query', 'data.endpoint'], { encoding: 'utf8' }).trim()
const key = 'hpk_v1.local'
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) throw new Error('Estas pruebas solo corren contra la base local de Amplify')

export const anonymous = () => createClient(url, key)

export interface TestUser { id: string; name: string; db: BackendClient }

export async function newUser(name: string): Promise<TestUser> {
  const email = `${randomUUID()}@example.test`
  const password = randomUUID()
  const db = anonymous()
  const { data, error } = await db.auth.signUp.email({ email, password, name })
  if (error || !data?.user) throw error ?? new Error('No se pudo crear la persona de prueba')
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

export const money = (user: TestUser, eventId: string, amount: number, wish?: string) =>
  user.db.rpc('declare_money', { p_event_id: eventId, p_amount: amount, p_wish: wish })

/** Un aporte al pozo que quien organiza ya confirmó. */
export async function poolMoney(admin: TestUser, user: TestUser, eventId: string, amount: number) {
  const id = await ok<string>(money(user, eventId, amount))
  await ok(admin.db.rpc('confirm_contribution', { p_id: id }))
  return id
}

export const board = (user: TestUser, eventId: string) => ok<Board>(user.db.rpc('get_event_board', { p_event_id: eventId }))

/** Levanta functions/files con un S3 de mentira, igual que en desarrollo, y devuelve cómo llamarla. */
export async function filesServer(root: string) {
  const handle = localFiles({ AMPLIFY_BACKEND_URL: url, AMPLIFY_BACKEND_PUBLISHABLE_KEY: key }, root)
  const server = createServer((request, response) => void handle(request, response, () => response.writeHead(404).end()))
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  const call = async (user: TestUser | null, body: unknown) => {
    const token = user && (await user.db.auth.token()).data?.token
    const response = await fetch(`${origin}/local-files`, { method: 'POST', headers: token ? { authorization: `Bearer ${token}` } : {}, body: JSON.stringify(body) })
    return { status: response.status, body: await response.json() }
  }
  const upload = async (user: TestUser | null, path: string, bytes: number) => {
    const signed = await call(user, { action: 'upload', path })
    if (signed.status !== 200) return signed.status
    const form = new FormData()
    for (const [name, value] of Object.entries<string>(signed.body.fields)) form.append(name, value)
    form.append('file', new Blob([new Uint8Array(bytes)]))
    return (await fetch(signed.body.url, { method: 'POST', body: form })).status
  }
  return { call, upload, close: () => server.close() }
}
