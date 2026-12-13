import type { User } from '@supabase/supabase-js'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sheet } from '@/ui/Sheet'
import { Button, ButtonLink } from '@/ui/controls'
import { Avatar } from '@/ui/misc'
import { useAuth } from './AuthProvider'

const nameOf = (user: User): string => user.user_metadata.full_name || user.email || 'Tu cuenta'

/** Foto de la persona, arriba a la derecha: dice con qué cuenta entró y desde ahí se cierra la sesión. */
export function AccountMenu({ role, adminTo, onShowAsGuest }: { role?: string; adminTo?: string; onShowAsGuest?: () => void }) {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  if (!user) return null
  const name = nameOf(user)
  const close = () => setOpen(false)

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={`Tu cuenta: ${name}`} className="grid size-11 shrink-0 place-items-center rounded-full">
        <Avatar name={name} url={user.user_metadata.avatar_url ?? null} />
      </button>
      {open && (
        <Sheet title="Tu cuenta" onClose={close}>
          <p>Entraste como <b>{name}</b>.</p>
          {user.email && <p className="text-soft break-words">{user.email}</p>}
          {role && <p className="mt-2">{role}</p>}
          <div className="mt-6 flex flex-col gap-2">
            {adminTo && <ButtonLink to={adminTo} onClick={close}>Abrir panel de admin</ButtonLink>}
            {onShowAsGuest && <Button variant="secondary" onClick={() => { close(); onShowAsGuest() }}>Ver como invitado</Button>}
            <ButtonLink to="/" variant="secondary" onClick={close}>Mis eventos</ButtonLink>
            {/* Se vuelve al inicio: si entra otra persona, no cae en un evento al que quizás no pertenece */}
            <Button variant="quiet" onClick={async () => { await signOut(); navigate('/', { replace: true }) }}>Cerrar sesión</Button>
          </div>
        </Sheet>
      )}
    </>
  )
}

/** Para cuando algo no aparece porque se entró con otra cuenta. Deja el link en la dirección para volver a entrar ahí. */
export function WrongAccount() {
  const { user, signOut } = useAuth()
  if (!user) return null
  return (
    <p className="mt-8 border-t-2 border-line pt-4 text-soft">
      Entraste como <b className="text-ink">{nameOf(user)}</b>. Si usas otra cuenta, <button type="button" onClick={signOut} className="min-h-11 font-semibold text-brand underline underline-offset-4">cierra sesión y entra con esa</button>.
    </p>
  )
}
