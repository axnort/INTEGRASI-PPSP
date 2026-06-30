import { Navigate, Route } from "react-router";
import Authorize from "../helper/Authorize.jsx";

import KategoriPrestasiPage from "../page/kesiswaan/KategoriPrestasiPage.jsx";
import KategoriPelanggaranPage from "../page/kesiswaan/KategoriPelanggaranPage.jsx";
import ReferensiPrestasiPage from "../page/kesiswaan/ReferensiPrestasiPage.jsx";
import ReferensiPelanggaranPage from "../page/kesiswaan/ReferensiPelanggaranPage.jsx";
import PrestasiSiswaPage from "../page/kesiswaan/PrestasiSiswaPage.jsx";
import PelanggaranSiswaPage from "../page/kesiswaan/PelanggaranSiswaPage.jsx";
import DashboardGuruBkPage from "../page/kesiswaan/DashboardGuruBkPage.jsx";
import RekomendasiPulangPage from "../page/kesiswaan/RekomendasiPulangPage.jsx";
import RekapPoinSiswaPage from "../page/kesiswaan/RekapPoinSiswaPage.jsx";
import SuratPeringatanSiswaPage from "../page/kesiswaan/SuratPeringatanSiswaPage.jsx";
import DashboardPpdbPage from "../page/kesiswaan/DashboardPpdbPage.jsx";
import JalurPendaftaranPage from "../page/kesiswaan/JalurPendaftaranPage.jsx";
import DataCalonSiswaPage from "../page/kesiswaan/DataCalonSiswaPage.jsx";
import VerifikasiCalonSiswaPage from "../page/kesiswaan/VerifikasiCalonSiswaPage.jsx";
import PenerimaanCalonSiswaPage from "../page/kesiswaan/PenerimaanCalonSiswaPage.jsx";
import JadwalWawancaraPage from "../page/kesiswaan/JadwalWawancaraPage.jsx";
import TambahJadwalWawancaraPage from "../page/kesiswaan/TambahJadwalWawancaraPage.jsx";
import DashboardWawancaraPage from "../page/kesiswaan/DashboardWawancaraPage.jsx";
import DataCalonWawancaraPage from "../page/kesiswaan/DataCalonWawancaraPage.jsx";
import DashboardTracerPage from "../page/kesiswaan/DashboardTracerPage.jsx";
import DataAlumniPage from "../page/kesiswaan/DataAlumniPage.jsx";
import SiswaProfilePage from "../page/kesiswaan/SiswaProfilePage.jsx";
import SiswaPoinPrestasiPage from "../page/kesiswaan/SiswaPoinPrestasiPage.jsx";
import SiswaPoinPelanggaranPage from "../page/kesiswaan/SiswaPoinPelanggaranPage.jsx";
import SiswaJadwalPelajaranPage from "../page/kesiswaan/SiswaJadwalPelajaranPage.jsx";
import HalamanTagihanSiswa from "../page/keuangan/tagihan/HalamanTagihanSiswa.jsx";
import BookingBukuSiswa from "../page/auth/perpustakaan/pemustaka/BookingBukuSiswa.jsx";
import AlumniProfilePage from "../page/kesiswaan/AlumniProfilePage.jsx";
import AlumniDashboardPage from "../page/kesiswaan/AlumniDashboardPage.jsx";
import AlumniTracerStudyPage from "../page/kesiswaan/AlumniTracerStudyPage.jsx";
import CalonSiswaProfilePage from "../page/kesiswaan/CalonSiswaProfilePage.jsx";
import CalonSiswaDashboardPage from "../page/kesiswaan/CalonSiswaDashboardPage.jsx";
import CalonSiswaPendaftaranPage from "../page/kesiswaan/CalonSiswaPendaftaranPage.jsx";
import CalonSiswaJadwalWawancaraPage from "../page/kesiswaan/CalonSiswaJadwalWawancaraPage.jsx";
import CalonSiswaPembayaranPage from "../page/kesiswaan/CalonSiswaPembayaranPage.jsx";
import MitraPKLPage from "../page/kurikulum/mitrapkl/MitraPKLPage.jsx";
import PendafPKLPage from "../page/kurikulum/plotsiswa/PendafPKLPage.jsx";
import PengumpulanLaporanPKLPage from "../page/kurikulum/nilaipkl/PengumpulanLaporanPKLPage.jsx";
import PresensiPage from "../page/kurikulum/PresensiPage.jsx";
import LessonPlanPage from "../page/kurikulum/lessonplan/LessonPlanPage.jsx";
import RekapLessonPlanPage from "../page/kurikulum/lessonplan/RekapLessonPlanPage.jsx";
import SiswaDashboardPage from "../page/kurikulum/dashboard/SiswaDashboardPage.jsx";

