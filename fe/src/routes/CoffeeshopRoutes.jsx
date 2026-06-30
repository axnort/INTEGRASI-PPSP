import { Navigate } from 'react-router'
import { useCoffeeshopAuth } from '../context/CoffeeshopAuthContext.jsx'
import LoginPageCoffeeshop from '../page/coffeeshop/auth/LoginPageCoffeeshop.jsx'
import CreatePesananKasirPage from '../page/coffeeshop/pesanan/CreatePesananKasirPage.jsx'
import PesananDineInPageKasir from '../page/coffeeshop/pesanan/PesananDineInPageKasir.jsx'
import PesananPOPageKasir from '../page/coffeeshop/pesanan/PesananPOPageKasir.jsx'
import PesananWaiterPage from '../page/coffeeshop/pesanan/PesananPageWaiter.jsx'
import StationOrderBoardPage from '../page/coffeeshop/shared/StationOrderBoardPage.jsx'
import KelolaMenuPage from '../page/coffeeshop/menu/KelolaMenuPage.jsx'
import PenyesuaianBahanBaku from '../page/coffeeshop/bahan-baku/PenyesuaianBahanBaku.jsx'

// Semua helper component di-export agar bisa dipakai di main.jsx (SDM route)
export function PenilaianRouteRedirect() {
  const { role } = useCoffeeshopAuth()

  return (
    <Navigate
      to={role === 'guru_pendamping' ? '/coffeeshop/penilaian/input' : '/coffeeshop/penilaian/daftar'}
      replace
    />
  )
}

export function OperationalOrderRoute() {
  const { role } = useCoffeeshopAuth()

  switch (role) {
    case 'kasir':
    case 'guru_koordinator':
      return <PesananDineInPageKasir />
    case 'kitchen':
      return <StationOrderBoardPage station="kitchen" orderType="dine_in" />
    case 'barista':
      return <StationOrderBoardPage station="barista" orderType="dine_in" />
    case 'waiter':
      return <StationOrderBoardPage station="waiter" orderType="dine_in" />
    default:
      return <Navigate to="/coffeeshop/dashboard" replace />
  }
}

export function PreOrderRoute() {
  const { role } = useCoffeeshopAuth()

  if (role === 'kasir' || role === 'guru_koordinator') {
    return <PesananPOPageKasir />
  }

  if (role === 'kitchen') {
    return <StationOrderBoardPage station="kitchen" orderType="pre_order" />
  }

  if (role === 'barista') {
    return <StationOrderBoardPage station="barista" orderType="pre_order" />
  }

  if (role === 'waiter') {
    return <StationOrderBoardPage station="waiter" orderType="pre_order" />
  }

  return <Navigate to="/coffeeshop/dashboard" replace />
}

export function MenuRoute() {
  const { role } = useCoffeeshopAuth()

  if (role === 'kasir' || role === 'waiter') {
    return <CreatePesananKasirPage />
  }

  return <KelolaMenuPage />
}

export function PenyesuaianBahanBakuRoute() {
  const { role } = useCoffeeshopAuth()

  if (role === 'guru_koordinator' || role === 'guru_pendamping') {
    return <PenyesuaianBahanBaku />
  }

  return <Navigate to="/coffeeshop/dashboard" replace />
}

/**
 * CoffeeshopRoutes — dipakai untuk public pages (login, forgot-password).
 * Setelah login, user diarahkan ke /coffeeshop/dashboard yang sekarang ada di
 * dalam AuthenticatedLayout (SDM sidebar untuk SDM user, atau CoffeeshopAuthenticatedLayout
 * untuk non-SDM user melalui logika di AuthenticatedLayout).
 */
function CoffeeshopRoutes({ routeType }) {
  switch (routeType) {
    case 'login':
      return <LoginPageCoffeeshop />
    default:
      return <Navigate to="/coffeeshop/login" replace />
  }
}

export default CoffeeshopRoutes
