// Fotos y videos privados en S3. No tiene permisos propios sobre la base: le pregunta a la tabla public.files con la
// sesión de la persona, y solo firma el link si las reglas de la base (migrations/*_files.sql) lo dejan.
import { DeleteObjectCommand, GetObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { createPresignedPost } from '@aws-sdk/s3-presigned-post'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

const MB = 1024 * 1024
const TYPES = {
  jpg: { kind: 'photo', type: 'image/jpeg', max: 5 * MB },
  mp4: { kind: 'video', type: 'video/mp4', max: 50 * MB },
  mov: { kind: 'video', type: 'video/quicktime', max: 50 * MB },
  webm: { kind: 'video', type: 'video/webm', max: 50 * MB },
}
const UUID = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}'
const PATH = new RegExp(`^(${UUID})/${UUID}\\.(jpg|mp4|mov|webm)$`)
// Igual que en src/lib: la app renueva cada link antes de que venza
const VIEW_SECONDS = { photo: 3600, video: 6 * 3600 }

class Refused extends Error {
  constructor(status, code) { super(code); this.status = status }
}

export function createHandler(env, s3 = new S3Client({})) {
  const Bucket = env.BUCKET

  async function files(token, method, query = '', body) {
    const response = await fetch(`${env.AMPLIFY_BACKEND_URL}/rest/files${query}`, {
      method,
      headers: {
        apikey: env.AMPLIFY_BACKEND_PUBLISHABLE_KEY, authorization: `Bearer ${token}`, 'user-agent': 'entre-todos-files',
        'content-type': 'application/json', prefer: 'return=representation',
      },
      body: body && JSON.stringify(body),
    })
    if (response.ok) return response.json()
    if (response.status === 401) throw new Refused(401, 'NOT_AUTHENTICATED')
    if (response.status < 500) throw new Refused(403, 'NOT_ALLOWED')
    throw new Error(`La base respondió ${response.status}`)
  }

  const actions = {
    async upload(token, { path }) {
      const { event, kind, type, max } = parse(path)
      await files(token, 'POST', '', { path, event_id: event, kind })
      return createPresignedPost(s3, {
        Bucket, Key: path, Expires: 900,
        Fields: { 'Content-Type': type, 'Cache-Control': 'private, max-age=31536000' },
        Conditions: [['content-length-range', 1, max]],
      })
    },
    async view(token, { paths }) {
      if (!Array.isArray(paths) || paths.length < 1 || paths.length > 100) throw new Refused(400, 'BAD_REQUEST')
      paths.forEach(parse)
      const rows = await files(token, 'GET', `?select=path,kind&path=in.(${paths.map((p) => encodeURIComponent(p)).join(',')})`)
      const urls = await Promise.all(rows.map(async ({ path, kind }) =>
        [path, await getSignedUrl(s3, new GetObjectCommand({ Bucket, Key: path }), { expiresIn: VIEW_SECONDS[kind] })]))
      return { urls: Object.fromEntries(urls) }
    },
    async delete(token, { path }) {
      parse(path)
      const rows = await files(token, 'DELETE', `?path=eq.${encodeURIComponent(path)}`)
      if (rows.length === 0) throw new Refused(403, 'NOT_ALLOWED')
      await s3.send(new DeleteObjectCommand({ Bucket, Key: path }))
      return {}
    },
  }

  return async (event) => {
    try {
      if (event.requestContext?.http?.method !== 'POST') throw new Refused(405, 'BAD_REQUEST')
      const token = /^Bearer (\S+)$/.exec(event.headers?.authorization ?? '')?.[1]
      if (!token) throw new Refused(401, 'NOT_AUTHENTICATED')
      const body = readBody(event)
      const action = Object.hasOwn(actions, body.action) && actions[body.action]
      if (!action) throw new Refused(400, 'BAD_REQUEST')
      return reply(200, await action(token, body))
    } catch (error) {
      if (error instanceof Refused) return reply(error.status, { error: error.message })
      console.error(error)
      return reply(500, { error: 'FILES_FAILED' })
    }
  }
}

function parse(path) {
  const match = typeof path === 'string' && PATH.exec(path)
  if (!match) throw new Refused(400, 'BAD_REQUEST')
  return { event: match[1], ...TYPES[match[2]] }
}

function readBody(event) {
  try {
    const text = event.isBase64Encoded ? Buffer.from(event.body ?? '', 'base64').toString() : event.body
    const body = JSON.parse(text)
    if (body && typeof body === 'object') return body
  } catch { /* sigue abajo */ }
  throw new Refused(400, 'BAD_REQUEST')
}

const reply = (statusCode, body) => ({ statusCode, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }, body: JSON.stringify(body) })

// En Lambda las variables están al arrancar; en local las pasa scripts/local-files.mjs
export const handler = process.env.AWS_LAMBDA_FUNCTION_NAME ? createHandler(process.env) : undefined
