import type { User } from '@aws-amplifygen3/backend-client-js'
import { useQueryClient } from '@tanstack/react-query'
import { createContext, useContext, useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react'
import { backend } from '@/lib/backend'

interface AuthValue { user: User | null; loading: boolean; signInWithGoogle: () => Promise<void>; signOut: () => Promise<void> }
const AuthContext = createContext<AuthValue | null>(null)
const store = backend.auth.$store
const subscribe = (listener: () => void) => store.subscribe(listener)

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data, isPending } = useSyncExternalStore(subscribe, () => store.get())
  const queryClient = useQueryClient()

  // Mantiene el mismo objeto si la persona no cambió: al renovar la sesión no hace falta redibujar todo
  const last = useRef<User | null>(null)
  if (last.current?.id !== data?.user.id) last.current = data?.user ?? null
  const user = last.current

  // Al cerrar la sesión, también si fue en otra pestaña, no queda nada guardado para quien entre después
  const previousId = useRef<string | undefined>(undefined)
  useEffect(() => {
    if (previousId.current && previousId.current !== user?.id) queryClient.clear()
    previousId.current = user?.id
  }, [user, queryClient])

  // La foto no viene en la sesión que ve la base: se la pasa la app. Si falla, se ve la inicial del nombre.
  useEffect(() => {
    if (user?.image) void backend.rpc('save_avatar', { p_url: user.image }).then(() => {}, () => {})
  }, [user])

  async function signInWithGoogle() {
    const { data, error } = await backend.auth.signIn.social({ provider: 'google', callbackURL: `${window.location.origin}/auth/callback` })
    if (error || !data?.url) throw error ?? new Error('Google no respondió')
    const url = new URL(data.url)
    // Que Google deje elegir la cuenta, aunque haya una sola abierta
    if (url.hostname === 'accounts.google.com') url.searchParams.set('prompt', 'select_account')
    window.location.assign(url)
  }

  async function signOut() {
    await backend.auth.signOut()
  }

  return <AuthContext value={{ user, loading: isPending, signInWithGoogle, signOut }}>{children}</AuthContext>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth necesita AuthProvider')
  return value
}
