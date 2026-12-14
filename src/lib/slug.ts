// Primer tramo de las rutas propias de la app. La base también las rechaza (events_slug_reserved).
const RESERVED = ['auth', 'nuevo']

/** Texto sin tildes ni mayúsculas y con guiones entre palabras, para comparar: "Sofá cama" → "sofa-cama" */
export const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/** "Gómez Núñez" → "gomez-nunez" */
export const slugify = (text: string) => plain(text).slice(0, 60).replace(/-+$/, '')

export const isReservedSlug = (slug: string) => RESERVED.includes(slug)

export const eventPath = (event: { slug: string; family_slug: string }) => `/${event.slug}/${event.family_slug}`

export const inviteLink = (origin: string, event: { slug: string; family_slug: string }, code: string) =>
  `${origin}${eventPath(event)}?clave=${encodeURIComponent(code)}`

/** Link a un producto. Lleva la clave: quien todavía no entró al evento, entra y llega directo al producto. */
export const productLink = (origin: string, event: { slug: string; family_slug: string }, itemId: string, code: string) =>
  `${origin}${eventPath(event)}/lista/${itemId}?clave=${encodeURIComponent(code)}`
