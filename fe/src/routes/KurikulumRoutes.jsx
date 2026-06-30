import { Navigate, Route } from "react-router";
import Authorize from "../helper/Authorize.jsx";
import { useAuth } from "../context/AuthContext";
import { collectMenuNames } from "../utils/hasMenuAccess.js";

import KurikulumPage from "../page/kurikulum/KurikulumPage.jsx";
import TahunAjaranPage from "../page/kurikulum/TahunAjaranPage.jsx";
import TingkatPage from "../page/kurikulum/TingkatPage.jsx";
import KelolaKelasPage from "../page/kurikulum/KelolaKelasPage.jsx";
import TambahKelasPage from "../page/kurikulum/TambahKelasPage.jsx";
import ProgramKeahlianPage from "../page/kurikulum/ProgramKeahlianPage.jsx";
import KelolaSiswaPage from "../page/kurikulum/KelolaSiswaPage.jsx";
import EditSiswaPage from "../page/kurikulum/EditSiswaPage.jsx";
import KonsentrasiKeahlianPage from "../page/kurikulum/KonsentrasiKeahlianPage.jsx";
import MapelPage from "../page/kurikulum/MapelPage.jsx";
import DuplikasiMapelPage from "../page/kurikulum/DuplikasiMapelPage.jsx";
import JadwalPage from "../page/kurikulum/JadwalPage.jsx";
import MitraPKLPage from "../page/kurikulum/mitrapkl/MitraPKLPage.jsx";
import KelolaNilaiPKLPage from "../page/kurikulum/nilaipkl/KelolaNilaiPKLPage.jsx";
import PlotGuruPembimbingPage from "../page/kurikulum/plotgurupembimbing/PlotGuruPembimbingPage.jsx";
import TambahGuruPembimbingPage from "../page/kurikulum/plotgurupembimbing/TambahGuruPembimbingPage.jsx";
import EditGuruPembimbingPage from "../page/kurikulum/plotgurupembimbing/EditGuruPembimbingPage.jsx";
import PlotSiswaPage from "../page/kurikulum/plotsiswa/PlotSiswaPage.jsx";
import RekapPKLSiswaPage from "../page/kurikulum/rekappkl/RekapPKLSiswaPage.jsx";
import GuruMapelDashboardPage from "../page/kurikulum/dashboard/GuruMapelDashboardPage.jsx";
import KepsekDashboardPage from "../page/kurikulum/dashboard/KepsekDashboardPage.jsx";
import KoordinatorPKLDashboardPage from "../page/kurikulum/dashboard/KoordinatorPKLDashboardPage.jsx";
import SiswaDashboardPage from "../page/kurikulum/dashboard/SiswaDashboardPage.jsx";
import WakaKurikulumDashboardPage from "../page/kurikulum/dashboard/WakaKurikulumDashboardPage.jsx";
import WaliKelasDashboardPage from "../page/kurikulum/dashboard/WaliKelasDashboardPage.jsx";

// Presensi Mapel
import PresensiPage from "../page/kurikulum/presensimapel/PresensiPage.jsx";
import PresensiKelas from "../page/kurikulum/presensimapel/PresensiKelas.jsx";
import DetailPresensiKelas from "../page/kurikulum/presensimapel/DetailPresensiKelas.jsx";
import UbahPresensi from "../page/kurikulum/presensimapel/UbahPresensi.jsx";

// Nilai Mapel
import NilaiPage from "../page/kurikulum/nilai/NilaiPage.jsx";
import NilaiDetailPage from "../page/kurikulum/nilai/NilaiDetailPage.jsx";

// Perangkat Ajar
import PerangkatAjarPage from "../page/kurikulum/perangkatajar/PerangkatAjarPage.jsx";
import ValidasiPerangkatAjarPage from "../page/kurikulum/perangkatajar/validasiperangkatajar/PerangkatAjarPage.jsx";

import LessonPlanPage from "../page/kurikulum/lessonplan/LessonPlanPage.jsx";
import RekapLessonPlanPage from "../page/kurikulum/lessonplan/RekapLessonPlanPage.jsx";
import KelolaLessonPlan from "../page/kurikulum/lessonplan/KelolaLessonPlan.jsx";

function resolveDashboardPath(activeRole, user) {
    const roleName = String(activeRole?.deskripsi_jabatan ?? "").toLowerCase();
    const menuNames = collectMenuNames(user, activeRole);
    const hasGuruMapel = Boolean(user?.has_guru_mapel);

    if (roleName.includes("kepala sekolah") || roleName.includes("kepsek")) {
        return "/kurikulum/dashboard/kepsek";
    }

    if (roleName.includes("koordinator") && roleName.includes("pkl")) {
        return "/kurikulum/dashboard/koordinator-pkl";
    }

    if (roleName.includes("wali kelas")) {
        return "/kurikulum/dashboard/wali-kelas";
    }

    if (roleName.includes("siswa") || menuNames.includes("dashboard_siswa_read")) {
        return "/kurikulum/dashboard/siswa";
    }

    if (roleName.includes("waka")) {
        return "/kurikulum/dashboard/waka-kurikulum";
    }

    if (roleName.includes("guru")) {
        if ((menuNames.includes("guru_mapel_read") || menuNames.includes("jadwal_read")) && hasGuruMapel) {
            return "/kurikulum/dashboard/guru-mapel";
        }
        return "/kurikulum/dashboard/waka-kurikulum";
    }

    if (menuNames.includes("guru_mapel_read") && hasGuruMapel) {
        return "/kurikulum/dashboard/guru-mapel";
    }

    return "/kurikulum/dashboard/waka-kurikulum";
}

