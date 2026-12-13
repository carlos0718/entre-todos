import { backend } from './backend'

const URL = import.meta.env.VITE_FILES_URL || '/local-files'

interface Signed { url: string; fields: Record<string, string> }

/** Llama a functions/files con la sesión de la persona: ahí la base decide si puede ver, subir o borrar. */
async function call<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await backend.auth.token()
  if (error || !data) throw new Error('NOT_AUTHENTICATED')
  const response = await fetch(URL, {
    method: 'POST',
    headers: { authorization: `Bearer ${data.token}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error ?? 'FILES_FAILED')
  return result as T
}

/** Sube directo a S3 con un permiso que vence a los pocos minutos. */
export async function uploadFile(path: string, file: Blob): Promise<void> {
  const { url, fields } = await call<Signed>({ action: 'upload', path })
  const form = new FormData()
  for (const [name, value] of Object.entries(fields)) form.append(name, value)
  form.append('file', file) // S3 ignora lo que venga después del archivo
  const response = await fetch(url, { method: 'POST', body: form })
  if (response.ok) return
  await deleteFile(path).catch(() => {}) // Quedó anotado en la base pero sin archivo
  throw new Error('FILES_FAILED')
}

export const deleteFile = (path: string) => call<object>({ action: 'delete', path })

let waiting: { path: string; resolve: (url: string) => void; reject: (error: unknown) => void }[] = []

/** Link firmado para ver un archivo. Los que se piden juntos (las fotos de una lista) viajan en un solo pedido. */
export function signedUrl(path: string): Promise<string> {
  return new Promise((resolve, reject) => {
    waiting.push({ path, resolve, reject })
    if (waiting.length === 1) setTimeout(flush, 20)
  })
}

async function flush() {
  const batch = waiting
  waiting = []
  for (let i = 0; i < batch.length; i += 100) {
    const part = batch.slice(i, i + 100)
    call<{ urls: Record<string, string> }>({ action: 'view', paths: part.map((p) => p.path) }).then(
      ({ urls }) => part.forEach((p) => (urls[p.path] ? p.resolve(urls[p.path]) : p.reject(new Error('NOT_ALLOWED')))),
      (error) => part.forEach((p) => p.reject(error)),
    )
  }
}
