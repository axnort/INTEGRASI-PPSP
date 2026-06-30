import React, { useState, useEffect } from 'react';
import PageContainer from '../../../components/ui/PageContainer';
import FormSelect from '../../../components/ui/FormSelect';
import DataTable from '../../../components/ui/DataTable';
import { ButtonExportExcel } from '../../../components/ui/Buttons';
import { PageRow, PageCol } from '../../../components/ui/PageLayout';

import { fetchLaporanYayasan, exportLaporanYayasanExcel } from '../../../api/keuangan/reporting.api';
import { fetchTahunAnggaran } from '../../../api/keuangan/tahunAnggaran.api';
import { useAlert } from '../../../hooks/useAlert';

const formatRupiah = (angka) => {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(angka || 0);
};

const transactionColumns = [
    {
        key: 'type',
        label: 'Tipe',
        className: 'ps-4',
        headerClassName: 'ps-4',
        sortable: false,
        render: (value) => (
            <span className={`badge bg-${value === 'BKK' ? 'danger' : 'success'}-subtle text-${value === 'BKK' ? 'danger' : 'success'} border border-${value === 'BKK' ? 'danger' : 'success'}-subtle rounded-pill px-3`}>
                {value}
            </span>
        )
    },
    {
        key: 'label',
        label: 'Keterangan / Item',
        sortable: false,
        render: (value) => <div className="fw-bold text-dark">{value}</div>
    },
    {
        key: 'tanggal',
        label: 'Tanggal',
        sortable: true
    },
    {
        key: 'petugas',
        label: 'Petugas',
        sortable: false,
        render: (value) => <span className="text-muted">{value || '-'}</span>
    },
    {
        key: 'nominal',
        label: 'Nominal',
        align: 'right',
        className: 'text-end pe-4',
        headerClassName: 'text-end pe-4',
        sortable: true,
        render: (value, item) => (
            <div className={`fw-bold ${item.type === 'BKK' ? 'text-danger' : 'text-success'}`}>
                {item.type === 'BKK' ? '-' : '+'}{formatRupiah(value)}
            </div>
        )
    }
];

