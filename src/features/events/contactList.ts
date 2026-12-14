/** A quién contactar: las personas elegidas o, mientras no se elija a nadie, quienes organizan. Así siempre aparece alguien. */
export function contactsOf<T extends { role: string; is_contact: boolean }>(members: T[]): T[] {
  const chosen = members.filter((member) => member.is_contact)
  return chosen.length > 0 ? chosen : members.filter((member) => member.role === 'admin')
}

/** Con lo que se abre WhatsApp: el saludo de quien organiza, o el de siempre, y el producto si se pregunta desde uno. */
export function contactMessage(event: { name: string; contact_message: string | null }, about?: string): string {
  const greeting = event.contact_message?.trim() || `Hola, te escribo por ${event.name}.`
  return `${greeting} ${about ? `Tengo una consulta sobre «${about}»: ` : ''}`
}
