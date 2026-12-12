import type { User } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '@/lib/supabase'

interface AuthValue { user: User | null; loading: boolean; signInWithGoogle: () => Promise<void>; signOut: () => Promise<void> }
const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const queryClient = useQueryClient()

  useEffect(() => {
    supabase.auth.getSession()
      .then(({ data }) => setUser(data.session?.user ?? null))
      .catch(() => {}) // Si falla la lectura se sigue como sin sesión, en vez de dejar la pantalla cargando
      .finally(() => setLoading(false))

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') queryClient.clear()
      // Mantiene el mismo objeto si el usuario no cambió: al renovar la sesión no hace falta redibujar todo
      setUser((current) => (current?.id === session?.user.id ? current : (session?.user ?? null)))
    })
    return () => data.subscription.unsubscribe()
  }, [queryClient])

  async function signInWithGoogle() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback`, queryParams: { prompt: 'select_account' } },
    })
    if (error) throw error
  }

  async function signOut() {
    await supabase.auth.signOut({ scope: 'local' })
  }

  return <AuthContext value={{ user, loading, signInWithGoogle, signOut }}>{children}</AuthContext>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth necesita AuthProvider')
  return value
}
