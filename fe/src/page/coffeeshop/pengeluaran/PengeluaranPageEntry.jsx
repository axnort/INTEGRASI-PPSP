import { useCoffeeshopAuth } from '../../../context/CoffeeshopAuthContext.jsx'
import DaftarPengeluaranPage from './DaftarPengeluaranPage.jsx'
import KelolaPengeluaranPage from './KelolaPengeluaranPage.jsx'

function PengeluaranPageEntry() {
  const { role } = useCoffeeshopAuth()

  if (role === 'guru_pendamping') {
    return <KelolaPengeluaranPage />
  }

  return <DaftarPengeluaranPage />
}

export default PengeluaranPageEntry