const KesiswaanRoutes = () => {
    return (
        <>
            <Route
                path="/kesiswaan/dashboard-kesiswaan"
                element={<Authorize menu="dashboard_guru_bk_read"><DashboardGuruBkPage /></Authorize>}
            />
            <Route
                path="/kesiswaan/kategori-prestasi"
                element={<Authorize menu="kategori_prestasi_read"><KategoriPrestasiPage /></Authorize>}
            />
            <Route
                path="/kesiswaan/kategori-pelanggaran"
                element={<Authorize menu="kategori_pelanggaran_read"><KategoriPelanggaranPage /></Authorize>}
            />
            <Route
                path="/kesiswaan/referensi-prestasi"
                element={<Authorize menu="referensi_prestasi_read"><ReferensiPrestasiPage /></Authorize>}
            />
            <Route
                path="/kesiswaan/referensi-pelanggaran"
                element={<Authorize menu="referensi_pelanggaran_read"><ReferensiPelanggaranPage /></Authorize>}
            />
            <Route
                path="/kesiswaan/prestasi-siswa"
                element={<Authorize menu="prestasi_siswa_read"><PrestasiSiswaPage /></Authorize>}
            />
            <Route
                path="/kesiswaan/pelanggaran-siswa"
                element={<Authorize menu="pelanggaran_siswa_read"><PelanggaranSiswaPage /></Authorize>}
            />
            <Route
                path="/kesiswaan/rekomendasi-pulang"
                element={<Authorize menu="rekomendasi_pulang_read"><RekomendasiPulangPage /></Authorize>}
            />
            <Route
                path="/kesiswaan/rekap-poin-siswa"
                element={<Authorize menu="rekap_poin_siswa_read"><RekapPoinSiswaPage /></Authorize>}
            />
            <Route
                path="/kesiswaan/surat-peringatan-siswa"
                element={<Authorize menu="surat_peringatan_siswa_read"><SuratPeringatanSiswaPage /></Authorize>}
            />
            <Route path="/kesiswaan/dashboard-ppdb" element={<Authorize menu="dashboard_ppdb_read"><DashboardPpdbPage /></Authorize>} />
            <Route path="/kesiswaan/jalur-pendaftaran" element={<Authorize menu="jalur_pendaftaran_read"><JalurPendaftaranPage /></Authorize>} />
            <Route path="/kesiswaan/data-calon-siswa" element={<Authorize menu="data_calon_siswa_read"><DataCalonSiswaPage /></Authorize>} />
            <Route path="/kesiswaan/verifikasi-pembayaran" element={<Authorize menu="verifikasi_pembayaran_read"><VerifikasiCalonSiswaPage type="pembayaran" /></Authorize>} />
            <Route path="/kesiswaan/verifikasi-dokumen" element={<Authorize menu="verifikasi_dokumen_read"><VerifikasiCalonSiswaPage type="dokumen" /></Authorize>} />
            <Route path="/kesiswaan/tambah-jadwal-wawancara" element={<Authorize menu="jadwal_wawancara_create"><TambahJadwalWawancaraPage /></Authorize>} />
            <Route path="/kesiswaan/jadwal-wawancara" element={<Authorize menu="jadwal_wawancara_read"><JadwalWawancaraPage /></Authorize>} />
            <Route path="/kesiswaan/penerimaan-calon-siswa" element={<Authorize menu="penerimaan_calon_siswa_read"><PenerimaanCalonSiswaPage /></Authorize>} />
            <Route path="/kesiswaan/dashboard-wawancara" element={<Authorize menu="dashboard_wawancara_read"><DashboardWawancaraPage /></Authorize>} />
            <Route path="/kesiswaan/data-calon-wawancara" element={<Authorize menu="data_calon_wawancara_read"><DataCalonWawancaraPage /></Authorize>} />
            <Route path="/kesiswaan/dashboard-tracer" element={<Authorize menu="dashboard_tracer_read"><DashboardTracerPage /></Authorize>} />
            <Route path="/kesiswaan/data-alumni" element={<Authorize menu="data_alumni_read"><DataAlumniPage /></Authorize>} />
        </>
    );
};

export default KesiswaanRoutes;

export const SiswaRoutes = () => {
    return (
        <>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<SiswaDashboardPage />} />
            <Route path="profile" element={<SiswaProfilePage />} />
            <Route path="poin-prestasi" element={<SiswaPoinPrestasiPage />} />
            <Route path="poin-pelanggaran" element={<SiswaPoinPelanggaranPage />} />
            <Route path="jadwal-pelajaran" element={<SiswaJadwalPelajaranPage />} />
            <Route path="tagihan" element={<HalamanTagihanSiswa />} />
            <Route path="booking-buku" element={<BookingBukuSiswa />} />
            <Route path="pengajuan-mitra" element={<MitraPKLPage />} />
            <Route path="pendaf-pkl" element={<PendafPKLPage />} />
            <Route path="laporan-pkl" element={<PengumpulanLaporanPKLPage />} />
            <Route path="presensi" element={<PresensiPage />} />
            <Route path="lesson-plan" element={<LessonPlanPage />} />
            <Route path="rekap-lesson-plan" element={<RekapLessonPlanPage />} />
        </>
    );
};

export const AlumniRoutes = () => {
    return (
        <>
            <Route index element={<Navigate to="profile" replace />} />
            <Route path="profile" element={<AlumniProfilePage />} />
            <Route path="dashboard" element={<AlumniDashboardPage />} />
            <Route path="tracer-study" element={<AlumniTracerStudyPage />} />
        </>
    );
};

export const CalonSiswaRoutes = () => {
    return (
        <>
            <Route index element={<Navigate to="profile" replace />} />
            <Route path="profile" element={<CalonSiswaProfilePage />} />
            <Route path="dashboard" element={<CalonSiswaDashboardPage />} />
            <Route path="pendaftaran" element={<CalonSiswaPendaftaranPage />} />
            <Route path="pembayaran" element={<CalonSiswaPembayaranPage />} />
            <Route path="jadwal-wawancara" element={<CalonSiswaJadwalWawancaraPage />} />
        </>
    );
};
