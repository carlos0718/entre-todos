import { useState } from 'react'
import { unwrap, useAction } from '@/features/events/api'
import { supabase, type Item } from '@/lib/supabase'
import { Sheet } from '@/ui/Sheet'
import { Button, TextField } from '@/ui/controls'

export function GiftSheet({ item, onClose }: { item: Item; onClose: () => void }) {
  const [note, setNote] = useState('')
  const claim = useAction(item.event_id, () => unwrap(supabase.rpc('claim_gift', { p_item_id: item.id, p_note: note || undefined })), { done: '¡Gracias! Quedó reservado a tu nombre.' })
  return (
    <Sheet title={`Regalar: ${item.name}`} onClose={onClose}>
      <p className="mb-5 text-lg">Lo reservamos a tu nombre para que nadie más lo compre. Tú te encargas de comprarlo o de traerlo. Si después no puedes, lo liberas desde «Lo mío».</p>
      <TextField label="Mensaje para quien organiza" hint="Opcional. Por ejemplo, cuándo lo llevas." maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
      <Button className="mt-6 w-full" busy={claim.isPending} onClick={() => claim.mutate(undefined, { onSettled: onClose })}>Lo regalo yo</Button>
    </Sheet>
  )
}
