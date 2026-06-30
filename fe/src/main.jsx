import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './theme.css'
import { BrowserRouter, Route, Routes, Navigate } from "react-router";

// Context & Layout
import { AuthProvider } from "./context/AuthContext.jsx";
import { SiswaAlumniAuthProvider } from "./context/SiswaAlumniAuthContext.jsx";
import { SiswaAuthProvider } from "./context/SiswaAuthContext.jsx";
import { CalonSiswaAuthProvider } from "./context/CalonSiswaAuthContext.jsx";
import { AlertProvider } from "./context/AlertContext.jsx";
import { AccessibilityProvider } from "./context/AccessibilityContext.jsx";
import { CoffeeshopAuthProvider } from "./context/CoffeeshopAuthContext.jsx";

import AuthenticatedLayout from "./layout/AuthenticatedLayout.jsx";
import SiswaAuthenticatedLayout from "./layout/SiswaAuthenticatedLayout.jsx";
import AlumniAuthenticatedLayout from "./layout/AlumniAuthenticatedLayout.jsx";
import CalonSiswaAuthenticatedLayout from "./layout/CalonSiswaAuthenticatedLayout.jsx";

import Authorize from "./helper/Authorize.jsx";

// Guest Pages
import Login from "./page/guest/Login.jsx";
import SiswaAlumniLogin from "./page/guest/SiswaAlumniLogin.jsx";
import SiswaAlumniForgotPassword from "./page/guest/SiswaAlumniForgotPassword.jsx";
import CalonSiswaLogin from "./page/guest/CalonSiswaLogin.jsx";
import CalonSiswaForgotPassword from "./page/guest/CalonSiswaForgotPassword.jsx";
import CalonSiswaRegister from "./page/guest/CalonSiswaRegister.jsx";
import ForgotPassword from "./page/guest/ForgotPassword.jsx";

// Auth Pages
import Dashboard from "./page/auth/Dashboard.jsx";
import PengembanganSDM from "./page/auth/PengembanganSDM.jsx";
import Profile from "./page/auth/Profile.jsx";
import LogPage from "./page/auth/log/LogPage.jsx";
// TODO ketambahan ini
// Perpustakaan Pages
import PerpustakaanRoutes from "./routes/PerpustakaanRoutes.jsx";
import KesiswaanRoutes, { AlumniRoutes, CalonSiswaRoutes, SiswaRoutes } from "./routes/KesiswaanRoutes.jsx";
import KurikulumRoutes from "./routes/KurikulumRoutes.jsx";

// Keuangan Pages
import KeuanganRoutes from './routes/KeuanganRoutes.jsx';

// Sarpras Pages
import SarprasRoutes from './routes/SarprasRoutes.jsx';

// Management Pages
import ManageKaryawan from "./page/auth/ManageKaryawan.jsx";
import CreateKaryawan from "./page/auth/CreateKaryawan.jsx";
import ManageJabatan from "./page/auth/ManageJabatan.jsx";
import ManageUnit from "./page/auth/ManageUnit.jsx";
import ManageSiMenu from "./page/auth/ManageSiMenu.jsx";
import SiListPage from "./page/auth/si/SiListPage.jsx";
import AssignMenu from "./page/auth/AssignMenu.jsx";
import AssignJabatan from "./page/auth/AssignJabatan.jsx";
import ManageDokumenKaryawan from "./page/auth/ManageDokumenKaryawan.jsx";

// Jurnal Pages
import CreateJurnalGuru from './page/auth/jurnal/CreateJurnalGuru.jsx';
import DaftarJurnalGuru from './page/auth/jurnal/DaftarJurnalGuru.jsx';
import JurnalManajemen from './page/auth/jurnal/JurnalManajemen.jsx';
import CreateJurnalManajemen from "./page/auth/CreateJurnalManajemen.jsx";
import DaftarJurnalManajemen from "./page/auth/jurnal/DaftarJurnalManajemen.jsx";
import JurnalWali from "./page/auth/jurnal/JurnalWali.jsx";
import CreateJurnalWaliKelas from "./page/auth/CreateJurnalWaliKelas.jsx";
import CreateJurnalKaryawan from './page/auth/jurnal/CreateJurnalKaryawan.jsx';
import DaftarJurnalKaryawan from './page/auth/jurnal/DaftarJurnalKaryawan.jsx';

