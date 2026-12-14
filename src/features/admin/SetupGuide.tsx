import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useEvent, useMoney } from '@/features/events/EventLayout'
import { starterItems, useTheme } from '@/lib/themes'
import { Tile } from '@/ui/Tile'
import { Button, ButtonLink } from '@/ui/controls'
import { InvitePanel } from './InvitePanel'
import { StarterButton } from './StarterButton'
import { useSetup, type Setup, type SetupStep } from './setup'

/** Los pasos para arrancar un evento. Cada loseta se pinta sola cuando el paso está hecho. */
export function SetupGuide({ setup }: { setup: Setup }) {
  const { event, base } = useEvent()
  const money = useMoney()
  const theme = useTheme()
  const [inviteNow, setInviteNow] = useState(false)
  const { done, next, items, unpriced } = setup
  const variant = (step: SetupStep) => (step === next ? 'primary' : 'secondary')

  const steps: { id: SetupStep; title: string; summary: string; action?: ReactNode }[] = [
    {
      id: 'list',
      title: 'Arma la lista',
      summary: done.list ? `${items} ${items === 1 ? 'producto' : 'productos'}` : `Puedes empezar con ${starterItems(theme).length} ${theme.starterSummary}. Después quitas lo que no haga falta.`,
      action: <><StarterButton /><ButtonLink to={`${base}/organizar/productos`} variant="quiet">Cargarla a mano</ButtonLink></>,
    },
    {
      id: 'prices',
      title: 'Pon los precios (opcional)',
      summary: done.prices ? 'Todos tienen precio' : !done.list ? 'Así se sabe cuánto cuesta cada cosa.' : `${unpriced === 1 ? 'Falta 1' : `Faltan ${unpriced}`} de ${items}. Sirven para saber cuánto cuesta cada regalo${event.has_pool ? ' y para qué alcanza el pozo' : ''}.`,
      action: done.list && <ButtonLink to={`${base}/organizar/productos`} variant={variant('prices')}>Poner precios</ButtonLink>,
    },
    {
      id: 'payment',
      title: 'Indica a dónde transferir',
      summary: done.payment ? 'Ya está cargado' : `${money.account}. Sin esto nadie puede aportar plata.`,
      action: <ButtonLink to={`${base}/organizar/evento#transferir`} variant={variant('payment')}>Cargar datos</ButtonLink>,
    },
    {
      id: 'invite',
      title: 'Envía el link',
      summary: done.invite ? 'Ya entró alguien más' : !done.list ? 'Primero arma la lista, así encuentran algo cuando entren.' : 'Cuando entre la primera persona, esta guía desaparece.',
      action: done.list && (next === 'invite' || inviteNow ? <InvitePanel /> : <Button variant="quiet" onClick={() => setInviteNow(true)}>Invitar de todos modos</Button>),
    },
  ]

  return (
    <section aria-labelledby="setup-title">
      <h2 id="setup-title" className="text-2xl">Para empezar</h2>
      <p className="mt-1 text-soft">{setup.doneCount} de {setup.total} pasos listos</p>
      <ol className="mt-4 divide-y-2 divide-line border-y-2 border-line">
        {steps.filter(({ id }) => id in done).map(({ id, title, summary, action }) => (
          <li key={id} aria-current={id === next ? 'step' : undefined} className="py-4">
            <div className="flex gap-3">
              <Tile fill={done[id] ? 1 : 0} className="size-11 shrink-0" />
              <div className="min-w-0">
                <h3 className="text-lg">{title}{done[id] && <span className="sr-only"> (listo)</span>}</h3>
                <p className="text-soft">{summary}</p>
              </div>
            </div>
            {!done[id] && action && <div className="mt-3 flex flex-wrap gap-2">{action}</div>}
          </li>
        ))}
      </ol>
    </section>
  )
}

/** En las otras pestañas de Organizar, para volver a la guía después de cada paso. */
export function SetupReminder() {
  const { event, base } = useEvent()
  const { setup } = useSetup(event)
  if (!setup) return null
  return (
    <Link to={`${base}/organizar`} className="mb-6 flex min-h-12 items-center justify-between gap-3 rounded-lg bg-tint px-4 py-2 hover:bg-line">
      <span>{setup.doneCount} de {setup.total} pasos listos</span>
      <span className="font-semibold text-brand underline underline-offset-4">Volver a la guía</span>
    </Link>
  )
}
