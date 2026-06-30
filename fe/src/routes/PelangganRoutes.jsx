import { Navigate, Route, Routes } from 'react-router'
import KeranjangPage from '../page/coffeeshop/pelanggan/KeranjangPage.jsx'
import PembayaranPage from '../page/coffeeshop/pelanggan/PembayaranPage.jsx'
import PesananPage from '../page/coffeeshop/pelanggan/PesananPage.jsx'
import PilihDiskonPage from '../page/coffeeshop/pelanggan/PilihDiskonPage.jsx'
import PilihMenuPage from '../page/coffeeshop/pelanggan/PilihMenuPage.jsx'
import StatusPesananPoPage from '../page/coffeeshop/pelanggan/StatusPesananPoPage.jsx'
import '../page/coffeeshop/pelanggan/pelanggan-responsive.css'

function PelangganRoutes() {
  return (
    <div className="customer-mobile-scope">
      <Routes>
        <Route index element={<Navigate to="scan-qr" replace />} />
        <Route path="scan-qr" element={<PilihMenuPage />} />
        <Route path="scan-qr/:accessCode" element={<PilihMenuPage />} />
        <Route path="keranjang" element={<KeranjangPage />} />
        <Route path="pesanan" element={<PesananPage />} />
        <Route path="pilih-diskon" element={<PilihDiskonPage />} />
        <Route path="pembayaran" element={<PembayaranPage />} />
        <Route path="status-pesanan-po" element={<StatusPesananPoPage />} />
      </Routes>
    </div>
  )
}

export default PelangganRoutes