// Evaluasi & PKG Pages
import CreateEvaluasiMandiri from "./page/auth/CreateEvaluasiMandiri.jsx";
import EvaluasiMandiri from "./page/auth/evaluasi/EvaluasiMandiri.jsx";
import Pkg from "./page/auth/evaluasi/Pkg.jsx";
import CreatePkg from "./page/auth/CreatePkg.jsx";
import ListMstPkg from "./page/auth/ListMstPkg.jsx";
import ListMstEvaluasiMandiri from "./page/auth/ListMstEvaluasiMandiri.jsx";
import PkgSchedule from "./page/auth/PkgSchedule.jsx";
import ValidatePkg from "./page/auth/ValidatePkg.jsx";
import ValidateQrCode from "./page/auth/ValidateQrCode.jsx";

// Presensi & Izin
import PresensiPage from "./page/auth/PresensiPage.jsx";
import PresensiGuruPage from "./page/auth/PresensiGuruPage.jsx";
import PengajuanIjinGuru from "./page/auth/ijin/PengajuanIjinGuru.jsx";
import PengajuanIjinKaryawan from "./page/auth/ijin/PengajuanIjinKaryawan.jsx";
import ValidasiIjinGuru from "./page/auth/ijin/ValidasiIjinGuru.jsx";
import ValidasiIjinKaryawan from "./page/auth/ijin/ValidasiIjinKaryawan.jsx";

// Bukti Pelatihan
import DaftarPresensiKaryawan from "./page/auth/presensi/DaftarPresensiKaryawan.jsx";
import CreatePresensiKaryawan from "./page/auth/presensi/CreatePresensiKaryawan.jsx";
import DaftarPresensiGuru from "./page/auth/presensi/DaftarPresensiGuru.jsx";
import ManageBuktiPelatihan from "./page/auth/ManageBuktiPelatihan.jsx";
import ListBuktiPelatihan from "./page/auth/ListBuktiPelatihan.jsx";
import ValidateBuktiPelatihan from "./page/auth/ValidateBuktiPelatihan.jsx";

// Daftar Jurnal
import DaftarJurnalWali from './page/auth/jurnal/DaftarJurnalWali.jsx';

// Error Pages
import NotFound from "./page/errors/NotFound.jsx";
import Forbidden from "./page/errors/Forbidden.jsx";
import ServerError from "./page/errors/ServerError.jsx";
import AllLog from './page/auth/log/AllLog.jsx';
import PkgAllSchedule from './page/auth/PkgAllSchedule.jsx';

// Coffeeshop
import CoffeeshopRoutes, {
  PenilaianRouteRedirect,
  OperationalOrderRoute,
  PreOrderRoute,
  MenuRoute,
  PenyesuaianBahanBakuRoute,
} from "./routes/CoffeeshopRoutes.jsx";
import PelangganRoutes from "./routes/PelangganRoutes.jsx";

