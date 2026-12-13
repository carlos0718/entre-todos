import { unwrap, useAction } from '@/features/events/api'
import { useEvent } from '@/features/events/EventLayout'
import { starterItems, useTheme } from '@/lib/themes'
import { supabase } from '@/lib/supabase'
import { Button } from '@/ui/controls'

export function StarterButton() {
  const { event } = useEvent()
  const theme = useTheme()
  const starter = useAction(event.id, () => unwrap(supabase.from('items').insert(starterItems(theme).map((item) => ({ ...item, event_id: event.id, approval: 'published' as const }))).select('id')), { done: 'Lista cargada. Ajústala como quieras.' })
  return <Button variant="accent" busy={starter.isPending} onClick={() => starter.mutate()}>Cargar lista inicial</Button>
}
