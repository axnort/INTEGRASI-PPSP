import React, { useState, useEffect } from 'react';
import DataTable from '../../../components/ui/DataTable';
import PageContainer from '../../../components/ui/PageContainer';
import SearchInput from '../../../components/ui/SearchInput';
import FormSelect from '../../../components/ui/FormSelect';
import { ButtonExportExcel } from '../../../components/ui/Buttons';
import { PageRow, PageCol } from '../../../components/ui/PageLayout';

import { fetchLaporanRkas, exportLaporanRkasExcel, exportLaporanRkasPdf } from '../../../api/keuangan/reporting.api';
import { fetchSumberDana } from '../../../api/keuangan/sumberDana.api';
import { fetchTahunAnggaran } from '../../../api/keuangan/tahunAnggaran.api';
import { useServerTable } from '../../../hooks';
import { useAlert } from '../../../hooks/useAlert';

const HalamanLaporanRKAS = () => {
    const alert = useAlert();
    const [data, setData] = useState([]);
    const [meta, setMeta] = useState(null);
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(false);

    // Filters
    const [idRefDana, setIdRefDana] = useState('');
    const [idTaAnggaran, setIdTaAnggaran] = useState('');

    // Dropdown data
    const [sumberDanaList, setSumberDanaList] = useState([]);
    const [taList, setTaList] = useState([]);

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
            if (idRefDana) params.id_ref_dana = idRefDana;
            if (idTaAnggaran) params.id_ta_anggaran = idTaAnggaran;
            const res = await fetchLaporanRkas(params);
            setData(res.data || []);
            setMeta(res.meta || null);
            setSummary(res.summary || null);
        } catch (err) {
            console.error('Fetch error:', err);
            alert.error('Gagal memuat data laporan RKAS.');
        } finally {
            setLoading(false);
        }
    };

    const loadDropdowns = async () => {
        try {
            const results = await Promise.allSettled([
                fetchSumberDana({ per_page: 9999 }),
                fetchTahunAnggaran({ per_page: 9999 }),
            ]);
            if (results[0].status === 'fulfilled') setSumberDanaList(results[0].value.data || []);
            if (results[1].status === 'fulfilled') setTaList(results[1].value.data || []);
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
    }, [page, sort, debouncedSearch, idRefDana, idTaAnggaran, limit]);

    // ================= FORMAT =================
    const formatRupiah = (num) => {
        if (!num && num !== 0) return '-';
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);
    };

    // ================= EXPORT =================
    const buildExportParams = () => {
        const params = {};
        if (search) params.search = search;
        if (idRefDana) params.id_ref_dana = idRefDana;
        if (idTaAnggaran) params.id_ta_anggaran = idTaAnggaran;
        return params;
    };

    const handleExportExcel = async () => {
        try {
            const res = await exportLaporanRkasExcel(buildExportParams());
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `laporan_rkas_${new Date().toISOString().slice(0, 10)}.xlsx`);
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
            const res = await exportLaporanRkasPdf(buildExportParams());
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `laporan_rkas_${new Date().toISOString().slice(0, 10)}.pdf`);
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
        { key: 'program_kerja', label: 'Program Kerja', render: (_, row) => row.PROGRAM_KERJA || '-' },
        { key: 'kegiatan', label: 'Kegiatan', render: (_, row) => row.KEGIATAN || '-' },
        { key: 'coa', label: 'COA', render: (_, row) => row.KODE_COA ? `${row.KODE_COA} - ${row.DESKRIPSI_COA || ''}` : '-' },
        { key: 'tahun_anggaran', label: 'Tahun Anggaran', render: (_, row) => row.TAHUN_ANGGARAN || '-' },
        { key: 'sumber_dana', label: 'Sumber Dana', render: (_, row) => row.SUMBER_DANA || '-' },
        { key: 'qty', label: 'Qty', render: (_, row) => row.QTY || '-' },
        { key: 'volume', label: 'Volume', render: (_, row) => row.VOLUME || '-' },
        { key: 'harga_satuan', label: 'Harga Satuan', render: (_, row) => formatRupiah(row.HARGA_SATUAN) },
        { key: 'nominal', label: 'Nominal', render: (_, row) => formatRupiah(row.NOMINAL) },
    ];

    // ================= RENDER =================
    return (
        <>
            
            <PageContainer>
                {/* Filter Section */}
                <div className="card mb-3">
                    <div className="card-header">
                        <h3 className="card-title"><i className="bi bi-funnel me-2"></i>Filter Laporan</h3>
                    </div>
                    <div className="card-body">
                        <PageRow>
                            <PageCol size={6}>
                                <FormSelect
                                    label="Sumber Dana"
                                    value={idRefDana}
                                    onChange={(e) => { setIdRefDana(e.target.value); setPage(1); }}
                                    placeholder="-- Semua Sumber Dana --"
                                    options={sumberDanaList.map(sd => ({
                                        value: sd.ID_REF_DANA,
                                        label: sd.DESKRIPSI_SUMBER_DANA || `Sumber Dana #${sd.ID_REF_DANA}`,
                                    }))}
                                />
                            </PageCol>
                            <PageCol size={6}>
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
                        </PageRow>
                    </div>
                </div>

                {/* Summary */}
                {summary && (
                    <div className="row mb-3">
                        <div className="col-md-6">
                            <div className="info-box bg-info">
                                <span className="info-box-icon"><i className="bi bi-database text-white"></i></span>
                                <div className="info-box-content">
                                    <span className="info-box-text text-white">Total Data</span>
                                    <span className="info-box-number text-white">{summary.total_data || 0}</span>
                                </div>
                            </div>
                        </div>
                        <div className="col-md-6">
                            <div className="info-box bg-success">
                                <span className="info-box-icon"><i className="bi bi-cash-stack text-white"></i></span>
                                <div className="info-box-content">
                                    <span className="info-box-text text-white">Total Nominal</span>
                                    <span className="info-box-number text-white">{formatRupiah(summary.total_nominal)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <DataTable
                    title="Laporan RKAS"
                    columns={columns}
                    data={data}
                    meta={meta}
                    sort={sort}
                    onPageChange={setPage}
                    onPageSizeChange={setLimit}
                    onSort={handleSort}
                    loading={loading}
                    emptyText="Tidak ada data laporan."
                    
                    searchActions={<SearchInput value={search} onChange={setSearch} placeholder="Cari laporan..." />}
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

export default HalamanLaporanRKAS;
