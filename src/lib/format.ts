// Las fechas sin hora se leen al mediodía para que el huso horario no las corra un día
export const formatDate = (date: string) =>
  new Date(date.length === 10 ? `${date}T12:00:00` : date).toLocaleDateString('es-PE', { day: 'numeric', month: 'long' })

export function daysUntil(date: string, today = new Date()): number {
  const midnight = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((new Date(`${date}T00:00:00`).getTime() - midnight.getTime()) / 86_400_000)
}

export function joinNames(names: string[]): string {
  if (names.length < 2) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`
}
