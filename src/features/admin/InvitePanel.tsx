import { MessageCircle } from 'lucide-react'
import { unwrap, useAction, useInviteCode } from '@/features/events/api'
import { useEvent } from '@/features/events/EventLayout'
import { inviteLink } from '@/lib/slug'
import { supabase } from '@/lib/supabase'
import { ConfirmButton, CopyButton } from '@/ui/misc'

export function InvitePanel({ canRotate = false }: { canRotate?: boolean }) {
  const { event } = useEvent()
  const code = useInviteCode(event.id)
  const rotate = useAction(event.id, () => unwrap(supabase.rpc('rotate_invite', { p_event_id: event.id })), { done: 'Listo, el link anterior ya no sirve' })
  if (!code.data) return null
  const link = inviteLink(window.location.origin, event, code.data)
  const message = `${event.is_surprise ? '¡Shh, es sorpresa! ' : ''}Estamos armando ${event.name} entre todos. Entrá acá para ver qué falta y sumarte con lo que puedas: ${link}`

  return (
    <div className="rounded-lg bg-mist p-4">
      <h2 className="text-xl">Invitar gente</h2>
      <p className="mt-1 mb-3 text-soft">Quien tenga este link puede entrar. Compartilo solo con gente de confianza.</p>
      <p className="mb-4 rounded bg-white p-3 break-all select-all">{link}</p>
      <div className="flex flex-wrap gap-2">
        <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-bottle px-5 font-semibold text-white hover:bg-bottle-dark"><MessageCircle size={20} aria-hidden="true" />Mandar por WhatsApp</a>
        <CopyButton text={link} label="Copiar link" />
        {canRotate && <ConfirmButton busy={rotate.isPending} onConfirm={() => rotate.mutate()} question="El link que ya mandaste deja de servir para gente nueva. Quienes ya entraron siguen adentro.">Renovar link</ConfirmButton>}
      </div>
    </div>
  )
}
