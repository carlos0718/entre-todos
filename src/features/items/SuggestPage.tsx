import { useNavigate } from 'react-router-dom'
import { useEvent } from '@/features/events/EventLayout'
import { ItemForm } from './ItemForm'

export function SuggestPage() {
  const { event, base } = useEvent()
  const navigate = useNavigate()
  return (
    <>
      <h1 className="text-4xl">Sugerir un producto</h1>
      <p className="mt-2 mb-6 text-soft">Quien organiza lo revisa y, si está bien, aparece en la lista para todos.</p>
      <ItemForm eventId={event.id} mode="suggest" onDone={() => navigate(`${base}/lista`)} />
    </>
  )
}
