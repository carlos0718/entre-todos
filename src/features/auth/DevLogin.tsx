import { supabase } from '@/lib/supabase'
import { Button } from '@/ui/controls'

const local = /^http:\/\/(127\.0\.0\.1|localhost):/.test(import.meta.env.VITE_SUPABASE_URL ?? '')

// Personas ficticias para recorrer la app sin Google. Solo en desarrollo y solo contra el Supabase local.
export default function DevLogin() {
  if (!local) return null
  async function enter(name: string) {
    const credentials = { email: `${name.toLowerCase()}@example.test`, password: 'solo-para-desarrollo-local' }
    const { error } = await supabase.auth.signInWithPassword(credentials)
    if (error) await supabase.auth.signUp({ ...credentials, options: { data: { full_name: name } } })
  }
  return (
    <div className="mt-8 border-t-2 border-dashed border-grout pt-4">
      <p className="mb-2 text-sm text-soft">Desarrollo local: entrar como</p>
      <div className="flex flex-wrap gap-2">
        {['Carlos', 'Ana', 'Beto'].map((name) => <Button key={name} variant="quiet" onClick={() => enter(name)}>{name}</Button>)}
      </div>
    </div>
  )
}
