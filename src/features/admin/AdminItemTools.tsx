import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ContributionCard } from '@/features/contributions/ContributionCard'
import { unwrap, useAction, useAllContributions, useAllocations } from '@/features/events/api'
import { useEvent } from '@/features/events/EventLayout'
import { ItemForm } from '@/features/items/ItemForm'
import { formatMoney, parseMoney } from '@/lib/format'
import type { ItemProgress } from '@/lib/progress'
import { supabase, type Item } from '@/lib/supabase'
import { MoneyField } from '@/ui/MoneyField'
import { Sheet } from '@/ui/Sheet'
import { Button, Chips } from '@/ui/controls'
import { ConfirmButton, Section } from '@/ui/misc'

const PURCHASE: { value: Item['purchase']; label: string }[] = [
  { value: 'pending', label: 'Falta comprar' }, { value: 'bought', label: 'Comprado' }, { value: 'delivered', label: 'Ya está en la casa' },
]

/** Herramientas que ve solo quien organiza, al pie de cada producto. */
export function AdminItemTools({ item, progress, poolBalance }: { item: Item; progress: ItemProgress; poolBalance: number }) {
  const { base } = useEvent()
  const navigate = useNavigate()
  const [open, setOpen] = useState<'edit' | 'pool' | null>(null)
  const contributions = useAllContributions(item.event_id)
  const allocations = useAllocations(item.event_id)
  const mine = contributions.data?.filter((c) => c.item_id === item.id) ?? []
  const fromPool = allocations.data?.filter((a) => a.item_id === item.id) ?? []

  const setPurchase = useAction(item.event_id, (purchase: Item['purchase']) => unwrap(supabase.from('items').update({ purchase }).eq('id', item.id).select('id').single()), { done: 'Estado actualizado' })
  const remove = useAction(item.event_id, async () => {
    await unwrap(supabase.rpc('delete_item', { p_item_id: item.id }))
    navigate(`${base}/lista`, { replace: true })
  }, { done: 'Producto borrado' })
  const giveBack = useAction(item.event_id, (id: string) => unwrap(supabase.rpc('remove_allocation', { p_id: id })), { done: 'La plata volvió al pozo' })

  return (
    <Section title="Organizar este producto">
      <div className="space-y-5">
        {item.approval === 'published' && <Chips<Item['purchase']> label="Estado de la compra" options={PURCHASE} value={item.purchase} onChange={(value) => { if (value !== item.purchase) setPurchase.mutate(value) }} />}

        {mine.length > 0 && (
          <ul className="divide-y-2 divide-grout border-y-2 border-grout">
            {mine.map((c) => <ContributionCard key={c.id} contribution={c} itemName={item.name} person={c.person.full_name} admin />)}
          </ul>
        )}
        {fromPool.map((a) => (
          <div key={a.id} className="flex flex-wrap items-center justify-between gap-2">
            <p>{formatMoney(a.amount)} del pozo común</p>
            <Button variant="quiet" busy={giveBack.isPending} onClick={() => giveBack.mutate(a.id)}>Devolver al pozo</Button>
          </div>
        ))}

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setOpen('edit')}>Editar</Button>
          {(progress.state === 'open' || progress.state === 'partial') && progress.remaining !== null && poolBalance > 0 && item.approval === 'published' && (
            <Button variant="secondary" onClick={() => setOpen('pool')}>Usar plata del pozo</Button>
          )}
          <ConfirmButton busy={remove.isPending} onConfirm={() => remove.mutate()} question="Se borra de la lista y no se puede deshacer. Si había plata juntada, pasa al pozo común.">Borrar</ConfirmButton>
        </div>
      </div>
      {open === 'edit' && <Sheet title="Editar producto" onClose={() => setOpen(null)}><ItemForm eventId={item.event_id} item={item} mode="publish" onDone={() => setOpen(null)} /></Sheet>}
      {open === 'pool' && <PoolSheet item={item} remaining={progress.remaining!} balance={poolBalance} onClose={() => setOpen(null)} />}
    </Section>
  )
}

function PoolSheet({ item, remaining, balance, onClose }: { item: Item; remaining: number; balance: number; onClose: () => void }) {
  const max = Math.min(remaining, balance)
  const [text, setText] = useState(String(max))
  const amount = parseMoney(text)
  const error = !amount ? 'Escribí un monto.' : amount > max ? `Podés usar hasta ${formatMoney(max)}.` : undefined
  const use = useAction(item.event_id, async () => {
    await unwrap(supabase.rpc('allocate_pool', { p_item_id: item.id, p_amount: amount! }))
    onClose()
  }, { done: 'Listo, sumamos plata del pozo' })
  return (
    <Sheet title="Usar plata del pozo" onClose={onClose}>
      <form noValidate className="space-y-5" onSubmit={(e) => { e.preventDefault(); if (!error) use.mutate() }}>
        <p>En el pozo hay {formatMoney(balance)} y para {item.name} faltan {formatMoney(remaining)}.</p>
        <MoneyField label="¿Cuánto usamos?" value={text} onChange={setText} error={error} />
        <Button type="submit" className="w-full" busy={use.isPending} disabled={!!error}>Usar {amount ? formatMoney(amount) : ''}</Button>
      </form>
    </Sheet>
  )
}
