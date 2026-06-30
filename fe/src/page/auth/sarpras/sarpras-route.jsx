import { Navigate, Route } from "react-router";
import Authorize from "../../../helper/Authorize.jsx";


// Dashboard
import SarprasDashboard from "./pages/dashboard/dashboard.jsx";

// Master dan fasilitas
import MasterKategori from "./pages/master/MasterKategori.jsx";
import MasterRuangan from "./pages/master/MasterRuangan.jsx";
import MasterInventaris from "./pages/master/MasterInventaris.jsx";
import DaftarFasilitas from "./pages/fasilitas/DaftarFasilitas.jsx";

// Transaksi
import CreatePeminjaman from "./pages/peminjaman/createPeminjaman.jsx";
import RefPembelianPage from "./pages/refPembelian/RefPembelianPage.jsx";
import ShowAllPembelian from "./pages/pembelian/showAllPembelian.jsx";
import CreatePembelian from "./pages/pembelian/createPembelian.jsx";
import CreateAsetPembelian from "./pages/pembelian/createAsetPembelian.jsx";
import ShowAllDataPeminjaman from "./pages/peminjaman/showAllDataPeminjaman.jsx";
import ValidasiPeminjaman from "./pages/peminjaman/validasiPeminjaman.jsx";
import FormKondisiInventaris from "./pages/peminjaman/cekKondisiPeminjaman.jsx";
import MutasiInventaris from "./pages/mutasi/MutasiInventaris.jsx";
import LaporanKerusakan from "./pages/kerusakan/LaporanKerusakan.jsx";
import StockOpname from "./pages/stockopname/StockOpname.jsx";
import PenjualanAset from "./pages/penjualan/Penjualan.jsx";
import AssetQrDetail from "./pages/qr/AssetQrDetail.jsx";

// Laporan
import Laporan from "./pages/laporan/Laporan.jsx";

import SarprasFeaturePlaceholder from "./pages/SarprasFeaturePlaceholder.jsx";

const withAuth = (menu, element) => (
  <Authorize menu={menu}>{element}</Authorize>
);

export const sarprasRoutes = [
  <Route
    key="sarpras-index"
    path="/sarpras"
    element={<Navigate to="/sarpras/dashboard" replace />}
  />,
  <Route
    key="sarpras-dashboard"
    path="/sarpras/dashboard"
    element={withAuth("sarpras_dashboard_read", <SarprasDashboard />)}
  />,
  <Route
    key="sarpras-profil"
    path="/sarpras/profil"
    element={withAuth("sarpras_profile_read", <SarprasFeaturePlaceholder title="Profil Sarpras" description="Halaman profil sarana dan prasarana." />)}
  />,
  <Route
    key="sarpras-fasilitas"
    path="/sarpras/daftar-fasilitas"
    element={withAuth("sarpras_fasilitas_read", <DaftarFasilitas />)}
  />,

  <Route
    key="sarpras-data-aset"
    path="/sarpras/data-aset"
    element={withAuth("sarpras_inventaris_read", <MasterInventaris />)}
  />,
  <Route
    key="sarpras-kategori"
    path="/sarpras/kategori"
    element={withAuth("sarpras_kategori_read", <MasterKategori />)}
  />,
  <Route
    key="sarpras-ruangan"
    path="/sarpras/ruangan"
    element={withAuth("sarpras_ruangan_read", <MasterRuangan />)}
  />,
  <Route
    key="sarpras-ref-pembelian"
    path="/sarpras/ref-pembelian"
    element={withAuth("sarpras_pembelian_read", <RefPembelianPage />)}
  />,

  <Route
    key="sarpras-peminjaman"
    path="/sarpras/peminjaman"
    element={withAuth("sarpras_peminjaman_create", <Navigate to="/sarpras/peminjaman/buat" replace />)}
  />,
  <Route
    key="sarpras-peminjaman-daftar"
    path="/sarpras/peminjaman/daftar"
    element={withAuth("sarpras_peminjaman_read", <ShowAllDataPeminjaman />)}
  />,
  <Route
    key="sarpras-peminjaman-buat"
    path="/sarpras/peminjaman/buat"
    element={withAuth("sarpras_peminjaman_create", <CreatePeminjaman />)}
  />,
  <Route
    key="sarpras-peminjaman-validasi"
    path="/sarpras/peminjaman/validasi/:id"
    element={withAuth("sarpras_peminjaman_review", <ValidasiPeminjaman />)}
  />,
  <Route
    key="sarpras-peminjaman-kondisi"
    path="/sarpras/peminjaman/kondisi"
    element={withAuth("sarpras_peminjaman_update", <FormKondisiInventaris />)}
  />,

  <Route
    key="sarpras-pembelian"
    path="/sarpras/pembelian-inventaris"
    element={withAuth("sarpras_pembelian_read", <ShowAllPembelian />)}
  />,
  <Route
    key="sarpras-pembelian-create"
    path="/sarpras/pembelian-inventaris/create"
    element={withAuth("sarpras_pembelian_create", <CreatePembelian />)}
  />,
  <Route
    key="sarpras-pembelian-create-aset"
    path="/sarpras/pembelian-inventaris/:id/create-aset"
    element={withAuth("sarpras_inventaris_create", <CreateAsetPembelian />)}
  />,

  <Route
    key="sarpras-mutasi"
    path="/sarpras/mutasi"
    element={withAuth("sarpras_mutasi_read", <MutasiInventaris />)}
  />,
  <Route
    key="sarpras-laporan-kerusakan"
    path="/sarpras/laporan-kerusakan"
    element={withAuth("sarpras_kerusakan_read", <LaporanKerusakan />)}
  />,
  <Route
    key="sarpras-stock-opname"
    path="/sarpras/stock-opname"
    element={withAuth("sarpras_stock_opname_read", <StockOpname />)}
  />,
  <Route
    key="sarpras-penghapusan"
    path="/sarpras/penghapusan-aset"
    element={withAuth("sarpras_penghapusan_read", <SarprasFeaturePlaceholder title="Penghapusan Aset" description="Halaman penghapusan aset sedang disiapkan." />)}
  />,
  <Route
    key="sarpras-penjualan"
    path="/sarpras/penjualan-aset"
    element={withAuth("sarpras_penjualan_read", <PenjualanAset />)}
  />,

  <Route
    key="sarpras-laporan"
    path="/sarpras/laporan"
    element={withAuth("sarpras_laporan_read", <Laporan />)}
  />,
  <Route
    key="sarpras-users"
    path="/sarpras/users"
    element={withAuth("sarpras_user_read", <SarprasFeaturePlaceholder title="Manajemen User" description="Kelola akun pengguna modul Sarpras." />)}
  />,
  <Route
    key="sarpras-settings"
    path="/sarpras/settings"
    element={withAuth("sarpras_setting_read", <SarprasFeaturePlaceholder title="System Settings" description="Pengaturan sistem Sarpras." />)}
  />,
  <Route
    key="sarpras-qr"
    path="/sarpras/qr/inventaris/:kode"
    element={withAuth("sarpras_inventaris_read", <AssetQrDetail />)}
  />,
];
