import React from 'react';
import { Route } from 'react-router';
import Authorize from '../helper/Authorize.jsx';

// Keuangan Pages
import HalamanDashboardRKT from '../page/keuangan/dashboard/HalamanDashboardRKT.jsx';
import HalamanDashboardKondisiKeuangan from '../page/keuangan/dashboard/HalamanDashboardKondisiKeuangan.jsx';
import HalamanTahunAnggaran from '../page/keuangan/tahun-anggaran/HalamanTahunAnggaran.jsx';
import HalamanTahunAkademik from '../page/keuangan/tahun-akademik/HalamanTahunAkademik.jsx';
import HalamanCOA from "../page/keuangan/coa/HalamanCOA.jsx";
import HalamanJenisTarif from '../page/keuangan/jenis-tarif/HalamanJenisTarif.jsx';
import HalamanJenisPembayaran from '../page/keuangan/jenis-pembayaran/HalamanJenisPembayaran.jsx';
import HalamanJenisTagihan from '../page/keuangan/jenis-tagihan/HalamanJenisTagihan.jsx';
import HalamanRKA from '../page/keuangan/rka/HalamanRKA.jsx';
import HalamanKegiatan from '../page/keuangan/kegiatan/HalamanKegiatan.jsx';
import HalamanRKT from '../page/keuangan/rkt/HalamanRKT.jsx';
import HalamanSumberDana from '../page/keuangan/sumber-dana/HalamanSumberDana.jsx';
import HalamanRefPenerimaan from '../page/keuangan/ref-penerimaan/HalamanRefPenerimaan.jsx';
import HalamanMencatatPenerimaan from '../page/keuangan/penerimaan/HalamanMencatatPenerimaan.jsx';
import HalamanRefPM from '../page/keuangan/ref-pm/HalamanRefPM.jsx';
import HalamanDataTarif from '../page/keuangan/tarif/HalamanDataTarif.jsx';
import HalamanTagihanSiswa from '../page/keuangan/tagihan/HalamanTagihanSiswa.jsx';
import HalamanMengelolaTagihan from '../page/keuangan/tagihan/HalamanMengelolaTagihan.jsx';
import HalamanEvaluasiRKT from '../page/keuangan/rkt/HalamanEvaluasiRKT.jsx';
import HalamanInventaris from '../page/keuangan/inventaris/HalamanInventaris.jsx';
import HalamanFPD from '../page/keuangan/fpd/HalamanFPD.jsx';
import HalamanVerifikasiFPD from '../page/keuangan/fpd/HalamanVerifikasiFPD.jsx';
import HalamanVerifikasiRKT from '../page/keuangan/rkt/HalamanVerifikasiRKT.jsx';
import HalamanLaporanKM from '../page/keuangan/laporan/HalamanLaporanKM.jsx';
import HalamanLaporanKK from '../page/keuangan/laporan/HalamanLaporanKK.jsx';
import HalamanLaporanRKAS from '../page/keuangan/laporan/HalamanLaporanRKAS.jsx';
import HalamanLaporanYayasan from '../page/keuangan/laporan/HalamanLaporanYayasan.jsx';
import HalamanVerifikasiEvaluasiRKT from '../page/keuangan/evaluasiRkt/HalamanVerifikasiEvaluasiRKT.jsx';
import HalamanVerifikasiPemSiswa from '../page/keuangan/tagihan/HalamanVerifikasiPemSiswa.jsx';
import HalamanLaporanKasUmum from '../page/keuangan/laporan/HalamanLaporanKasUmum.jsx';
import HalamanVerifikasiRKA from '../page/keuangan/rka/HalamanVerifikasiRKA.jsx';

