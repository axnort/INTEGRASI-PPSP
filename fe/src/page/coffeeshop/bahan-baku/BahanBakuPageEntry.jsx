import { useCoffeeshopAuth } from '../../../context/CoffeeshopAuthContext.jsx'
import DaftarBahanBakuPage from './DaftarBahanBakuPage.jsx'
import KelolaBahanBakuPage from './KelolaBahanBakuPage.jsx'

function BahanBakuPageEntry() {
  const { role } = useCoffeeshopAuth()

  if (role === 'guru_koordinator') {
    return <KelolaBahanBakuPage />
  }

  return <DaftarBahanBakuPage />
}

export default BahanBakuPageEntry