function KurikulumDashboardRedirect() {
    const { activeRole, user } = useAuth();

    return <Navigate to={resolveDashboardPath(activeRole, user)} replace />;
}

// Wali Kelas Route
import DaftarSiswaPage from "../page/kurikulum/walikelas/DaftarSiswaPage.jsx";
import RekapNilaiAkademikPage from "../page/kurikulum/walikelas/RekapNilaiAkademikPage.jsx";
import RekapPresensi from "../page/kurikulum/walikelas/RekapPresensi.jsx";
import KelolaNilaiPage from "../page/kurikulum/walikelas/KelolaNilaiPage.jsx";
import CetakRaporPage from "../page/kurikulum/walikelas/CetakRaporPage.jsx";

// Perangkat Ajar Route
import CapaianPembelajaranPage from "../page/kurikulum/cptp/CapaianPembelajaranPage.jsx";
import TujuanPembelajaranPage from "../page/kurikulum/cptp/TujuanPembelajaranPage.jsx";


const KurikulumRoutes = () => {
    return (
        <>
            <Route
                path="/kurikulum/dashboard"
                element={
                    <Authorize
                        menu={[
                            "dashboard_waka_read",
                            "dashboard_guru_read",
                            "dashboard_wali_read",
                            "dashboard_pkl_read",
                            "dashboard_kepsek_read",
                            "dashboard_siswa_read",
                        ]}
                    >
                        <KurikulumDashboardRedirect />
                    </Authorize>
                }
            />
            <Route path="/kurikulum/dashboard/guru-mapel" element={<Authorize menu="dashboard_guru_read"><GuruMapelDashboardPage /></Authorize>} />
            <Route path="/kurikulum/dashboard/kepsek" element={<Authorize menu="dashboard_kepsek_read"><KepsekDashboardPage /></Authorize>} />
            <Route path="/kurikulum/dashboard/koordinator-pkl" element={<Authorize menu="dashboard_pkl_read"><KoordinatorPKLDashboardPage /></Authorize>} />
            <Route path="/kurikulum/dashboard/siswa" element={<Authorize menu="dashboard_siswa_read"><SiswaDashboardPage /></Authorize>} />
            <Route path="/kurikulum/dashboard/waka-kurikulum" element={<Authorize menu="dashboard_waka_read"><WakaKurikulumDashboardPage /></Authorize>} />
            <Route path="/kurikulum/dashboard/wali-kelas" element={<Authorize menu="dashboard_wali_read"><WaliKelasDashboardPage /></Authorize>} />
            <Route
                path="/kurikulum/kurikulum"
                element={<Authorize menu="kurikulum_read"><KurikulumPage /></Authorize>}
            />
            <Route
                path="/kurikulum/tahun-ajaran"
                element={<Authorize menu="ta_read"><TahunAjaranPage /></Authorize>}
            />
            <Route
                path="/kurikulum/tingkat"
                element={<Authorize menu="tingkat_read"><TingkatPage /></Authorize>}
            />
            <Route
                path="/kurikulum/kelas"
                element={<Authorize menu="kelas_read"><KelolaKelasPage /></Authorize>}
            />
            <Route
                path="/kurikulum/kelas/tambah"
                element={<Authorize menu="siswa_kelas_create"><TambahKelasPage /></Authorize>}
            />
            <Route
                path="/kurikulum/kelas/edit/:id"
                element={<Authorize menu="siswa_kelas_update"><TambahKelasPage /></Authorize>}
            />
            <Route
                path="/kurikulum/program-keahlian"
                element={<Authorize menu="program_keahlian_read"><ProgramKeahlianPage /></Authorize>}
            />
            <Route
                path="/kurikulum/siswa"
                element={<Authorize menu="siswa_read"><KelolaSiswaPage /></Authorize>}
            />
            <Route
                path="/kurikulum/siswa/edit/:id"
                element={<Authorize menu="siswa_update"><EditSiswaPage /></Authorize>}
            />
            <Route
                path="/kurikulum/konsentrasi-keahlian"
                element={<Authorize menu="konsentrasi_keahlian_read"><KonsentrasiKeahlianPage /></Authorize>}
            />
            <Route
                path="/kurikulum/mapel"
                element={<Authorize menu="mapel_read"><MapelPage /></Authorize>}
            />
            <Route
                path="/kurikulum/mapel/duplikasi"
                element={<Authorize menu="mapel_read"><DuplikasiMapelPage /></Authorize>}
            />
            <Route
                path="/kurikulum/jadwal-pelajaran"
                element={<Authorize menu="jadwal_read"><JadwalPage /></Authorize>}
            />
            <Route
                path="/kurikulum/mitra-pkl"
                element={<Authorize menu="mitra_pkl_read"><MitraPKLPage /></Authorize>}
            />
            <Route
                path="/kurikulum/nilai-pkl"
                element={<Authorize menu="nilai_pkl_read"><KelolaNilaiPKLPage /></Authorize>}
            />
            <Route
                path="/kurikulum/rekap-pkl"
                element={<Authorize menu="rekap_pkl_read"><RekapPKLSiswaPage /></Authorize>}
            />
            <Route
                path="/kurikulum/plot-siswa"
                element={<Authorize menu="pkl_siswa_read"><PlotSiswaPage /></Authorize>}
            />
            <Route
                path="/kurikulum/plot-guru-pembimbing"
                element={<Authorize menu="pembimbing_read"><PlotGuruPembimbingPage /></Authorize>}
            />
            <Route
                path="/kurikulum/plot-guru-pembimbing/tambah"
                element={<Authorize menu="pembimbing_create"><TambahGuruPembimbingPage /></Authorize>}
            />
            <Route
                path="/kurikulum/plot-guru-pembimbing/edit/:nip"
                element={<Authorize menu="pembimbing_update"><EditGuruPembimbingPage /></Authorize>}
            />
            <Route
                path="/kurikulum/kelola-lesson-plan"
                element={<Authorize menu="lesson_plan_create"><KelolaLessonPlan /></Authorize>}
            />
            <Route
                path="/kurikulum/validasi-lesson-plan"
                element={<Authorize menu="lesson_plan_validate"><LessonPlanPage /></Authorize>}
            />
            <Route
                path="/kurikulum/rekap-lesson-plan"
                element={<Authorize menu="lesson_plan_read"><RekapLessonPlanPage /></Authorize>}
            />
            
            {/* Presensi Mapel */}
            <Route
                path="/kurikulum/presensi"
                element={<Authorize menu="presensi_siswa_read"><PresensiPage /></Authorize>}
            />
            <Route
                path="/kurikulum/presensi/mapel/:kodeMapel"
                element={<Authorize menu="presensi_siswa_read"><PresensiKelas /></Authorize>}
            />
            <Route
                path="/kurikulum/presensi/mapel/:kodeMapel/kelas/:idKelas"
                element={<Authorize menu="presensi_siswa_read"><DetailPresensiKelas /></Authorize>}
            />
            <Route
                path="/kurikulum/presensi/mapel/:kodeMapel/kelas/:idKelas/ubah/:idJadwal"
                element={<Authorize menu="presensi_siswa_update"><UbahPresensi /></Authorize>}
            />
             {/* Wali Kelas Routes */}
            <Route
                path="/kurikulum/walikelas/daftar-siswa"
                element={<Authorize menu="rapor_read"><DaftarSiswaPage /></Authorize>}
            />
            <Route
                path="/kurikulum/walikelas/rekap-nilai-akademik"
                element={<Authorize menu="rapor_read"><RekapNilaiAkademikPage /></Authorize>}
            />
            <Route
                path="/kurikulum/walikelas/rekap-presensi"
                element={<Authorize menu="rekap_presensi_siswa_read"><RekapPresensi /></Authorize>}
            />
            <Route
                path="/kurikulum/walikelas/kelola-nilai/:idSiswaKelas"
                element={<Authorize menu="rapor_read"><KelolaNilaiPage /></Authorize>}
            />
            <Route
                path="/kurikulum/walikelas/cetak-rapor/:idSiswaKelas"
                element={<Authorize menu="rapor_read"><CetakRaporPage /></Authorize>}
            />

            {/* Perangkat Ajar Routes */}
            <Route
                path="/kurikulum/perencanaan-pembelajaran/cp"
                element={<Authorize menu="cp_read"><CapaianPembelajaranPage /></Authorize>}
            />
            <Route
                path="/kurikulum/perencanaan-pembelajaran/tp"
                element={<Authorize menu="tp_read"><TujuanPembelajaranPage /></Authorize>}
            />

             {/* Nilai Mapel */}
            <Route
                path="/kurikulum/nilai"
                element={<Authorize menu="nilai_siswa_read"><NilaiPage /></Authorize>}
            />
            <Route
                path="/kurikulum/nilai/mapel/:kodeMapel"
                element={<Authorize menu="nilai_siswa_read"><NilaiDetailPage /></Authorize>}
            />

            {/* Perangkat Ajar */}
            <Route
                path="/kurikulum/perencanaan-pembelajaran/perangkat-ajar"
                element={<Authorize menu="atp_read"><PerangkatAjarPage /></Authorize>}
            />
            <Route
                path="/kurikulum/validasi-perangkat-ajar"
                element={<Authorize menu={["prota_validate", "prosem_validate", "kktp_validate"]}><ValidasiPerangkatAjarPage /></Authorize>}
            />
        </>
    );
};

export default KurikulumRoutes;