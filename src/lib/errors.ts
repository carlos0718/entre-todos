// Códigos que devuelven las funciones de la base (supabase/migrations/*_functions.sql)
const MESSAGES: Record<string, string> = {
  NOT_AUTHENTICATED: 'Tu sesión se cerró. Entra de nuevo con Google.',
  NOT_ALLOWED: 'No tienes permiso para hacer esto.',
  TOO_MANY_EVENTS: 'Llegaste al máximo de 10 eventos.',
  EVENT_LINK_TAKEN: 'Ya existe un evento con ese link. Cambia el nombre o la familia.',
  INVALID_INVITE: 'El link no es válido o se renovó. Pídele el link nuevo a quien organiza.',
  LAST_ADMIN: 'Tiene que quedar al menos una persona organizando.',
  CANNOT_REMOVE_SELF: 'No puedes quitarte del evento.',
  ITEM_NOT_FOUND: 'Ese producto ya no está en la lista.',
  ITEM_ALREADY_SOLVED: 'Ese producto ya está comprado.',
  ITEM_ALREADY_CLAIMED: 'Alguien se adelantó y ya lo regala. ¡Elige otro!',
  ITEM_HAS_MONEY: 'Ya hay plata reunida para este producto. Puedes sumar una parte.',
  ITEM_WITHOUT_PRICE: 'Este producto todavía no tiene precio, así que no se puede poner una parte.',
  INVALID_AMOUNT: 'Escribe un monto mayor a cero.',
  AMOUNT_EXCEEDS_REMAINING: 'Es más de lo que falta para este producto.',
  ALREADY_CONFIRMED: 'Este aporte ya está confirmado. Habla con quien organiza para cambiarlo.',
  ALREADY_CANCELLED: 'Este aporte se canceló.',
  POOL_ALREADY_USED: 'Esta plata del pozo ya se usó. Primero devuelve lo asignado a algún producto.',
  // Estos no vienen de la base sino de src/lib/imageLink.ts y src/lib/video.ts
  IMAGE_LINK_INVALID: 'Ese link no abre una imagen. Tiene que ser el de la foto, no el de la página del producto. Si no funciona, guarda la foto y súbela.',
  VIDEO_TOO_LONG: 'El video es muy largo: entran hasta unos 5 minutos. Recórtalo, o súbelo a YouTube y pega el link.',
  VIDEO_UNSUPPORTED: 'Este celular no pudo preparar el video. Prueba con uno más corto, o súbelo a YouTube y pega el link.',
  CURRENCY_ALREADY_CHANGED: 'La moneda ya se había cambiado. Revisa cómo quedaron los precios.',
  INVALID_RATE: 'Escribe un tipo de cambio mayor a cero.',
  RATE_TOO_HIGH: 'Con ese tipo de cambio algunos precios quedan demasiado altos. Revísalo.',
  POOL_NOT_ENOUGH: 'No hay tanta plata confirmada en el pozo.',
}

export const errorCode = (error: unknown): string =>
  error && typeof error === 'object' && 'message' in error ? String(error.message) : ''

export function errorMessage(error: unknown): string {
  const code = errorCode(error)
  if (MESSAGES[code]) return MESSAGES[code]
  // Al editar el link de un evento se escribe directo en la tabla y el error llega sin código propio
  if (code.includes('events_slug_family_slug_key')) return MESSAGES.EVENT_LINK_TAKEN
  if (/failed to fetch|network|load failed/i.test(code)) return 'No hay conexión. Revisa internet e inténtalo de nuevo.'
  return 'Algo salió mal. Inténtalo de nuevo en un momento.'
}
