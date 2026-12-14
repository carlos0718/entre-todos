/** La diapositiva que está a la vista según cuánto se deslizó. */
export const slideAt = (scrolled: number, width: number, count: number) =>
  width > 0 ? Math.min(Math.max(Math.round(scrolled / width), 0), count - 1) : 0

/** La elegida primero y las demás en su orden. */
export const coverFirst = <T extends { id: string }>(items: T[], coverId: string | null): T[] =>
  [...items].sort((a, b) => Number(b.id === coverId) - Number(a.id === coverId))
