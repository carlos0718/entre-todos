import { Check, Copy } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useToast } from './Toast'
import { Button } from './controls'

export function Loading() {
  return <p role="status" className="py-16 text-center text-soft">Cargando…</p>
}

export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="py-16 text-center">
      <p className="mb-4">No pudimos cargar esto. Revisa tu conexión.</p>
      <Button variant="secondary" onClick={onRetry}>Volver a intentar</Button>
    </div>
  )
}

export function Avatar({ name, url, className = 'size-9' }: { name: string; url: string | null; className?: string }) {
  const [broken, setBroken] = useState(false)
  // Las fotos de Google rechazan pedidos con referrer
  if (url && !broken) return <img src={url} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} className={`${className} shrink-0 rounded-full bg-line object-cover`} />
  return <span aria-hidden="true" className={`${className} grid shrink-0 place-items-center rounded-full bg-brand font-semibold text-white`}>{name.trim().charAt(0).toUpperCase() || '?'}</span>
}

/** Fotos superpuestas de varias personas. Son un adorno: los nombres tienen que estar escritos al lado. */
export function Faces({ people, max = 3, size = 'size-10', className = '' }: { people: { name: string; avatar: string | null }[]; max?: number; size?: string; className?: string }) {
  if (people.length === 0) return null
  return <span className={`flex shrink-0 -space-x-3 ${className}`}>{people.slice(0, max).map((p, i) => <Avatar key={i} name={p.name} url={p.avatar} className={`${size} border-2 border-white`} />)}</span>
}

export function CopyButton({ text, label = 'Copiar' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  const { say } = useToast()
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      say('No se pudo copiar. Mantén presionado el texto para copiarlo.')
    }
  }
  return <Button variant="accent" onClick={copy}>{copied ? <Check size={20} /> : <Copy size={20} />}{copied ? 'Copiado' : label}</Button>
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-9">
      <div className="mb-3 flex min-h-11 items-center justify-between gap-3"><h2 className="text-xl">{title}</h2>{action}</div>
      {children}
    </section>
  )
}

/** Botón que pide un segundo toque antes de hacer algo difícil de deshacer. */
export function ConfirmButton({ children, question, onConfirm, busy }: { children: ReactNode; question: string; onConfirm: () => void; busy?: boolean }) {
  const [asking, setAsking] = useState(false)
  if (!asking) return <Button variant="danger" onClick={() => setAsking(true)} busy={busy}>{children}</Button>
  return (
    <div role="group" className="w-full rounded-lg bg-alert-light p-4">
      <p className="mb-3">{question}</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="danger" busy={busy} onClick={() => { setAsking(false); onConfirm() }}>Sí, seguir</Button>
        <Button variant="quiet" onClick={() => setAsking(false)}>No, volver</Button>
      </div>
    </div>
  )
}