import DashboardPage from "./page/coffeeshop/dashbaord/DashboardPage.jsx";
import CoffeeshopProfile from "./page/coffeeshop/profile/Profile.jsx";
import PenjadwalanPage from "./page/coffeeshop/penjadwalan/PenjadwalanPage.jsx";
import KelolaRole from "./page/coffeeshop/role/KelolaRole.jsx";
import KelolaBarangPage from "./page/coffeeshop/inventaris/KelolaBarangPage.jsx";
import LogInventarisPage from "./page/coffeeshop/inventaris/LogInventarisPage.jsx";
import BahanBakuPageEntry from "./page/coffeeshop/bahan-baku/BahanBakuPageEntry.jsx";
import PembelianBahanPageEntry from "./page/coffeeshop/bahan-baku/PembelianBahanPageEntry.jsx";
import KelolaResepPage from "./page/coffeeshop/resep/KelolaResepPage.jsx";
import KelolaMenuPage from "./page/coffeeshop/menu/KelolaMenuPage.jsx";
import HppPage from "./page/coffeeshop/hpp/HppPage.jsx";
import KelolaStokMenu from "./page/coffeeshop/stok-menu/KelolaStokMenu.jsx";
import CoffeeshopPresensiPage from "./page/coffeeshop/presensi/PresensiPage.jsx";
import CoffeeshopDaftarPresensiPage from "./page/coffeeshop/presensi/DaftarPresensi.jsx";
import CoffeeshopAllLog from "./page/coffeeshop/log/AllLog.jsx";
import CoffeeshopLogPage from "./page/coffeeshop/log/LogPage.jsx";
import PengeluaranPageEntry from "./page/coffeeshop/pengeluaran/PengeluaranPageEntry.jsx";
import LaporanKeuanganPage from "./page/coffeeshop/laporan/LaporanKeuanganPage.jsx";
import LaporanMenuPage from "./page/coffeeshop/laporan/LaporanMenuPage.jsx";
import LaporanKinerjaPage from "./page/coffeeshop/laporan/LaporanKinerjaPage.jsx";
import InputNilai from "./page/coffeeshop/penilaian/InputNilai.jsx";
import DaftarPenilaian from "./page/coffeeshop/penilaian/DaftarPenilaian.jsx";
import PenilaianDetailPage from "./page/coffeeshop/penilaian/PenilaianDetailPage.jsx";
import PenilaianVerifyPage from "./page/coffeeshop/penilaian/PenilaianVerifyPage.jsx";
import KelolaPromoPage from "./page/coffeeshop/promo-diskon/KelolaPromoPage.jsx";
import KelolaDiskonPage from "./page/coffeeshop/promo-diskon/KelolaDiskonPage.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AccessibilityProvider>
        <AlertProvider>
          <AuthProvider>
            <SiswaAlumniAuthProvider>
              <CalonSiswaAuthProvider>
                <SiswaAuthProvider>
                  <CoffeeshopAuthProvider>
                    <Routes>
                      {/* Redirect root to login */}
                      <Route path="/" element={<Navigate to="/login" replace />} />

                      {/* Guest Routes */}
                      <Route path="/login" element={<Login />} />
                      {/* Coffeeshop public routes — login */}
                      <Route path="/coffeeshop/login" element={<CoffeeshopRoutes routeType="login" />} />
                      <Route path="/pelanggan/*" element={<PelangganRoutes />} />
                      <Route path="/siswa/login" element={<SiswaAlumniLogin />} />
                      <Route path="/siswa/lupa-password" element={<SiswaAlumniForgotPassword />} />
                      <Route path="/calon-siswa/login" element={<CalonSiswaLogin />} />
                      <Route path="/calon-siswa/lupa-password" element={<CalonSiswaForgotPassword />} />
                      <Route path="/calon-siswa/register" element={<CalonSiswaRegister />} />
                      <Route path="/lupa-password" element={<ForgotPassword />} />
                      <Route path="/validasi-qr" element={<Authorize menu="validasi_qr"><ValidateQrCode /></Authorize>} />
                      {/* Student Routes */}
                      <Route path="/siswa" element={<SiswaAuthenticatedLayout />}>
                        {SiswaRoutes()}
                      </Route>

                      {/* Alumni Routes */}
                      <Route path="/alumni" element={<AlumniAuthenticatedLayout />}>
                        {AlumniRoutes()}
                      </Route>

                      {/* Calon Siswa Routes */}
                      <Route path="/calon-siswa" element={<CalonSiswaAuthenticatedLayout />}>
                        {CalonSiswaRoutes()}
                      </Route>

                      {/* Authenticated Routes (SDM) — includes Coffeeshop pages for SDM users */}
                      <Route element={<AuthenticatedLayout />}>
                        <Route path="/sdm/dashboard" element={<Authorize menu="dashboard_sdm_read"><Dashboard /></Authorize>} />
                        <Route path="/dashboard" element={<Navigate to="/sdm/dashboard" replace />} />
                        <Route path="/sdm/pengembangan-sdm" element={<Authorize menu="dashboard_pengembangan_read"><PengembanganSDM /></Authorize>} />
                        <Route path="/sdm/profile" element={<Profile />} />
                        <Route path="/profile" element={<Navigate to="/sdm/profile" replace />} />

                        {/* Perpustakaan Routes */}
                        {PerpustakaanRoutes()}

                        {/* Kesiswaan */}
                        {KesiswaanRoutes()}

                        {/* Keuangan Route Mulai */}
                        {KeuanganRoutes()}
                        {/* Keuangan Route Tutup */}

                        {/* Sarpras Routes */}
                        {SarprasRoutes()}

                        {/* Kurikulum */}
                        {KurikulumRoutes()}

                        {/* Management */}
                        <Route
                          path="/sdm/jabatan"
                          element={
                            <Authorize menu="jabatan_read">
                              <ManageJabatan />
                            </Authorize>
                          }
                        />
                        {/* ── Coffeeshop pages (SDM Mode) ─────────────────────────────────── */}
                        {/* Guru Koordinator login via SDM → halaman coffeeshop dalam sidebar SDM */}
                        {/* Non-SDM users → AuthenticatedLayout redirect ke CoffeeshopAuthenticatedLayout */}
                        <Route path="/coffeeshop/dashboard" element={<DashboardPage />} />
                        <Route path="/coffeeshop/profile" element={<CoffeeshopProfile />} />
                        <Route path="/coffeeshop/jadwal" element={<PenjadwalanPage />} />
                        <Route path="/coffeeshop/jadwal/lihat" element={<PenjadwalanPage readOnly={true} />} />
                        <Route path="/coffeeshop/role" element={<KelolaRole />} />
                        <Route path="/coffeeshop/inventaris" element={<KelolaBarangPage />} />
                        <Route path="/coffeeshop/inventaris/log" element={<LogInventarisPage />} />
                        <Route path="/coffeeshop/bahan-baku" element={<BahanBakuPageEntry />} />
                        <Route path="/coffeeshop/bahan-baku/pembelian" element={<PembelianBahanPageEntry />} />
                        <Route path="/coffeeshop/bahan-baku/penyesuaian" element={<PenyesuaianBahanBakuRoute />} />
                        <Route path="/coffeeshop/resep" element={<KelolaResepPage />} />
                        <Route path="/coffeeshop/menu" element={<MenuRoute />} />
                        <Route path="/coffeeshop/hpp" element={<HppPage />} />
                        <Route path="/coffeeshop/stok-menu" element={<KelolaStokMenu />} />
                        <Route path="/coffeeshop/presensi" element={<CoffeeshopPresensiPage />} />
                        <Route path="/coffeeshop/presensi/daftar" element={<CoffeeshopDaftarPresensiPage />} />
                        <Route path="/coffeeshop/log" element={<CoffeeshopAllLog />} />
                        <Route path="/coffeeshop/log/sesi" element={<CoffeeshopLogPage isPersonalLog={false} />} />
                        <Route path="/coffeeshop/log/aktivitas-saya" element={<CoffeeshopLogPage isPersonalLog />} />
                        <Route path="/coffeeshop/penyerahan-pesanan" element={<OperationalOrderRoute />} />
                        <Route path="/coffeeshop/pre-order" element={<PreOrderRoute />} />
                        <Route path="/coffeeshop/pengeluaran" element={<PengeluaranPageEntry />} />
                        <Route path="/coffeeshop/laporan/keuangan" element={<LaporanKeuanganPage />} />
                        <Route path="/coffeeshop/laporan/penjualan" element={<LaporanMenuPage />} />
                        <Route path="/coffeeshop/laporan/kinerja-siswa" element={<LaporanKinerjaPage />} />
                        <Route path="/coffeeshop/penilaian" element={<PenilaianRouteRedirect />} />
                        <Route path="/coffeeshop/penilaian/input" element={<InputNilai />} />
                        <Route path="/coffeeshop/penilaian/daftar" element={<DaftarPenilaian />} />
                        <Route path="/coffeeshop/penilaian/daftar-nilai" element={<DaftarPenilaian readOnly={true} />} />
                        <Route path="/coffeeshop/penilaian/detail" element={<PenilaianDetailPage />} />
                        <Route path="/coffeeshop/penilaian/detail/:nilaiId" element={<PenilaianDetailPage />} />
                        <Route path="/coffeeshop/penilaian/verify/:nilaiId" element={<PenilaianVerifyPage />} />
                        <Route path="/coffeeshop/promo" element={<KelolaPromoPage />} />
                        <Route path="/coffeeshop/diskon" element={<KelolaDiskonPage />} />
                        {/* ── End Coffeeshop pages ──────────────────────────────────────────── */}

                        <Route
                          path="/sdm/unit"
                          element={
                            <Authorize menu="unit_read">
                              <ManageUnit />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/si-menu"
                          element={
                            <Authorize menu="si_menu_read">
                              <ManageSiMenu />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/si"
                          element={
                            <Authorize menu="si_read">
                              <SiListPage />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/assign-menu"
                          element={
                            <Authorize menu="assign_menu">
                              <AssignMenu />
                            </Authorize>
                          }
                        />

                        <Route
                          path="/sdm/assign-jabatan"
                          element={
                            <Authorize menu="assign_jabatan">
                              <AssignJabatan />
                            </Authorize>
                          }
                        />

                        {/* Karyawan */}
                        <Route
                          path="/sdm/karyawan"
                          element={
                            <Authorize menu="karyawan_read">
                              <ManageKaryawan />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/karyawan/create"
                          element={
                            <Authorize menu="karyawan_create">
                              <CreateKaryawan />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/dokumen-karyawan"
                          element={
                            <Authorize menu="dokumen_karyawan_read">
                              <ManageDokumenKaryawan />
                            </Authorize>
                          }
                        />

                        {/* Jurnal */}
                        <Route path="/sdm/jurnal-guru/create" element={<Authorize menu="jurnal_guru_create"><CreateJurnalGuru /></Authorize>} />
                        <Route path="/sdm/jurnal-guru/edit/:id" element={<Authorize menu="jurnal_guru_update"><CreateJurnalGuru /></Authorize>} />
                        <Route path="/sdm/jurnal-guru" element={<Authorize menu="jurnal_guru_create"><CreateJurnalGuru /></Authorize>} />
                        <Route path="/sdm/daftar-jurnal-guru" element={<Authorize menu="jurnal_guru_read"><DaftarJurnalGuru /></Authorize>} />
                        <Route path="/sdm/jurnal-manajemen" element={<Authorize menu="jurnal_manajemen_read"><JurnalManajemen /></Authorize>} />
                        <Route path="/sdm/daftar-jurnal-manajemen" element={<Authorize menu="jurnal_manajemen_read"><DaftarJurnalManajemen /></Authorize>} />
                        <Route path="/sdm/jurnal-manajemen/create" element={<Authorize menu="jurnal_manajemen_create"><CreateJurnalManajemen /></Authorize>} />
                        <Route path="/sdm/jurnal-wali" element={<Authorize menu="jurnal_wali_read"><JurnalWali /></Authorize>} />
                        <Route path="/sdm/daftar-jurnal-wali" element={<Authorize menu="jurnal_wali_read"><DaftarJurnalWali /></Authorize>} />
                        <Route path="/sdm/jurnal-wali-kelas/create" element={<Authorize menu="jurnal_wali_kelas_create"><CreateJurnalWaliKelas /></Authorize>} />
                        <Route path="/sdm/jurnal-wali-kelas/edit/:id" element={<Authorize menu="jurnal_wali_kelas_update"><CreateJurnalWaliKelas /></Authorize>} />
                        <Route path="/sdm/jurnal-karyawan/create" element={<Authorize menu="jurnal_karyawan_create"><CreateJurnalKaryawan /></Authorize>} />
                        <Route path="/sdm/jurnal-karyawan/edit/:id" element={<Authorize menu="jurnal_karyawan_update"><CreateJurnalKaryawan /></Authorize>} />
                        <Route path="/sdm/jurnal-karyawan" element={<Authorize menu="jurnal_karyawan_create"><CreateJurnalKaryawan /></Authorize>} />
                        <Route path="/sdm/daftar-jurnal-karyawan" element={<Authorize menu="jurnal_karyawan_read"><DaftarJurnalKaryawan /></Authorize>} />

                        {/* Evaluasi & PKG */}
                        <Route
                          path="/sdm/evaluasi-mandiri"
                          element={
                            <Authorize menu="evaluasi_mandiri_read">
                              <EvaluasiMandiri />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/evaluasi-mandiri/create"
                          element={
                            <Authorize menu="evaluasi_mandiri_create">
                              <CreateEvaluasiMandiri />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/mst-evaluasi-mandiri"
                          element={
                            <Authorize menu="mst_evaluasi_mandiri_read">
                              <ListMstEvaluasiMandiri />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/pkg/create"
                          element={
                            <Authorize menu="pkg_create">
                              <CreatePkg />
                            </Authorize>
                          }
                        />

                        <Route
                          path="/sdm/mst-pkg"
                          element={
                            <Authorize menu="mst_pkg_read">
                              <ListMstPkg />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/pkg/jadwal"
                          element={
                            <Authorize menu="pkg_random_schedule">
                              <PkgSchedule />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/pkg/semua-jadwal"
                          element={
                            <Authorize menu="pkg_all_schedule_read">
                              <PkgAllSchedule />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/pkg/validasi"
                          element={
                            <Authorize menu="pkg_sign">
                              <ValidatePkg />
                            </Authorize>
                          }
                        />

                        {/* Presensi & Izin */}
                        <Route
                          path="/sdm/presensi/guru"
                          element={
                            <Authorize menu="presensi_siswa_read">
                              <PresensiGuruPage />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/presensi/karyawan"
                          element={
                            <Authorize menu={["presensi_siswa_read", "presensi_siswa_create"]}>
                              <PresensiPage />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/presensi/ijin-guru"
                          element={
                            <Authorize menu="ijin_guru_create">
                              <PengajuanIjinGuru />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/presensi/ijin-karyawan"
                          element={
                            <Authorize menu="ijin_karyawan_create">
                              <PengajuanIjinKaryawan />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/presensi/validasi-ijin-guru"
                          element={
                            <Authorize menu="ijin_guru_review">
                              <ValidasiIjinGuru />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/presensi/validasi-ijin-karyawan"
                          element={
                            <Authorize menu="ijin_karyawan_review">
                              <ValidasiIjinKaryawan />
                            </Authorize>
                          }
                        />

                        {/* Presensi Routes */}
                        <Route
                          path="/sdm/presensi-karyawan"
                          element={
                            <Authorize menu="presensi_karyawan_read">
                              <DaftarPresensiKaryawan />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/presensi-saya-karyawan"
                          element={
                            <Authorize menu="presensi_karyawan_saya">
                              <DaftarPresensiKaryawan isOwnPage={true} />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/presensi-saya-karyawan/create"
                          element={
                            <Authorize menu="presensi_karyawan_create">
                              <CreatePresensiKaryawan />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/presensi-guru"
                          element={
                            <Authorize menu="presensi_guru_read">
                              <DaftarPresensiGuru />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/presensi-guru-saya"
                          element={
                            <Authorize menu="presensi_guru_saya">
                              <DaftarPresensiGuru isOwnPage={true} />
                            </Authorize>
                          }
                        />

                        {/* Bukti Pelatihan */}
                        <Route
                          path="/sdm/bukti-pelatihan"
                          element={
                            <Authorize menu="bukti_pelatihan_read">
                              <ListBuktiPelatihan />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/bukti-pelatihan/validasi"
                          element={
                            <Authorize menu="bukti_pelatihan_review">
                              <ValidateBuktiPelatihan />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/bukti-pelatihan/create"
                          element={
                            <Authorize menu="bukti_pelatihan_create">
                              <ManageBuktiPelatihan />
                            </Authorize>
                          }
                        />
                        <Route
                          path="/sdm/bukti-pelatihan/update/:id"
                          element={
                            <Authorize menu="bukti_pelatihan_update">
                              <ManageBuktiPelatihan />
                            </Authorize>
                          }
                        />
                        {/* <Route path="/tanda-tangan" element={<TandaTangan />} /> */}

                        {/* Logs */}
                        <Route path="/sdm/log" element={<Authorize menu="log_read"><LogPage isPersonalLog={false} /></Authorize>} />
                        <Route path="/sdm/my-log" element={<Authorize menu="my_log_read"><LogPage isPersonalLog={true} /></Authorize>} />
                        <Route path='/sdm/all-log' element={<Authorize menu="all_log_read"><AllLog /></Authorize>} />

                        {/* Pengaturan */}
                        <Route path="/sdm/signature/validasi" element={<Authorize menu="validasi_qr"><ValidateQrCode /></Authorize>} />

                        {/* Error Handlers within Authenticated Context */}
                        <Route path="/403" element={<Forbidden />} />
                      </Route>

                      {/* Error Handlers - Global */}
                      <Route path="/500" element={<ServerError />} />
                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </CoffeeshopAuthProvider>
                </SiswaAuthProvider>
              </CalonSiswaAuthProvider>
            </SiswaAlumniAuthProvider>
          </AuthProvider>
        </AlertProvider>
      </AccessibilityProvider>
    </BrowserRouter>
  </StrictMode>
);
