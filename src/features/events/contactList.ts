/** A quién contactar: las personas elegidas o, mientras no se elija a nadie, quienes organizan. Así siempre aparece alguien. */
export function contactsOf<T extends { role: string; is_contact: boolean }>(members: T[]): T[] {
  const chosen = members.filter((member) => member.is_contact)
  return chosen.length > 0 ? chosen : members.filter((member) => member.role === 'admin')
}
