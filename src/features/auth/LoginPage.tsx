import { lazy, Suspense, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { TileBand } from '@/ui/Tile'
import { Button } from '@/ui/controls'
import { useAuth } from './AuthProvider'
import { saveReturnTo } from './returnTo'

// Ingreso de prueba: solo existe en desarrollo, el build de producción no lo incluye
const DevLogin = import.meta.env.DEV ? lazy(() => import('./DevLogin')) : null

const googleIcon = (
  <svg width="22" height="22" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
    <path fill="#4285F4" d="M17.64 9.2045c0-.6381-.0573-1.2518-.1636-1.8409H9v3.4814h4.8436c-.2086 1.125-.8427 2.0782-1.7959 2.7164v2.2581h2.9087c1.7018-1.5668 2.6836-3.874 2.6836-6.615z" />
    <path fill="#34A853" d="M9 18c2.43 0 4.4673-.806 5.9564-2.1805l-2.9087-2.2581c-.8059.54-1.8368.859-3.0477.859-2.344 0-4.3282-1.5831-5.036-3.7104H.9574v2.3318C2.4382 15.9832 5.4818 18 9 18z" />
    <path fill="#FBBC05" d="M3.964 10.71c-.18-.54-.2822-1.1168-.2822-1.71s.1023-1.17.2823-1.71V4.9582H.9573A8.9965 8.9965 0 0 0 0 9c0 1.4523.3477 2.8268.9573 4.0418L3.964 10.71z" />
    <path fill="#EA4335" d="M9 3.5795c1.3214 0 2.5077.4541 3.4405 1.346l2.5813-2.5814C13.4632.8918 11.426 0 9 0 5.4818 0 2.4382 2.0168.9573 4.9582L3.964 7.29C4.6718 5.1627 6.6559 3.5795 9 3.5795z" />
  </svg>
)

export function LoginPage() {
  const { signInWithGoogle } = useAuth()
  const location = useLocation()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const invited = location.search.includes('clave=')

  // Al volver con «Atrás» desde Google el navegador restaura la página con el botón todavía deshabilitado
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => { if (event.persisted) setBusy(false) }
    window.addEventListener('pageshow', onPageShow)
    return () => window.removeEventListener('pageshow', onPageShow)
  }, [])

  async function start() {
    setBusy(true)
    setFailed(false)
    saveReturnTo(location.pathname + location.search)
    try {
      await signInWithGoogle()
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4 py-10">
      <TileBand fills={[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.55, 0, 0, 0]} />
      <h1 className="mt-8 text-4xl">{invited ? 'Te invitaron a colaborar' : 'Entre Todos'}</h1>
      <p className="mt-3 text-lg text-soft">
        {invited
          ? 'Entra para ver qué falta y elegir cómo sumarte: un regalo entero, una parte o un aporte al pozo.'
          : 'Arma una lista de lo que hace falta y repártela entre familia y amigos.'}
      </p>
      <Button variant="secondary" className="mt-8 w-full text-lg" onClick={start} busy={busy}>{googleIcon}Entrar con Google</Button>
      <p className="mt-3 text-sm text-soft">Usamos tu nombre y tu foto para que el resto sepa quién colabora. No vemos tu contraseña ni tus correos.</p>
      {failed && <p role="alert" className="mt-4 font-semibold text-alert">No pudimos abrir Google. Inténtalo de nuevo.</p>}
      {DevLogin && <Suspense><DevLogin /></Suspense>}
    </main>
  )
}
