import { useState } from 'react'
import { unwrap, useAction } from '@/features/events/api'
import { backend, type Item } from '@/lib/backend'
import { Sheet } from '@/ui/Sheet'
import { Button, TextField } from '@/ui/controls'

/** Con `shared` empieza un regalo entre varios. */
export function GiftSheet({ item, shared = false, onClose }: { item: Item; shared?: boolean; onClose: () => void }) {
  const [note, setNote] = useState('')
  const claim = useAction(item.event_id, () => unwrap(backend.rpc(shared ? 'start_shared_gift' : 'claim_gift', { p_item_id: item.id, p_note: note || undefined })),
    { done: shared ? '¡Listo! Ahora comparte el link para que se sumen.' : '¡Gracias! Quedó reservado a tu nombre.' })
  return (
    <Sheet title={`${shared ? 'Regalar entre varios' : 'Regalar'}: ${item.name}`} onClose={onClose}>
      <p className="mb-5 text-lg">{shared
        ? 'Lo reservamos como regalo entre varios. Después compartes el link y quien quiera toca «Me sumo». La app no mueve plata: cuánto pone cada uno y quién lo compra lo arreglan entre ustedes.'
        : 'Lo reservamos a tu nombre para que nadie más lo compre. Tú te encargas de comprarlo o de traerlo. Si después no puedes, lo liberas desde «Lo mío».'}</p>
      <TextField label="Mensaje para quien organiza" hint="Opcional. Por ejemplo, cuándo lo llevas." maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
      <Button className="mt-6 w-full" busy={claim.isPending} onClick={() => claim.mutate(undefined, { onSettled: onClose })}>{shared ? 'Empezar el regalo' : 'Lo regalo yo'}</Button>
    </Sheet>
  )
}
