/** `manual`: no se pudo compartir ni copiar, y hay que mostrar el texto para que la persona lo copie. */
export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'manual'

export interface Sharing { title: string; text: string; url: string }

interface Device {
  share?: (data: Sharing) => Promise<void>
  clipboard?: { writeText: (text: string) => Promise<void> }
}

/** Abre el menú de compartir del celular; donde no existe, copia el mensaje con el link. */
export async function shareOrCopy(data: Sharing, device: Device = navigator): Promise<ShareResult> {
  if (device.share) {
    try {
      await device.share(data)
      return 'shared'
    } catch (error) {
      // Cerrar el menú sin elegir no es una falla. Cualquier otra cosa: se intenta copiar.
      if ((error as Error | undefined)?.name === 'AbortError') return 'cancelled'
    }
  }
  try {
    await device.clipboard!.writeText(`${data.text} ${data.url}`)
    return 'copied'
  } catch {
    return 'manual'
  }
}

/** Mensaje que acompaña al link de un producto. Con `join`, invita a sumarse al regalo entre varios. */
export function productMessage({ item, event, surprise, join }: { item: string; event: string; surprise: boolean; join: boolean }): string {
  const message = join
    ? `¿Te sumas? Vamos a regalar «${item}» entre varios para ${event}. Entra y toca «Me sumo»:`
    : `Mira «${item}» en la lista de ${event}:`
  return surprise ? `¡Shh, es sorpresa! ${message}` : message
}
