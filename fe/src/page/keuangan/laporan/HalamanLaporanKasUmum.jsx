import React, { useState, useEffect } from 'react';
import DataTable from '../../../components/ui/DataTable';
import PageContainer from '../../../components/ui/PageContainer';
import SearchInput from '../../../components/ui/SearchInput';
import FormInput from '../../../components/ui/FormInput';
import FormSelect from '../../../components/ui/FormSelect';
import { ButtonExportExcel } from '../../../components/ui/Buttons';
import { PageRow, PageCol } from '../../../components/ui/PageLayout';
import { useServerTable } from '../../../hooks';

import {
    fetchLaporanKasUmum,
    exportLaporanKasUmumExcel,
    exportLaporanKasUmumPdf,
} from '../../../api/keuangan/reporting.api';
import { fetchRkt } from '../../../api/keuangan/rkt.api';
import { useAlert } from '../../../hooks/useAlert';

const HalamanLaporanKasUmum = () => {
    const alert = useAlert();
    const [data, setData] = useState([]);
    const [meta, setMeta] = useState(null);
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(false);

    // Filters
    const [idProgramKerja, setIdProgramKerja] = useState('');
    const [tanggalMulai, setTanggalMulai] = useState('');
    const [tanggalSelesai, setTanggalSelesai] = useState('');

    // Dropdown data
    const [rktList, setRktList] = useState([]);

    const {
        page,
        setPage,
        search,
        setSearch,
        sort,
        debouncedSearch,
        handleSort,
        buildParams,
        limit,
        setLimit,
    } = useServerTable();

    // ================= LOAD DATA =================
    const loadData = async (currentPage = 1) => {
        try {
            setLoading(true);
            const params = buildParams({}, { page: currentPage });
            if (idProgramKerja) params.id_program_kerja = idProgramKerja;
            if (tanggalMulai) params.tanggal_mulai = tanggalMulai;
            if (tanggalSelesai) params.tanggal_selesai = tanggalSelesai;
            const res = await fetchLaporanKasUmum(params);
            setData(res.data || []);
            setMeta(res.meta || null);
            setSummary(res.summary || null);
        } catch (err) {
            console.error('Fetch error:', err);
            alert.error('Gagal memuat data laporan kas umum.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRkt({ per_page: 9999 })
            .then(res => setRktList(res.data || []))
            .catch(() => {});
    }, []);

    useEffect(() => {
        loadData(page);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, sort, debouncedSearch, idProgramKerja, tanggalMulai, tanggalSelesai, limit]);

    // ================= FORMAT =================
    const formatRupiah = (num) => {
        if (!num && num !== 0) return '-';
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(num);
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        return new Date(dateStr).toLocaleDateString('id-ID', {
            day: '2-digit', month: '2-digit', year: 'numeric',
        });
    };

    // ================= EXPORT =================
    const buildExportParams = () => {
        const params = {};
        if (search) params.search = search;
        if (idProgramKerja) params.id_program_kerja = idProgramKerja;
        if (tanggalMulai) params.tanggal_mulai = tanggalMulai;
        if (tanggalSelesai) params.tanggal_selesai = tanggalSelesai;
        return params;
    };

    const handleExportExcel = async () => {
        try {
            const res = await exportLaporanKasUmumExcel(buildExportParams());
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `laporan_kas_umum_${new Date().toISOString().slice(0, 10)}.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            alert.success('Berhasil mengunduh file Excel.');
        } catch {
            alert.error('Gagal mengunduh Excel.');
        }
    };

    const handleExportPdf = async () => {
        try {
            const res = await exportLaporanKasUmumPdf(buildExportParams());
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `laporan_kas_umum_${new Date().toISOString().slice(0, 10)}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            alert.success('Berhasil mengunduh file PDF.');
        } catch {
            alert.error('Gagal mengunduh PDF.');
        }
    };

    // ================= TABLE COLUMNS =================
    const columns = [
        { key: 'tanggal', label: 'Tanggal', sortable: true, render: (_, row) => formatDate(row.TGL_FPD) },
        { key: 'program_kerja', label: 'Program Kerja', render: (_, row) => row.PROGRAM_KERJA || '-' },
        {
            key: 'nominal_anggaran', label: 'Pagu Anggaran',
            render: (_, row) => <span className="text-primary fw-semibold">{formatRupiah(row.NOMINAL_ANGGARAN)}</span>,
        },
        {
            key: 'nominal', label: 'Pengeluaran (FPD)',
            sortable: true,
            render: (_, row) => <span className="text-danger fw-bold">{formatRupiah(row.NOMINAL_FPD)}</span>,
        },
        {
            key: 'sisa', label: 'Sisa Anggaran',
            render: (_, row) => <span className="text-success fw-semibold">{formatRupiah(row.NOMINAL_SISA)}</span>,
        },
        { key: 'jenis_kas', label: 'Jenis Kas', render: (_, row) => (
            <span className={`badge ${row.JENIS_KAS === 'Bank' ? 'bg-info' : 'bg-secondary'}`}>
                {row.JENIS_KAS || 'Tunai'}
            </span>
        )},
        { key: 'validator', label: 'Divalidasi Oleh', render: (_, row) => row.VALIDATOR || '-' },
    ];

    // ================= RENDER =================
    return (
        <>
            
            <PageContainer>
                {/* Saldo Real-time Summary Cards */}
                {summary && (
                    <PageRow className="align-items-stretch mb-4">
                        <PageCol size={3} className="d-flex">
                            <div className="card shadow-sm border-0 w-100 bg-success text-white">
                                <div className="card-body d-flex flex-column justify-content-center">
                                    <h6 className="text-uppercase text-white-50 mb-1" style={{ fontSize: '0.75rem' }}>
                                        Total Kas Masuk
                                    </h6>
                                    <h5 className="mb-0 text-white text-truncate" title={formatRupiah(summary.total_kas_masuk)}>
                                        {formatRupiah(summary.total_kas_masuk)}
                                    </h5>
                                    <small className="text-white-50 mt-1">
                                        Penerimaan + Pembayaran Siswa
                                    </small>
                                </div>
                            </div>
                        </PageCol>
                        <PageCol size={3} className="d-flex">
                            <div className="card shadow-sm border-0 w-100 bg-danger text-white">
                                <div className="card-body d-flex flex-column justify-content-center">
                                    <h6 className="text-uppercase text-white-50 mb-1" style={{ fontSize: '0.75rem' }}>
                                        Total Kas Keluar
                                    </h6>
                                    <h5 className="mb-0 text-white text-truncate" title={formatRupiah(summary.total_kas_keluar)}>
                                        {formatRupiah(summary.total_kas_keluar)}
                                    </h5>
                                    <small className="text-white-50 mt-1">Realisasi FPD (disetujui)</small>
                                </div>
                            </div>
                        </PageCol>
                        <PageCol size={3} className="d-flex">
                            <div className={`card shadow-sm border-0 w-100 ${summary.saldo >= 0 ? 'bg-primary' : 'bg-warning'} text-white`}>
                                <div className="card-body d-flex flex-column justify-content-center">
                                    <h6 className="text-uppercase text-white-50 mb-1" style={{ fontSize: '0.75rem' }}>
                                        Saldo Real-time
                                    </h6>
                                    <h5 className="mb-0 text-white text-truncate" title={formatRupiah(summary.saldo)}>
                                        {formatRupiah(summary.saldo)}
                                    </h5>
                                    <small className="text-white-50 mt-1">Masuk - Keluar</small>
                                </div>
                            </div>
                        </PageCol>
                        <PageCol size={3} className="d-flex">
                            <div className="card shadow-sm border-0 w-100">
                                <div className="card-body">
                                    <h6 className="text-uppercase text-muted mb-2" style={{ fontSize: '0.72rem' }}>Rincian Kas Masuk</h6>
                                    <div className="d-flex justify-content-between mb-1">
                                        <small className="text-muted">Penerimaan Umum</small>
                                        <small className="fw-semibold text-success">{formatRupiah(summary.total_kas_masuk_penerimaan)}</small>
                                    </div>
                                    <div className="d-flex justify-content-between">
                                        <small className="text-muted">Pembayaran Siswa</small>
                                        <small className="fw-semibold text-success">{formatRupiah(summary.total_kas_masuk_siswa)}</small>
                                    </div>
                                </div>
                            </div>
                        </PageCol>
                    </PageRow>
                )}

                {/* Filter Section */}
                <div className="card mb-3">
                    <div className="card-header">
                        <h3 className="card-title"><i className="bi bi-funnel me-2"></i>Filter Laporan</h3>
                    </div>
                    <div className="card-body">
                        <PageRow>
                            <PageCol size={4}>
                                <FormSelect
                                    label="Program Kerja"
                                    value={idProgramKerja}
                                    onChange={(e) => { setIdProgramKerja(e.target.value); setPage(1); }}
                                    placeholder="-- Semua Program Kerja --"
                                    options={rktList.map(r => ({
                                        value: r.ID_PROGRAM_KERJA,
                                        label: r.PROGRAM_KERJA,
                                    }))}
                                />
                            </PageCol>
                            <PageCol size={4}>
                                <FormInput
                                    label="Tanggal Mulai"
                                    type="date"
                                    value={tanggalMulai}
                                    onChange={(e) => { setTanggalMulai(e.target.value); setPage(1); }}
                                />
                            </PageCol>
                            <PageCol size={4}>
                                <FormInput
                                    label="Tanggal Selesai"
                                    type="date"
                                    value={tanggalSelesai}
                                    onChange={(e) => { setTanggalSelesai(e.target.value); setPage(1); }}
                                />
                            </PageCol>
                        </PageRow>
                    </div>
                </div>

                <DataTable
                    title="Rincian Pengeluaran (FPD Tervalidasi)"
                    columns={columns}
                    data={data}
                    meta={meta}
                    sort={sort}
                    onPageChange={setPage}
                    onPageSizeChange={setLimit}
                    onSort={handleSort}
                    loading={loading}
                    emptyText="Tidak ada data pengeluaran kas."
                    
                    searchActions={<SearchInput
                                value={search}
                                onChange={setSearch}
                                placeholder="Cari program kerja..."
                            />}
                    headerActions={
                        <>
                            <ButtonExportExcel onClick={handleExportExcel} />
                            <button
                                className="btn btn-sm btn-danger me-2"
                                onClick={handleExportPdf}
                                title="Export PDF"
                            >
                                <i className="bi bi-file-earmark-pdf me-1"></i>PDF
                            </button>
                            
                        </>
                    }
                />
            </PageContainer>
        </>
    );
};

export default HalamanLaporanKasUmum;
