import { useCoffeeshopAuth } from '../../../context/CoffeeshopAuthContext.jsx'
import PresensiGuru from './PresensiGuru.jsx'
import PresensiPetugasView from './PresensiSiswa.jsx'
import DaftarPresensi from './DaftarPresensi.jsx'

const PETUGAS_ROLES = ['waiter', 'kitchen', 'barista', 'kasir']

function PresensiPage() {
  const { role } = useCoffeeshopAuth()
  const normalizedRole = String(role || '').trim().toLowerCase()
  const isPetugas = PETUGAS_ROLES.includes(normalizedRole)

  if (isPetugas) {
    return <PresensiPetugasView />
  }

  if (normalizedRole === 'guru_koordinator' || normalizedRole === 'guru_pendamping') {
    return <PresensiGuru />
  }

  return <DaftarPresensi />
}

export default PresensiPage
