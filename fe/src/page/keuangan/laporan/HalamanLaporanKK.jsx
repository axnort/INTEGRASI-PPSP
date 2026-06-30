import React, { useState, useEffect } from 'react';
import DataTable from '../../../components/ui/DataTable';
import PageContainer from '../../../components/ui/PageContainer';
import SearchInput from '../../../components/ui/SearchInput';
import FormInput from '../../../components/ui/FormInput';
import FormSelect from '../../../components/ui/FormSelect';
import { ButtonExportExcel } from '../../../components/ui/Buttons';
import { PageRow, PageCol } from '../../../components/ui/PageLayout';

import { fetchLaporanKk, exportLaporanKkExcel, exportLaporanKkPdf } from '../../../api/keuangan/reporting.api';
import { fetchTahunAnggaran } from '../../../api/keuangan/tahunAnggaran.api';
import { fetchRkt } from '../../../api/keuangan/rkt.api';
import { useServerTable } from '../../../hooks';
import { useAlert } from '../../../hooks/useAlert';

const formatRupiah = (num) => {
    if (!num && num !== 0) return '-';
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);
};

const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const HalamanLaporanKK = () => {
    const alert = useAlert();
    const [data, setData] = useState([]);
    const [meta, setMeta] = useState(null);
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(false);

    // Filters
    const [idProgramKerja, setIdProgramKerja] = useState('');
    const [idTaAnggaran, setIdTaAnggaran] = useState('');
    const [tanggalMulai, setTanggalMulai] = useState('');
    const [tanggalSelesai, setTanggalSelesai] = useState('');

    // Dropdown data
    const [taList, setTaList] = useState([]);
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
            if (idTaAnggaran) params.id_ta_anggaran = idTaAnggaran;
            if (tanggalMulai) params.tanggal_mulai = tanggalMulai;
            if (tanggalSelesai) params.tanggal_selesai = tanggalSelesai;
            const res = await fetchLaporanKk(params);
            setData(res.data || []);
            setMeta(res.meta || null);
            setSummary(res.summary || null);
        } catch (err) {
            console.error('Fetch error:', err);
            alert.error('Gagal memuat data laporan KK.');
        } finally {
            setLoading(false);
        }
    };

    const loadDropdowns = async () => {
        try {
            const results = await Promise.allSettled([
                fetchTahunAnggaran({ per_page: 9999 }),
                fetchRkt({ per_page: 9999 }),
            ]);
            if (results[0].status === 'fulfilled') setTaList(results[0].value.data || []);
            if (results[1].status === 'fulfilled') setRktList(results[1].value.data || []);
        } catch (err) {
            console.error('Load dropdowns error:', err);
        }
    };

    useEffect(() => {
        loadDropdowns();
    }, []);

    useEffect(() => {
        loadData(page);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, sort, debouncedSearch, idProgramKerja, idTaAnggaran, tanggalMulai, tanggalSelesai, limit]);

    // ================= EXPORT =================
    const buildExportParams = () => {
        const params = {};
        if (search) params.search = search;
        if (idProgramKerja) params.id_program_kerja = idProgramKerja;
        if (idTaAnggaran) params.id_ta_anggaran = idTaAnggaran;
        if (tanggalMulai) params.tanggal_mulai = tanggalMulai;
        if (tanggalSelesai) params.tanggal_selesai = tanggalSelesai;
        return params;
    };

    const handleExportExcel = async () => {
        try {
            const res = await exportLaporanKkExcel(buildExportParams());
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `laporan_pengeluaran_kk_${new Date().toISOString().slice(0, 10)}.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            alert.success('Berhasil mengunduh file Excel.');
        } catch (err) {
            alert.error('Gagal mengunduh Excel.');
        }
    };

    const handleExportPdf = async () => {
        try {
            const res = await exportLaporanKkPdf(buildExportParams());
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `laporan_pengeluaran_kk_${new Date().toISOString().slice(0, 10)}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            alert.success('Berhasil mengunduh file PDF.');
        } catch (err) {
            alert.error('Gagal mengunduh PDF.');
        }
    };

    // ================= TABLE COLUMNS =================
    const columns = [
        { key: 'tanggal', label: 'Tanggal', render: (_, row) => formatDate(row.TGL_FPD) },
        { key: 'program_kerja', label: 'Program Kerja', render: (_, row) => row.PROGRAM_KERJA || '-' },
        { key: 'tahun_anggaran', label: 'Tahun Anggaran', render: (_, row) => row.TAHUN_ANGGARAN || '-' },
        {
            key: 'nominal_fpd', label: 'Nominal Pengeluaran', align: 'right',
            className: 'text-end', headerClassName: 'text-end',
            render: (_, row) => (
                <span className="fw-bold text-danger">{formatRupiah(row.NOMINAL_FPD)}</span>
            ),
            sortValue: (row) => row.NOMINAL_FPD,
        },
        {
            key: 'nominal_anggaran', label: 'Anggaran', align: 'right',
            className: 'text-end', headerClassName: 'text-end',
            render: (_, row) => formatRupiah(row.NOMINAL_ANGGARAN),
        },
        {
            key: 'nominal_sisa', label: 'Sisa', align: 'right',
            className: 'text-end', headerClassName: 'text-end',
            render: (_, row) => formatRupiah(row.NOMINAL_SISA),
        },
        { key: 'validator', label: 'Validator', render: (_, row) => row.NAMA_VALIDATOR || '-' },
        {
            key: 'status', label: 'Status', align: 'center',
            render: (_, row) => {
                const statusColors = {
                    'Disetujui': 'success',
                    'Di Acc Waka': 'info',
                    'Di Acc Bendahara': 'primary',
                    'Dicairkan': 'warning',
                    'Diajukan': 'secondary',
                    'Draft': 'light',
                };
                const color = statusColors[row.STATUS] || 'secondary';
                return (
                    <span className={`badge bg-${color}-subtle text-${color} border border-${color}-subtle rounded-pill px-2`}>
                        {row.STATUS || '-'}
                    </span>
                );
            }
        },
    ];

    // ================= RENDER =================
    return (
        <>
            
            <PageContainer>
                {/* Filter Section */}
                <div className="card shadow-sm border-0 mb-4" style={{ borderRadius: '15px' }}>
                    <div className="card-header bg-white border-bottom-0 py-3 px-4">
                        <h5 className="card-title m-0 fw-bold"><i className="bi bi-funnel me-2"></i>Filter Laporan</h5>
                    </div>
                    <div className="card-body pt-0 px-4 pb-4">
                        <PageRow>
                            <PageCol size={3}>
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
                            <PageCol size={3}>
                                <FormSelect
                                    label="Tahun Anggaran"
                                    value={idTaAnggaran}
                                    onChange={(e) => { setIdTaAnggaran(e.target.value); setPage(1); }}
                                    placeholder="-- Semua Tahun Anggaran --"
                                    options={taList.map(ta => ({
                                        value: ta.id,
                                        label: ta.tahun,
                                    }))}
                                />
                            </PageCol>
                            <PageCol size={3}>
                                <FormInput
                                    label="Tanggal Mulai"
                                    type="date"
                                    value={tanggalMulai}
                                    onChange={(e) => { setTanggalMulai(e.target.value); setPage(1); }}
                                />
                            </PageCol>
                            <PageCol size={3}>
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

                {/* Summary Metric Cards */}
                {summary && (
                    <PageRow className="align-items-stretch mb-2">
                        <PageCol size={6}>
                            <div className="card shadow-sm border-0 mb-4 h-100" style={{ borderRadius: '15px', borderTop: '4px solid #ef4444' }}>
                                <div className="card-body p-4">
                                    <div className="text-muted small fw-bold text-uppercase mb-2">
                                        <i className="bi bi-arrow-up-circle me-1"></i>Total Pengeluaran
                                    </div>
                                    <div className="h4 fw-bold text-danger mb-0">{formatRupiah(summary.total_nominal)}</div>
                                    <div className="mt-2 small text-muted"><i className="bi bi-info-circle me-1"></i>Total BKK terverifikasi</div>
                                </div>
                            </div>
                        </PageCol>
                        <PageCol size={6}>
                            <div className="card shadow-sm border-0 mb-4 h-100" style={{ borderRadius: '15px', borderTop: '4px solid #0d6efd' }}>
                                <div className="card-body p-4">
                                    <div className="text-muted small fw-bold text-uppercase mb-2">
                                        <i className="bi bi-receipt me-1"></i>Total Data
                                    </div>
                                    <div className="h4 fw-bold text-primary mb-0">{summary.total_data || 0}</div>
                                    <div className="mt-2 small text-muted"><i className="bi bi-info-circle me-1"></i>Jumlah transaksi pengeluaran</div>
                                </div>
                            </div>
                        </PageCol>
                    </PageRow>
                )}

                <DataTable
                    title="Laporan Pengeluaran (Kas Keluar)"
                    columns={columns}
                    data={data}
                    meta={meta}
                    sort={sort}
                    onPageChange={setPage}
                    onPageSizeChange={setLimit}
                    onSort={handleSort}
                    loading={loading}
                    emptyText="Tidak ada data pengeluaran."
                    
                    searchActions={<SearchInput value={search} onChange={setSearch} placeholder="Cari program kerja..." />}
                    headerActions={
                        <>
                            <ButtonExportExcel onClick={handleExportExcel} />
                            <button className="btn btn-sm btn-danger me-2" onClick={handleExportPdf} title="Export PDF">
                                <i className="bi bi-file-earmark-pdf me-1"></i>PDF
                            </button>
                            
                        </>
                    }
                />
            </PageContainer>
        </>
    );
};

export default HalamanLaporanKK;
