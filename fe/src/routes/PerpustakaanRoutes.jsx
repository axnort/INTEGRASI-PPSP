import { Route } from "react-router";
import Authorize from "../helper/Authorize.jsx";
import DashboardPerpustakaan from "../page/auth/perpustakaan/pustakawan/DashboardPerpustakaan.jsx";
import PresensiPerpustakaan from "../page/auth/perpustakaan/pustakawan/PresensiPerpustakaan.jsx";
import Peminjaman from "../page/auth/perpustakaan/pustakawan/Peminjaman.jsx";
import Pengembalian from "../page/auth/perpustakaan/pustakawan/Pengembalian.jsx";
import Booking from "../page/auth/perpustakaan/pustakawan/Booking.jsx";
import Kategori from "../page/auth/perpustakaan/pustakawan/Kategori.jsx";
import BukuManage from "../page/auth/perpustakaan/pustakawan/BukuManage.jsx";
import RepositoryLaporanPKL from "../page/auth/perpustakaan/pustakawan/RepositoryLaporanPKL.jsx";
import PemusnahanBuku from "../page/auth/perpustakaan/pustakawan/PemusnahanBuku.jsx";

const PerpustakaanRoutes = () => {
    return (
        <>
            <Route
                path="/perpustakaan/dashboard-perpustakaan"
                element={
                    <Authorize menu="dashboard_perpustakaan_read">
                        <DashboardPerpustakaan />
                    </Authorize>
                }
            />
            <Route
                path="/perpustakaan/presensi"
                element={
                    <Authorize menu="presensi_pemustaka_manage">
                        <PresensiPerpustakaan />
                    </Authorize>
                }
            />
            <Route
                path="/perpustakaan/peminjaman"
                element={
                    <Authorize menu="peminjaman_manage">
                        <Peminjaman />
                    </Authorize>
                }
            />
            <Route
                path="/perpustakaan/pengembalian"
                element={
                    <Authorize menu="pengembalian_manage">
                        <Pengembalian />
                    </Authorize>
                }
            />
            <Route
                path="/perpustakaan/booking"
                element={
                    <Authorize menu="booking_buku_manage">
                        <Booking />
                    </Authorize>
                }
            />
            <Route
                path="/perpustakaan/kategori-buku"
                element={
                    <Authorize menu="kategori_buku_manage">
                        <Kategori />
                    </Authorize>
                }
            />
            <Route
                path="/perpustakaan/manajemen-buku"
                element={
                    <Authorize menu="buku_manage">
                        <BukuManage />
                    </Authorize>
                }
            />
            <Route
                path="/perpustakaan/repository-laporan-pkl"
                element={
                    <Authorize menu="buku_manage">
                        <RepositoryLaporanPKL />
                    </Authorize>
                }
            />
            <Route
                path="/perpustakaan/pemusnahan-buku"
                element={
                    <Authorize menu="pemusnahan_buku_manage">
                        <PemusnahanBuku />
                    </Authorize>
                }
            />
        </>
    );
};

export default PerpustakaanRoutes;
