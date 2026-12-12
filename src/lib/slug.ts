// Primer tramo de las rutas propias de la app. La base también las rechaza (events_slug_reserved).
const RESERVED = ['auth', 'nuevo']

/** "Gómez Núñez" → "gomez-nunez" */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 60)
    .replace(/^-+|-+$/g, '')
}

export const isReservedSlug = (slug: string) => RESERVED.includes(slug)

export const eventPath = (event: { slug: string; family_slug: string }) => `/${event.slug}/${event.family_slug}`

export const inviteLink = (origin: string, event: { slug: string; family_slug: string }, code: string) =>
  `${origin}${eventPath(event)}?clave=${encodeURIComponent(code)}`