const HalamanLaporanYayasan = () => {
    const alert = useAlert();
    const [data, setData] = useState([]);
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(false);

    // Filter
    const [idTaAnggaran, setIdTaAnggaran] = useState('');

    // Dropdown data
    const [taList, setTaList] = useState([]);

    // ================= LOAD DATA =================
    const loadData = async () => {
        try {
            setLoading(true);
            const params = {};
            if (idTaAnggaran) params.id_ta_anggaran = idTaAnggaran;
            const res = await fetchLaporanYayasan(params);
            setData(res.data || []);
            setSummary(res.summary || null);
        } catch (err) {
            console.error('Fetch error:', err);
            alert.error('Gagal memuat data laporan Yayasan.');
        } finally {
            setLoading(false);
        }
    };

    const loadDropdowns = async () => {
        try {
            const res = await fetchTahunAnggaran({ per_page: 9999 });
            const list = res.data || [];
            setTaList(list);
            // Auto-select current/active tahun anggaran
            const currentTa = list.find(ta => ta.is_current) || list[0];
            if (currentTa) {
                setIdTaAnggaran(currentTa.id ?? currentTa.ID_TA_ANGGARAN);
            }
        } catch (err) {
            console.error('Load dropdowns error:', err);
        }
    };

    useEffect(() => {
        loadDropdowns();
    }, []);

    useEffect(() => {
        if (idTaAnggaran) {
            loadData();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [idTaAnggaran]);

    // ================= EXPORT =================
    const handleExportExcel = async () => {
        try {
            const params = {};
            if (idTaAnggaran) params.id_ta_anggaran = idTaAnggaran;
            const res = await exportLaporanYayasanExcel(params);
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `laporan_keuangan_yayasan_${new Date().toISOString().slice(0, 10)}.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            alert.success('Berhasil mengunduh file Excel.');
        } catch (err) {
            alert.error('Gagal mengunduh Excel.');
        }
    };

    // ================= RENDER =================
    return (
        <>
            
            <PageContainer>
                {/* Filter Bar */}
                <div className="card shadow-sm border-0 mb-4" style={{ borderRadius: '15px' }}>
                    <div className="card-body p-3">
                        <div className="row g-3 align-items-end">
                            <div className="col-md-12">
                                <FormSelect
                                    label="Tahun Anggaran"
                                    value={idTaAnggaran}
                                    onChange={(e) => setIdTaAnggaran(e.target.value)}
                                    placeholder="-- Pilih Tahun Anggaran --"
                                    options={taList.map(ta => ({
                                        value: ta.id ?? ta.ID_TA_ANGGARAN,
                                        label: `${ta.tahun ?? ta.DESKRIPSI_TAHUN_ANGGARAN} ${ta.is_current ? '(Aktif)' : ''}`.trim(),
                                    }))}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Summary Metric Cards */}
                {summary && (
                    <PageRow className="align-items-stretch mb-2">
                        {/* Total Masuk (BKM) */}
                        <PageCol size={3}>
                            <div className="card shadow-sm border-0 mb-4 h-100" style={{ borderRadius: '15px', borderTop: '4px solid #10b981' }}>
                                <div className="card-body p-4">
                                    <div className="text-muted small fw-bold text-uppercase mb-2">
                                        <i className="bi bi-arrow-down-circle me-1"></i>Total Masuk (BKM)
                                    </div>
                                    <div className="h4 fw-bold text-success mb-0">{formatRupiah(summary.total_masuk)}</div>
                                    <div className="mt-2 small text-muted"><i className="bi bi-info-circle me-1"></i>Total Penerimaan Kas</div>
                                </div>
                            </div>
                        </PageCol>

                        {/* Total Keluar (BKK) */}
                        <PageCol size={3}>
                            <div className="card shadow-sm border-0 mb-4 h-100" style={{ borderRadius: '15px', borderTop: '4px solid #ef4444' }}>
                                <div className="card-body p-4">
                                    <div className="text-muted small fw-bold text-uppercase mb-2">
                                        <i className="bi bi-arrow-up-circle me-1"></i>Total Keluar (BKK)
                                    </div>
                                    <div className="h4 fw-bold text-danger mb-0">{formatRupiah(summary.total_keluar)}</div>
                                    <div className="mt-2 small text-muted"><i className="bi bi-info-circle me-1"></i>Total Pengeluaran Kas</div>
                                </div>
                            </div>
                        </PageCol>

                        {/* Saldo */}
                        <PageCol size={3}>
                            <div className="card shadow-sm border-0 mb-4 h-100" style={{ borderRadius: '15px', borderTop: '4px solid #6366f1' }}>
                                <div className="card-body p-4">
                                    <div className="text-muted small fw-bold text-uppercase mb-2">
                                        <i className="bi bi-wallet2 me-1"></i>Saldo Akhir
                                    </div>
                                    <div className="h4 fw-bold mb-0" style={{ color: '#6366f1' }}>{formatRupiah(summary.saldo)}</div>
                                    <div className="mt-2 small text-muted"><i className="bi bi-info-circle me-1"></i>Masuk - Keluar</div>
                                </div>
                            </div>
                        </PageCol>

                        {/* Total Transaksi */}
                        <PageCol size={3}>
                            <div className="card shadow-sm border-0 mb-4 h-100" style={{ borderRadius: '15px', borderTop: '4px solid #0d6efd' }}>
                                <div className="card-body p-4">
                                    <div className="text-muted small fw-bold text-uppercase mb-2">
                                        <i className="bi bi-receipt me-1"></i>Total Transaksi
                                    </div>
                                    <div className="h4 fw-bold text-primary mb-0">{summary.total_transaksi}</div>
                                    <div className="mt-2 small text-muted"><i className="bi bi-info-circle me-1"></i>Jumlah BKM + BKK</div>
                                </div>
                            </div>
                        </PageCol>
                    </PageRow>
                )}

                {/* Transaction Table */}
                <h5 className="mb-3 mt-2"><i className="bi bi-clock-history me-2"></i>Arus Transaksi Keuangan (BKM & BKK)</h5>
                <PageRow>
                    <PageCol size={12}>
                        <div className="mb-4">
                            <DataTable
                                columns={transactionColumns}
                                data={data}
                                loading={loading}
                                emptyText="Belum ada transaksi di periode ini."
                                skeletonRows={8}
                                headerActions={
                                    <ButtonExportExcel onClick={handleExportExcel} />
                                }
                            />
                        </div>
                    </PageCol>
                </PageRow>
            </PageContainer>
        </>
    );
};

export default HalamanLaporanYayasan;
