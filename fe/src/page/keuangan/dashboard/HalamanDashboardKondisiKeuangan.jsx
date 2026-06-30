import React, { useState, useEffect } from 'react';
import FormSelectAsync from '../../../components/ui/FormSelectAsync';
import PageContainer from '../../../components/ui/PageContainer';
import { PageRow, PageCol } from '../../../components/ui/PageLayout';
import DataTable from '../../../components/ui/DataTable';

import { fetchDashboardKeuanganSummary, fetchDashboardKeuanganCharts } from '../../../api/keuangan/dashboardKeuangan.api';
import { fetchTahunAnggaran } from '../../../api/keuangan/tahunAnggaran.api';
import { useAlert } from '../../../hooks/useAlert';
import { 
    StatCard, ChartCard, EmptyChartState, DashboardKeuanganSkeleton, 
    CashflowAreaChart, PaymentStatusPieChart, HorizontalBarChart 
} from '../../../components/dashboard';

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
        render: (value, item) => (
            <span className={`badge bg-${item.status}-subtle text-${item.status} border border-${item.status}-subtle rounded-pill px-3`}>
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
        sortable: false
    },
    {
        key: 'nominal',
        label: 'Nominal',
        align: 'right',
        className: 'text-end pe-4',
        headerClassName: 'text-end pe-4',
        sortable: false,
        render: (value, item) => (
            <div className={`fw-bold ${item.type === 'BKK' ? 'text-danger' : 'text-success'}`}>
                {item.type === 'BKK' ? '-' : '+'}{formatRupiah(value)}
            </div>
        )
    }
];

