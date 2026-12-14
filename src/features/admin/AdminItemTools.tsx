import { Star } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ContributionCard } from '@/features/contributions/ContributionCard'
import { unwrap, useAction, useAllContributions, useAllocations, useSetImportant } from '@/features/events/api'
import { useEvent, useMoney } from '@/features/events/EventLayout'
import { ItemForm } from '@/features/items/ItemForm'
import { hasPhoto } from '@/lib/photos'
import type { ItemState } from '@/lib/progress'
import { useTheme } from '@/lib/themes'
import { backend, type Item } from '@/lib/backend'
import { MoneyField } from '@/ui/MoneyField'
import { Sheet } from '@/ui/Sheet'
import { Notice } from '@/ui/Tile'
import { Button, Chips } from '@/ui/controls'
import { ConfirmButton, Section } from '@/ui/misc'
import { ItemImageSheet } from './ItemImageSheet'

/** Herramientas que ve solo quien organiza, al pie de cada producto. */
export function AdminItemTools({ item, state, poolBalance }: { item: Item; state: ItemState; poolBalance: number }) {
  const money = useMoney()
  const theme = useTheme()
  const { base } = useEvent()
  const navigate = useNavigate()
  const [open, setOpen] = useState<'edit' | 'image' | 'pool' | null>(null)
  const contributions = useAllContributions(item.event_id)
  const allocations = useAllocations(item.event_id)
  const mine = contributions.data?.filter((c) => c.item_id === item.id) ?? []
  const fromPool = allocations.data?.filter((a) => a.item_id === item.id) ?? []
  const setImportant = useSetImportant(item.event_id)

  const setPurchase = useAction(item.event_id, (purchase: Item['purchase']) => unwrap(backend.from('items').update({ purchase }).eq('id', item.id).select('id').single()), { done: 'Estado actualizado' })
  const remove = useAction(item.event_id, async () => {
    await unwrap(backend.rpc('delete_item', { p_item_id: item.id }))
    navigate(`${base}/lista`, { replace: true })
  }, { done: 'Producto borrado' })
  const release = useAction(item.event_id, () => unwrap(backend.rpc('release_gift', { p_item_id: item.id })), { done: 'Producto liberado' })
  const giveBack = useAction(item.event_id, (id: string) => unwrap(backend.rpc('remove_allocation', { p_id: id })), { done: 'La plata volvió al pozo' })

  return (
    <Section title="Organizar este producto">
      <div className="space-y-5">
        {item.approval === 'published' && <Chips<Item['purchase']> label="Estado de la compra" 
          options={[{ value: 'pending', label: 'Falta comprar' }, { value: 'bought', label: 'Comprado' }, { value: 'delivered', label: theme.delivered }]}
          value={item.purchase} onChange={(value) => { if (value !== item.purchase) setPurchase.mutate(value) }} />}

        {mine.length > 0 && (
          <ul className="divide-y-2 divide-line border-y-2 border-line">
            {mine.map((c) => <ContributionCard key={c.id} contribution={c} itemName={item.name} person={c.person.full_name} admin />)}
          </ul>
        )}
        {mine.filter((c) => c.shared).length > 1 && (
          <ConfirmButton busy={release.isPending} onConfirm={() => release.mutate()} question="Se quita a todas las personas del regalo y el producto vuelve a quedar disponible.">Liberar el producto</ConfirmButton>
        )}
        {fromPool.map((a) => (
          <div key={a.id} className="flex flex-wrap items-center justify-between gap-2">
            <p>{money.format(a.amount)} del pozo común</p>
            <Button variant="quiet" busy={giveBack.isPending} onClick={() => giveBack.mutate(a.id)}>Devolver al pozo</Button>
          </div>
        ))}

        <div className="flex flex-wrap gap-2">
          {item.approval === 'published' && (
            <Button variant="secondary" aria-pressed={item.important} busy={setImportant.isPending} onClick={() => setImportant.mutate(item)}>
              <Star size={20} aria-hidden="true" className={item.important ? 'fill-accent' : ''} />{item.important ? 'Quitar de importantes' : 'Marcar como importante'}
            </Button>
          )}
          <Button variant="secondary" onClick={() => setOpen('edit')}>Editar</Button>
          <Button variant="secondary" onClick={() => setOpen('image')}>{hasPhoto(item) ? 'Cambiar foto' : 'Poner foto'}</Button>
          {state === 'open' && poolBalance > 0 && item.approval === 'published' && (
            <Button variant="secondary" onClick={() => setOpen('pool')}>Comprar con el pozo</Button>
          )}
          <ConfirmButton busy={remove.isPending} onConfirm={() => remove.mutate()} question="Se borra de la lista y no se puede deshacer. Si se compraba con el pozo, esa plata vuelve al pozo.">Borrar</ConfirmButton>
        </div>
      </div>
      {open === 'edit' && <Sheet title="Editar producto" onClose={() => setOpen(null)}><ItemForm eventId={item.event_id} item={item} mode="publish" onDone={() => setOpen(null)} /></Sheet>}
      {open === 'image' && <ItemImageSheet item={item} onClose={() => setOpen(null)} />}
      {open === 'pool' && <PoolSheet item={item} balance={poolBalance} onClose={() => setOpen(null)} />}
    </Section>
  )
}

function PoolSheet({ item, balance, onClose }: { item: Item; balance: number; onClose: () => void }) {
  const money = useMoney()
  const price = item.price_estimate
  const [text, setText] = useState(price === null ? '' : money.toText(Math.min(price, balance)))
  const amount = money.parse(text)
  const error = amount && amount > balance ? `En el pozo hay ${money.format(balance)}.` : undefined
  const use = useAction(item.event_id, async () => {
    await unwrap(backend.rpc('allocate_pool', { p_item_id: item.id, p_amount: amount! }))
    onClose()
  }, { done: 'Listo, se compra con el pozo' })
  return (
    <Sheet title={`Comprar con el pozo: ${item.name}`} onClose={onClose}>
      <form noValidate className="space-y-5" onSubmit={(e) => { e.preventDefault(); if (amount && !error) use.mutate() }}>
        <p>En el pozo hay {money.format(balance)}{price !== null && ` y el precio estimado es ${money.format(price)}`}. El producto queda como conseguido y nadie más lo puede regalar.</p>
        {price !== null && price > balance && <Notice tone="warm">El pozo no alcanza para todo. Si sigues, los {money.format(price - balance)} que faltan los pones por tu cuenta.</Notice>}
        <MoneyField label="¿Cuánto sale del pozo?" hint="Pon lo que cuesta de verdad, si ya lo sabes." value={text} onChange={setText} error={error} />
        <Button type="submit" className="w-full" busy={use.isPending} disabled={!amount || !!error}>Usar {amount ? money.format(amount) : 'el pozo'}</Button>
      </form>
    </Sheet>
  )
}
