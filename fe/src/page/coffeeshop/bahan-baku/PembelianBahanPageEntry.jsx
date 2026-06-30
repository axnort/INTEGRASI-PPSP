import { useCoffeeshopAuth } from '../../../context/CoffeeshopAuthContext.jsx'
import DaftarPembelianBahanPage from './DaftarPembelianBahanPage.jsx'
import PembelianBahanPage from './PembelianBahan.jsx'

function PembelianBahanPageEntry() {
  const { role } = useCoffeeshopAuth()

  if (role === 'guru_pendamping') {
    return <PembelianBahanPage />
  }

  return <DaftarPembelianBahanPage />
}

export default PembelianBahanPageEntry
