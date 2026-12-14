// Códigos que devuelven las funciones de la base (migrations/*_functions.sql)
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
  ITEM_HAS_MONEY: 'Este producto ya se compra con el pozo común.',
  GIFT_NOT_SHARED: 'Este regalo ya no está abierto para sumarse.',
  ALREADY_IN_GIFT: 'Ya estás en este regalo.',
  GIFT_NOT_YOURS: 'Ese regalo ya no está a tu nombre.',
  INVALID_AMOUNT: 'Escribe un monto mayor a cero.',
  ALREADY_CONFIRMED: 'Este aporte ya está confirmado. Habla con quien organiza para cambiarlo.',
  ALREADY_CANCELLED: 'Este aporte se canceló.',
  POOL_ALREADY_USED: 'Esta plata del pozo ya se usó. Primero devuelve lo asignado a algún producto.',
  FILES_FAILED: 'No pudimos guardar o abrir el archivo. Inténtalo de nuevo.',
  // Estos no vienen de la base sino de src/lib/imageLink.ts y src/lib/video.ts
  IMAGE_LINK_INVALID: 'Ese link no abre una imagen. Tiene que ser el de la foto, no el de la página del producto. Si no funciona, guarda la foto y súbela.',
  VIDEO_TOO_LONG: 'El video es muy largo: entran hasta unos 5 minutos. Recórtalo, o súbelo a YouTube y pega el link.',
  VIDEO_UNSUPPORTED: 'Este celular no pudo preparar el video. Prueba con uno más corto, o súbelo a YouTube y pega el link.',
  CURRENCY_ALREADY_CHANGED: 'La moneda ya se había cambiado. Revisa cómo quedaron los precios.',
  INVALID_RATE: 'Escribe un tipo de cambio mayor a cero.',
  RATE_TOO_HIGH: 'Con ese tipo de cambio algunos precios quedan demasiado altos. Revísalo.',
  MEMBER_NOT_FOUND: 'Esa persona ya no está en el evento.',
  POOL_CLOSED: 'Este evento ya no recibe aportes de plata. Puedes regalar algo de la lista.',
  POOL_NOT_ENOUGH: 'No hay tanta plata confirmada en el pozo.',
}

export const errorCode = (error: unknown): string =>
  error && typeof error === 'object' && 'message' in error ? String(error.message) : ''

export function errorMessage(error: unknown): string {
  const code = errorCode(error)
  if (MESSAGES[code]) return MESSAGES[code]
  if (/failed to fetch|network|load failed/i.test(code)) return 'No hay conexión. Revisa internet e inténtalo de nuevo.'
  return 'Algo salió mal. Inténtalo de nuevo en un momento.'
}