const HalamanDashboardKondisiKeuangan = () => {
    const alert = useAlert();
    const [loading, setLoading] = useState(true);
    const [summary, setSummary] = useState({
        summary: {
            penerimaan_umum: 0,
            pengeluaran_umum: 0,
            pembayaran_siswa: 0,
            saldo_akhir: 0,
        },
        recent_transactions: [],
    });
    const [filters, setFilters] = useState({
        start_date: '',
        end_date: ''
    });
    const [chartData, setChartData] = useState({
        cashflow: [],
        expense_by_category: [],
        payment_status: [],
        tagihan_by_category: []
    });
    
    const [taOptions, setTaOptions] = useState([]);
    const [selectedTaId, setSelectedTaId] = useState('');
    const [isInitialized, setIsInitialized] = useState(false);

    const getYear = (str) => {
        const match = String(str).match(/\d{4}/);
        return match ? match[0] : new Date().getFullYear();
    };

    const loadTaOptions = async (inputValue) => {
        try {
            const res = await fetchTahunAnggaran({ search: inputValue });
            if (res.success && res.data) {
                return res.data.map(ta => ({
                    value: ta.id,
                    label: `${ta.tahun} ${ta.is_current ? '(Aktif)' : ''}`
                }));
            }
            return [];
        } catch (err) {
            console.error('Error loading TA options:', err);
            return [];
        }
    };

    useEffect(() => {
        fetchTahunAnggaran({ limit: 100 })
            .then(res => {
                if (res.success && res.data) {
                    setTaOptions(res.data);
                    const currentTa = res.data.find(ta => ta.is_current) || res.data[0];
                    if (currentTa) {
                        setSelectedTaId(currentTa.id);
                        setFilters({
                            start_date: `${getYear(currentTa.tahun)}-01-01`,
                            end_date: `${getYear(currentTa.tahun)}-12-31`
                        });
                    }
                }
            })
            .catch(console.error)
            .finally(() => setIsInitialized(true));
    }, []);

    const handleTaChange = (e) => {
        const val = e.target.value;
        setSelectedTaId(val);
        if (val) {
            const selectedTa = taOptions.find(ta => ta.id == val);
            if (selectedTa) {
                setFilters({
                    start_date: `${getYear(selectedTa.tahun)}-01-01`,
                    end_date: `${getYear(selectedTa.tahun)}-12-31`
                });
            }
        } else {
            setFilters({ start_date: '', end_date: '' });
        }
    };

    const CHART_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

    useEffect(() => {
        if (!isInitialized) return;

        const loadDashboard = async () => {
            try {
                setLoading(true);
                const [summaryRes, chartsRes] = await Promise.all([
                    fetchDashboardKeuanganSummary(filters),
                    fetchDashboardKeuanganCharts(filters)
                ]);

                if (summaryRes.success && summaryRes.data) {
                    setSummary(summaryRes.data);
                }
                if (chartsRes.success && chartsRes.data) {
                    setChartData(chartsRes.data);
                }
            } catch (err) {
                console.error('Error fetching dashboard data:', err);
                alert.error('Gagal memuat data Dashboard Keuangan.');
            } finally {
                setLoading(false);
            }
        };

        loadDashboard();
    }, [filters, isInitialized]);

    if (loading) {
        return <DashboardKeuanganSkeleton />;
    }

    const serapan = summary.serapan_anggaran;
    const pemasukan = summary.pembayaran_siswa;

    const hasCashflowData = chartData.cashflow?.some(d => d.income > 0 || d.expense > 0);
    const hasPaymentData = chartData.payment_status?.some(d => d.value > 0);
    const hasExpenseData = chartData.expense_by_category?.length > 0;
    const hasTagihanData = chartData.tagihan_by_category?.length > 0;



    return (
        <>
            
            <PageContainer>
                {/* Filter Bar */}
                <div className="card shadow-sm border-0 mb-4 dash-card">
                    <div className="card-body p-3">
                        <div className="row g-3 align-items-end">
                            <div className="col-md-12">
                                <FormSelectAsync
                                    label="Tahun Anggaran"
                                    value={selectedTaId ? { 
                                        value: selectedTaId, 
                                        label: `${taOptions.find(t => t.id == selectedTaId)?.tahun || ''} ${taOptions.find(t => t.id == selectedTaId)?.is_current ? '(Aktif)' : ''}`.trim() 
                                    } : null}
                                    loadOptions={loadTaOptions}
                                    onChange={(opt) => handleTaChange({ target: { value: opt ? opt.value : '' } })}
                                    placeholder="-- Semua Waktu --"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <PageRow className="align-items-stretch mb-2">
                    {/* BKM Card */}
                    <PageCol size={3}>
                        <StatCard 
                            title="Total BKM (Penerimaan)" 
                            value={formatRupiah(summary.summary.penerimaan_umum)} 
                            subtitle="Penerimaan Kas Umum" 
                            subtitleIcon="bi-info-circle"
                            topBorderColor="#0d6efd"
                        />
                    </PageCol>

                    {/* Tagihan Card */}
                    <PageCol size={3}>
                        <StatCard 
                            title="Total Tagihan (Siswa)" 
                            value={formatRupiah(summary.summary.pembayaran_siswa)} 
                            subtitle="Pembayaran Terverifikasi" 
                            subtitleIcon="bi-info-circle"
                            topBorderColor="#10b981"
                            textColorClass="text-success"
                        />
                    </PageCol>

                    {/* BKK Card */}
                    <PageCol size={3}>
                        <StatCard 
                            title="Total BKK (Pengeluaran)" 
                            value={formatRupiah(summary.summary.pengeluaran_umum)} 
                            subtitle="Pengeluaran Terverifikasi" 
                            subtitleIcon="bi-info-circle"
                            topBorderColor="#ef4444"
                            textColorClass="text-danger"
                        />
                    </PageCol>

                    {/* BKU/Saldo Card */}
                    <PageCol size={3}>
                        <StatCard 
                            title="Saldo BKU (Kas Akhir)" 
                            value={formatRupiah(summary.summary.saldo_akhir)} 
                            subtitle="Net Kas Tersedia" 
                            subtitleIcon="bi-info-circle"
                            topBorderColor="#6366f1"
                            textColorClass="text-primary"
                        />
                    </PageCol>
                </PageRow>

                {/* Section Visualisasi */}
                <h5 className="mb-3 mt-4"><i className="bi bi-bar-chart-line me-2"></i>Analisis & Tren Keuangan</h5>
                <PageRow className="mb-4">
                    {/* Area Chart: Cashflow Trend */}
                    <PageCol size={8}>
                        <ChartCard title="Tren Arus Kas" height={300}>
                            {hasCashflowData ? (
                                <CashflowAreaChart data={chartData.cashflow} formatRupiah={formatRupiah} />
                            ) : <EmptyChartState />}
                        </ChartCard>
                    </PageCol>

                    {/* Pie Chart: Payment Status */}
                    <PageCol size={4}>
                        <ChartCard title="Status Tagihan Siswa" height={250} subtitle={<>Proporsi tagihan <strong>Lunas</strong> vs <strong>Belum Lunas</strong> secara keseluruhan.</>}>
                            {hasPaymentData ? (
                                <PaymentStatusPieChart data={chartData.payment_status} />
                            ) : <EmptyChartState message="Belum ada tagihan untuk periode ini" />}
                        </ChartCard>
                    </PageCol>
                </PageRow>

                <PageRow className="mb-5">
                    {/* Bar Chart: Expense by Category */}
                    <PageCol size={6}>
                        <ChartCard title="Distribusi Pengeluaran (COA)" height={350}>
                            {hasExpenseData ? (
                                <HorizontalBarChart data={chartData.expense_by_category} formatRupiah={formatRupiah} />
                            ) : <EmptyChartState message="Belum ada pengeluaran untuk periode ini" />}
                        </ChartCard>
                    </PageCol>

                    {/* Bar Chart: Tagihan by Category */}
                    <PageCol size={6}>
                        <ChartCard title="Total Tagihan per Kategori" height={350}>
                            {hasTagihanData ? (
                                <HorizontalBarChart data={chartData.tagihan_by_category} formatRupiah={formatRupiah} />
                            ) : <EmptyChartState message="Belum ada data rincian tagihan untuk periode ini" />}
                        </ChartCard>
                    </PageCol>
                </PageRow>

                <h5 className="mb-3 mt-2"><i className="bi bi-clock-history me-2"></i>Arus Transaksi Terkini (BKM & BKK)</h5>
                <PageRow>
                    <PageCol size={12}>
                        <div className="mb-4">
                            <DataTable
                                columns={transactionColumns}
                                data={summary.recent_transactions || []}
                                loading={loading}
                                emptyText="Belum ada transaksi di periode ini."
                                skeletonRows={5}
                            />
                        </div>
                    </PageCol>
                </PageRow>
            </PageContainer>
        </>
    );
};

export default HalamanDashboardKondisiKeuangan;
