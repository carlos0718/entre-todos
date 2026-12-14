import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AdminItemsPage } from '@/features/admin/AdminItemsPage'
import { AdminLayout } from '@/features/admin/AdminLayout'
import { EventSettingsPage } from '@/features/admin/EventSettingsPage'
import { PageEditor } from '@/features/admin/PageEditor'
import { PendingPage } from '@/features/admin/PendingPage'
import { PeoplePage } from '@/features/admin/PeoplePage'
import { AuthCallback } from '@/features/auth/AuthCallback'
import { useAuth } from '@/features/auth/AuthProvider'
import { LoginPage } from '@/features/auth/LoginPage'
import { MyContributionsPage } from '@/features/contributions/MyContributionsPage'
import { PoolPage } from '@/features/contributions/PoolPage'
import { AllItemsPage } from '@/features/events/AllItemsPage'
import { EventHome } from '@/features/events/EventHome'
import { EventLayout } from '@/features/events/EventLayout'
import { HomePage } from '@/features/events/HomePage'
import { NewEventPage } from '@/features/events/NewEventPage'
import { ItemPage } from '@/features/items/ItemPage'
import { ItemsPage } from '@/features/items/ItemsPage'
import { SuggestPage } from '@/features/items/SuggestPage'
import { WorksPage } from '@/features/works/WorksPage'
import { Loading } from '@/ui/misc'

/** Sin sesión se muestra el ingreso en la misma dirección, así no se pierde el link de invitación. */
function RequireUser() {
  const { user, loading } = useAuth()
  if (loading) return <Loading />
  return user ? <Outlet /> : <LoginPage />
}

export function App() {
  return (
    <Routes>
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route element={<RequireUser />}>
        <Route path="/" element={<HomePage />} />
        {/* Las rutas propias de un solo tramo están reservadas en src/lib/slug.ts */}
        <Route path="/nuevo" element={<NewEventPage />} />
        <Route path="/:slug/:family" element={<EventLayout />}>
          <Route index element={<EventHome />} />
          <Route path="cuadricula" element={<AllItemsPage />} />
          <Route path="lista" element={<ItemsPage />} />
          <Route path="lista/:itemId" element={<ItemPage />} />
          <Route path="sugerir" element={<SuggestPage />} />
          <Route path="pozo" element={<PoolPage />} />
          <Route path="obra" element={<WorksPage />} />
          <Route path="mis-aportes" element={<MyContributionsPage />} />
          <Route path="organizar" element={<AdminLayout />}>
            <Route index element={<PendingPage />} />
            <Route path="productos" element={<AdminItemsPage />} />
            <Route path="pagina" element={<PageEditor />} />
            <Route path="personas" element={<PeoplePage />} />
            <Route path="evento" element={<EventSettingsPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