const KeuanganRoutes = () => {
    return (
        <>
            {/* Dashboard */}
            <Route path="/keuangan/dashboard-rkt" element={<Authorize menu="dashboard_rkt_read"><HalamanDashboardRKT /></Authorize>} />
            <Route path="/keuangan/dashboard-keuangan" element={<Authorize menu="dashboard_keuangan_read"><HalamanDashboardKondisiKeuangan /></Authorize>} />

            {/* Perencanaan */}
            <Route path="/keuangan/tahun-anggaran" element={<Authorize menu="tahun_anggaran_read"><HalamanTahunAnggaran /></Authorize>} />
            <Route path="/keuangan/tahun-akademik" element={<Authorize menu="tahun_akademik_read"><HalamanTahunAkademik /></Authorize>} />
            <Route path="/keuangan/coa" element={<Authorize menu="coa_read"><HalamanCOA /></Authorize>} />
            <Route path="/keuangan/jenis-pembayaran" element={<Authorize menu="metode_pembayaran_read"><HalamanJenisPembayaran /></Authorize>} />
            <Route path="/keuangan/jenis-tagihan" element={<Authorize menu="jenis_tagihan_read"><HalamanJenisTagihan /></Authorize>} />
            <Route path="/keuangan/jenis-tarif" element={<Authorize menu="jenis_tarif_read"><HalamanJenisTarif /></Authorize>} />
            <Route path="/keuangan/tarif" element={<Authorize menu="tarif_read"><HalamanDataTarif /></Authorize>} />
            <Route path="/keuangan/susun-rka" element={<Authorize menu="rka_read"><HalamanRKA /></Authorize>} />
            <Route path="/keuangan/kegiatan" element={<Authorize menu="kegiatan_read"><HalamanKegiatan /></Authorize>} />
            <Route path="/keuangan/susun-rkt" element={<Authorize menu="rkt_read"><HalamanRKT /></Authorize>} />
            <Route path="/keuangan/sumber-dana" element={<Authorize menu="sumber_dana_read"><HalamanSumberDana /></Authorize>} />
            <Route path="/keuangan/fpd" element={<Authorize menu="fpd_read"><HalamanFPD /></Authorize>} />
            
            {/* Keuangan */}
            <Route path="/keuangan/bayar-tagihan" element={<HalamanTagihanSiswa />} />
            <Route path="/keuangan/bayar-tagihan-siswa" element={<Authorize menu={['tagihan_siswa_bayar', 'tagihan_siswa_create']}><HalamanTagihanSiswa /></Authorize>} />
            <Route path="/keuangan/kelola-tagihan" element={<Authorize menu="tagihan_siswa_create"><HalamanMengelolaTagihan /></Authorize>} />

            {/* Inventaris */}
            <Route path="/keuangan/inventaris" element={<Authorize menu="inventaris_read"><HalamanInventaris /></Authorize>} />

            {/* Administrasi */}
            <Route path="/keuangan/pencatatan-penerimaan" element={<Authorize menu="penerimaan_read"><HalamanMencatatPenerimaan /></Authorize>} />
            <Route path="/keuangan/ref-penerimaan" element={<Authorize menu="ref_penerimaan_read"><HalamanRefPenerimaan /></Authorize>} />
            <Route path="/keuangan/ref-penjaminan-mutu" element={<Authorize menu="ref_pm_read"><HalamanRefPM /></Authorize>} />

            {/* Verifikasi */}
            <Route path="/keuangan/verifikasi-rka" element={<Authorize menu="rka_verify"><HalamanVerifikasiRKA /></Authorize>} />
            <Route path="/keuangan/verifikasi-rkt" element={<Authorize menu="rkt_verify"><HalamanVerifikasiRKT /></Authorize>} />
            <Route path="/keuangan/verifikasi-fpd" element={<Authorize menu="fpd_verify"><HalamanVerifikasiFPD /></Authorize>} />
            <Route path="/keuangan/verifikasi-pembayaran-siswa" element={<Authorize menu="tagihan_siswa_verify"><HalamanVerifikasiPemSiswa /></Authorize>} />

            {/* Evaluasi RKT */}
            <Route path="/keuangan/evaluasi-rkt" element={<Authorize menu="evaluasi_rkt_read"><HalamanEvaluasiRKT /></Authorize>} />
            <Route path="/keuangan/verifikasi-evaluasi-rkt" element={<Authorize menu="evaluasi_rkt_verify"><HalamanVerifikasiEvaluasiRKT /></Authorize>} />

            {/* Laporan */}
            <Route path="/keuangan/laporan-km" element={<Authorize menu="laporan_km_read"><HalamanLaporanKM /></Authorize>} />
            <Route path="/keuangan/laporan-kk" element={<Authorize menu="laporan_kk_read"><HalamanLaporanKK /></Authorize>} />
            <Route path="/keuangan/laporan-rkas" element={<Authorize menu="laporan_rkas_read"><HalamanLaporanRKAS /></Authorize>} />
            <Route path="/keuangan/laporan-yayasan" element={<Authorize menu="laporan_yayasan_export"><HalamanLaporanYayasan /></Authorize>} />
            <Route path="/keuangan/laporan-kas-umum" element={<Authorize menu="laporan_kas_umum_read"><HalamanLaporanKasUmum /></Authorize>} />
        </>
    );
};

export default KeuanganRoutes;
