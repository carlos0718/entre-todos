// El link de invitación se guarda antes de ir a Google, que vuelve siempre a /auth/callback
const KEY = 'entre-todos:volver-a'
const MAX_AGE = 30 * 60 * 1000

export function saveReturnTo(path: string) {
  localStorage.setItem(KEY, JSON.stringify({ path, at: Date.now() }))
}

export const clearReturnTo = () => localStorage.removeItem(KEY)

export function readReturnTo(): string {
  const raw = localStorage.getItem(KEY)
  try {
    const { path, at } = JSON.parse(raw ?? '') as { path: string; at: number }
    // Solo rutas propias: "//otro-sitio.com" también empieza con barra
    const url = new URL(path, window.location.origin)
    const own = path.startsWith('/') && url.origin === window.location.origin && !url.pathname.startsWith('/auth')
    return own && Date.now() - at < MAX_AGE ? url.pathname + url.search : '/'
  } catch {
    return '/'
  }
}
