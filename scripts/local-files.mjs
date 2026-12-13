// Solo para desarrollo: corre functions/files dentro de Vite y guarda los archivos en .files.local/ en vez de S3.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { S3Client } from '@aws-sdk/client-s3'
import { createHandler } from '../functions/files/index.mjs'

const BUCKET = 'local'
const TYPES = { jpg: 'image/jpeg', mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm' }
const KEY = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|mp4|mov|webm)$/

export const localS3 = (origin) => new S3Client({
  endpoint: `${origin}/local-s3`, region: 'us-east-2', forcePathStyle: true,
  credentials: { accessKeyId: 'local', secretAccessKey: 'local' },
})

async function bodyOf(request) {
  const chunks = []
  for await (const chunk of request) chunks.push(chunk)
  return Buffer.concat(chunks)
}

/** Lo mínimo de S3 que usa la app: subir con formulario firmado, leer y borrar. */
async function fakeS3(request, response, root) {
  const url = new URL(request.url, 'http://local')
  response.setHeader('access-control-allow-origin', '*')
  const send = (status) => { response.statusCode = status; response.end() }
  if (request.method === 'POST') {
    const form = await new Response(await bodyOf(request), { headers: { 'content-type': request.headers['content-type'] } }).formData()
    const key = String(form.get('key'))
    const file = form.get('file')
    const policy = JSON.parse(Buffer.from(String(form.get('Policy')), 'base64').toString())
    const range = policy.conditions.find((c) => c[0] === 'content-length-range')
    if (!KEY.test(key) || !policy.conditions.some((c) => c.key === key)) return send(403)
    if (new Date(policy.expiration) < new Date()) return send(403)
    if (file.size < range[1] || file.size > range[2]) return send(400)
    await mkdir(path.dirname(path.join(root, key)), { recursive: true })
    await writeFile(path.join(root, key), Buffer.from(await file.arrayBuffer()))
    return send(204)
  }
  const key = url.pathname.replace(/^\/?local-s3/, '').replace(`/${BUCKET}/`, '')
  if (!KEY.test(key)) return send(404)
  if (request.method === 'DELETE') { await rm(path.join(root, key), { force: true }); return send(204) }
  const content = await readFile(path.join(root, key)).catch(() => null)
  if (!content) return send(404)
  response.setHeader('content-type', TYPES[key.split('.').pop()])
  response.setHeader('accept-ranges', 'bytes')
  // Los videos piden partes para poder adelantar
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '')
  if (!range) return response.end(content)
  const from = Number(range[1])
  const to = range[2] ? Math.min(Number(range[2]), content.length - 1) : content.length - 1
  response.statusCode = 206
  response.setHeader('content-range', `bytes ${from}-${to}/${content.length}`)
  response.end(content.subarray(from, to + 1))
}

export function localFiles(env, root = path.resolve('.files.local')) {
  return async (request, response, next) => {
    try {
      if (request.url.startsWith('/local-s3/')) return await fakeS3(request, response, root)
      if (request.url !== '/local-files') return next()
      const handler = createHandler({ ...env, BUCKET }, localS3(`http://${request.headers.host}`))
      const result = await handler({ requestContext: { http: { method: request.method } }, headers: request.headers, body: (await bodyOf(request)).toString() })
      response.writeHead(result.statusCode, result.headers).end(result.body)
    } catch (error) {
      console.error(error)
      response.statusCode = 500
      response.end()
    }
  }
}
