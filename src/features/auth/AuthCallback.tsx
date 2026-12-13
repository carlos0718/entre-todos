import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ButtonLink } from '@/ui/controls'
import { Loading } from '@/ui/misc'
import { useAuth } from './AuthProvider'
import { clearReturnTo, readReturnTo } from './returnTo'

/** Google vuelve aquí. El cliente de Supabase lee la sesión de la URL; después se sigue a donde iba la persona. */
export function AuthCallback() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [target] = useState(readReturnTo)

  useEffect(() => {
    if (!user) return
    clearReturnTo()
    navigate(target, { replace: true })
  }, [user, target, navigate])

  if (loading || user) return <Loading />
  return (
    <main className="mx-auto max-w-lg px-4 py-16">
      <h1 className="text-3xl">No pudimos completar el ingreso</h1>
      <p className="mt-3 mb-6 text-soft">Puede que hayas cancelado en Google. Si abriste el link desde otra app, prueba abrirlo en Chrome o Safari.</p>
      <ButtonLink to={target}>Volver a intentar</ButtonLink>
    </main>
  )
}
