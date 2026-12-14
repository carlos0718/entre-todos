import { Share2 } from 'lucide-react'
import { useState } from 'react'
import { useInviteCode } from '@/features/events/api'
import { useEvent } from '@/features/events/EventLayout'
import type { Item } from '@/lib/backend'
import { productMessage, shareOrCopy } from '@/lib/share'
import { productLink } from '@/lib/slug'
import { useToast } from '@/ui/Toast'
import { Button } from '@/ui/controls'

/** Compartir el link de un producto. Con `join`, es la invitación a un regalo entre varios. */
export function ShareProduct({ item, join, primary = false }: { item: Item; join: boolean; primary?: boolean }) {
  const { event } = useEvent()
  // La clave se pide antes del toque: compartir solo funciona si se abre enseguida
  const code = useInviteCode(event.id)
  const { say } = useToast()
  const [manual, setManual] = useState<string>()
  if (code.error) return null

  async function share() {
    const text = productMessage({ item: item.name, event: event.name, surprise: event.is_surprise, join })
    const url = productLink(window.location.origin, event, item.id, code.data!)
    const result = await shareOrCopy({ title: item.name, text, url })
    if (result === 'copied') say('Copiamos el mensaje con el link. Pégalo en el chat que quieras.')
    setManual(result === 'manual' ? `${text} ${url}` : undefined)
  }

  return (
    <div className="mt-5">
      <Button variant={primary ? 'primary' : 'secondary'} className="w-full" disabled={!code.data} onClick={share}>
        <Share2 size={20} aria-hidden="true" />{join ? 'Invitar a sumarse' : 'Compartir este producto'}
      </Button>
      <p className="mt-2 text-sm text-soft">Quien reciba el link puede entrar al evento. {event.is_surprise ? 'No se lo mandes a la persona a quien quieren sorprender.' : 'Si es una sorpresa, no se lo mandes a quien la va a recibir.'}</p>
      {manual && <p role="alert" className="mt-2 rounded-lg bg-tint p-3 break-all select-all">{manual}</p>}
    </div>
  )
}
