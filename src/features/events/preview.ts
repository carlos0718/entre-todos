import { useState } from 'react'

const key = (eventId: string) => `ver-como-invitado:${eventId}`

/** Un admin puede mirar el evento sin sus herramientas. Se recuerda por pestaña, para que sobreviva a recargar. */
export function usePreview(eventId: string | undefined) {
  const [, redraw] = useState(0)
  const preview = eventId !== undefined && sessionStorage.getItem(key(eventId)) === '1'
  function setPreview(on: boolean) {
    if (!eventId) return
    if (on) sessionStorage.setItem(key(eventId), '1')
    else sessionStorage.removeItem(key(eventId))
    redraw((n) => n + 1)
  }
  return { preview, setPreview }
}
