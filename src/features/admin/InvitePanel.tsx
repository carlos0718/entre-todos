import { MessageCircle } from 'lucide-react'
import { unwrap, useAction, useInviteCode } from '@/features/events/api'
import { useEvent } from '@/features/events/EventLayout'
import { inviteLink } from '@/lib/slug'
import { backend } from '@/lib/backend'
import { ButtonLink } from '@/ui/controls'
import { ConfirmButton, CopyButton } from '@/ui/misc'

export function InvitePanel({ canRotate = false }: { canRotate?: boolean }) {
  const { event, base } = useEvent()
  const code = useInviteCode(event.id)
  const rotate = useAction(event.id, () => unwrap(backend.rpc('rotate_invite', { p_event_id: event.id })), { done: 'Listo, el link anterior ya no sirve' })
  if (!code.data) return null
  const link = inviteLink(window.location.origin, event, code.data)
  const message = `${event.is_surprise ? '¡Shh, es sorpresa! ' : ''}Estamos armando ${event.name} entre todos. Entra aquí para ver qué falta y sumarte con lo que puedas: ${link}`

  return (
    <div className="rounded-lg bg-tint p-4">
      <h2 className="text-xl">Invitar gente</h2>
      <p className="mt-1 mb-3 text-soft">Quien tenga este link puede entrar. Compártelo solo con gente de confianza.</p>
      <p className="mb-4 rounded bg-white p-3 break-all select-all">{link}</p>
      <div className="flex flex-wrap gap-2">
        <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-brand px-5 font-semibold text-white hover:bg-brand-dark"><MessageCircle size={20} aria-hidden="true" />Enviar por WhatsApp</a>
        <CopyButton text={link} label="Copiar link" />
        <ButtonLink to={`${base}/organizar/evento#link`} variant="secondary">Personalizar link</ButtonLink>
        {canRotate && <ConfirmButton busy={rotate.isPending} onConfirm={() => rotate.mutate()} question="El link que ya enviaste, y los links de productos que se compartieron, dejan de servir para gente nueva. Quienes ya entraron siguen adentro.">Renovar link</ConfirmButton>}
      </div>
    </div>
  )
}
