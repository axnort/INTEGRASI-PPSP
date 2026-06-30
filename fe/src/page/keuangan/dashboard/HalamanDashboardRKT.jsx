import React, { useState, useEffect } from 'react';
import PageContainer from '../../../components/ui/PageContainer';
import { PageRow, PageCol } from '../../../components/ui/PageLayout';

import { fetchDashboardRktSummary } from '../../../api/keuangan/dashboardRkt.api';
import { fetchTahunAnggaran } from '../../../api/keuangan/tahunAnggaran.api';
import Badge from '../../../components/ui/Badge';
import FormSelectAsync from '../../../components/ui/FormSelectAsync';
import { useNavigate } from 'react-router-dom';
import { useAlert } from '../../../hooks/useAlert';
import { 
    StatCard, ChartCard, EmptyChartState, ProgressCard, DashboardRKTSkeleton, 
    StatusRktPieChart, VerticalBarChart 
} from '../../../components/dashboard';

const formatRupiah = (angka) => {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(angka || 0);
};

const HalamanDashboardRKT = () => {
    const alert = useAlert();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [summary, setSummary] = useState({
        summary: {
            total_rkt: 0,
            rkt_terealisasi: 0,
            rkt_dievaluasi: 0,
            total_anggaran_rkt: 0,
            realisasi_anggaran: 0,
            deviasi_anggaran: 0,
            persentase_realisasi: 0,
        },
        recent_evaluasi: [],
        charts: {
            status_rkt: [],
            anggaran_unit: []
        }
    });

    const [filters, setFilters] = useState({ id_ta_anggaran: '' });
    const [taOptions, setTaOptions] = useState([]);
    const [selectedTaId, setSelectedTaId] = useState('');
    const [isInitialized, setIsInitialized] = useState(false);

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
        // Initial load to find the current TA
        fetchTahunAnggaran({ limit: 100 })
            .then(res => {
                if (res.success && res.data) {
                    setTaOptions(res.data);
                    const currentTa = res.data.find(ta => ta.is_current) || res.data[0];
                    if (currentTa) {
                        setSelectedTaId(currentTa.id);
                        setFilters({ id_ta_anggaran: currentTa.id });
                    }
                }
            })
            .catch(console.error)
            .finally(() => setIsInitialized(true));
    }, []);

    const handleTaChange = (opt) => {
        const val = opt ? opt.value : '';
        setSelectedTaId(val);
        setFilters({ id_ta_anggaran: val });
    };

    useEffect(() => {
        if (!isInitialized) return;

        const loadDashboard = async () => {
            try {
                setLoading(true);
                const res = await fetchDashboardRktSummary(filters);
                if (res.success && res.data) {
                    setSummary(res.data);
                }
            } catch (err) {
                console.error('Error fetching dashboard summary:', err);
                alert.error('Gagal memuat data Dashboard RKT.');
            } finally {
                setLoading(false);
            }
        };

        loadDashboard();
    }, [filters, isInitialized]);

    if (loading) {
        return <DashboardRKTSkeleton />;
    }

    const sum = summary.summary || summary;

    const CHART_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];



    const hasStatusRktData = summary.charts?.status_rkt?.some(d => d.value > 0);
    const hasAnggaranUnitData = summary.charts?.anggaran_unit?.some(d => d.value > 0);

    const sisaPersen = sum.total_anggaran_rkt > 0 ? ((sum.deviasi_anggaran / sum.total_anggaran_rkt) * 100).toFixed(1) : 0;
    
    let deviasiColor = '#3b82f6'; // default primary
    let deviasiTextClass = 'text-primary';
    let deviasiIcon = 'bi-info-circle-fill';
    let deviasiMsg = `Sisa Cukup Besar (${sisaPersen}%)`;

    if (sisaPersen < 0) {
        deviasiColor = '#ef4444'; // danger
        deviasiTextClass = 'text-danger';
        deviasiIcon = 'bi-exclamation-octagon-fill';
        deviasiMsg = 'Melebihi RKT (Overbudget)';
    } else if (sisaPersen >= 5 && sisaPersen <= 10) {
        deviasiColor = '#10b981'; // success
        deviasiTextClass = 'text-success';
        deviasiIcon = 'bi-check-circle-fill';
        deviasiMsg = 'Sisa Ideal (5-10%)';
    } else if (sisaPersen >= 0 && sisaPersen < 5) {
        deviasiColor = '#f59e0b'; // warning
        deviasiTextClass = 'text-warning';
        deviasiIcon = 'bi-exclamation-triangle-fill';
        deviasiMsg = 'Sisa Menipis (<5%)';
    }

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
                                    onChange={handleTaChange}
                                    placeholder="-- Semua Waktu --"
                                />
                            </div>
                        </div>
                    </div>
                </div>
                {/* Section 1: KPI Anggaran & Deviasi */}
                <h5 className="mb-3"><i className="bi bi-wallet2 me-2"></i>Realisasi Anggaran & Deviasi</h5>
                <PageRow className="align-items-stretch mb-2">
                    {/* Card: Total Pagu */}
                    <PageCol size={3}>
                        <StatCard
                            title="Total Pagu RKT"
                            value={formatRupiah(sum.total_anggaran_rkt)}
                            subtitle="Anggaran Dialokasikan"
                            subtitleIcon="bi-info-circle"
                            topBorderColor="#0d6efd"
                        />
                    </PageCol>

                    {/* Card: Realisasi FPD */}
                    <PageCol size={3}>
                        <StatCard
                            title="Realisasi FPD"
                            value={formatRupiah(sum.realisasi_anggaran)}
                            subtitle="Pencairan Disetujui"
                            subtitleIcon="bi-check2-all"
                            topBorderColor="#10b981"
                            textColorClass="text-success"
                        />
                    </PageCol>

                    {/* Card: Deviasi */}
                    <PageCol size={3}>
                        <StatCard
                            title="Deviasi (Sisa Pagu)"
                            value={formatRupiah(sum.deviasi_anggaran)}
                            subtitle={deviasiMsg}
                            subtitleIcon={deviasiIcon.replace('bi-', '')}
                            subtitleIconColorClass={deviasiTextClass}
                            topBorderColor={deviasiColor}
                            textColorClass={deviasiTextClass}
                            tooltip="Kegiatan tidak boleh melebihi anggaran dari RKT. Kurang boleh, bahkan harus menyisakan 5 - 10% dari anggaran awal."
                        />
                    </PageCol>

                    {/* Card: Persentase Realisasi */}
                    <PageCol size={3}>
                        <StatCard
                            title="Penyerapan Dana"
                            value={`${sum.persentase_realisasi}%`}
                            subtitle="Tingkat Realisasi"
                            subtitleIcon="bi-graph-up-arrow"
                            topBorderColor="#6366f1"
                            textColorClass="text-primary"
                        />
                    </PageCol>
                </PageRow>

                <ProgressCard
                    title="Progress Penyerapan Anggaran"
                    labelRight={`Terserap: ${formatRupiah(sum.realisasi_anggaran)} / ${formatRupiah(sum.total_anggaran_rkt)}`}
                    percentage={sum.persentase_realisasi}
                    colorClass={sum.persentase_realisasi > 80 ? 'bg-success' : 'bg-primary'}
                    bottomLeftLabel="Rp 0"
                    bottomCenterLabel="Deviasi anggaran menunjukkan sisa Pagu yang belum diajukan FPD."
                    bottomRightLabel={formatRupiah(sum.total_anggaran_rkt)}
                />

                {/* Section 2: Realisasi Indikator & Evaluasi Kegiatan */}
                <h5 className="mb-3"><i className="bi bi-clipboard-check me-2"></i>Realisasi Indikator & Evaluasi Kegiatan</h5>
                <PageRow className="mb-4">
                    <PageCol size={4}>
                        <StatCard
                            title="Total Program Kerja"
                            value={sum.total_rkt}
                            icon="bi-list-task"
                            textColorClass="text-primary"
                            hoverable={true}
                            onClick={() => navigate('/keuangan/susun-rkt')}
                        />
                    </PageCol>
                    <PageCol size={4}>
                        <StatCard
                            title="Terealisasi (FPD Disetujui)"
                            value={sum.rkt_terealisasi}
                            icon="bi-check-circle"
                            textColorClass="text-success"
                            hoverable={true}
                            onClick={() => navigate('/keuangan/fpd')}
                        />
                    </PageCol>
                    <PageCol size={4}>
                        <StatCard
                            title="Telah Dievaluasi (PM)"
                            value={sum.rkt_dievaluasi}
                            icon="bi-shield-check"
                            textColorClass="text-info"
                            hoverable={true}
                            onClick={() => navigate('/keuangan/evaluasi-rkt')}
                        />
                    </PageCol>
                </PageRow>
                {/* Section Charts */}
                <PageRow className="mb-4">
                    {/* Pie Chart: Status RKT */}
                    <PageCol size={4}>
                        <ChartCard title="Status Pengajuan RKT" height={250}>
                            {hasStatusRktData ? (
                                <StatusRktPieChart data={summary.charts?.status_rkt} tooltipFormatter={(value) => `${value} RKT`} />
                            ) : <EmptyChartState message="Belum ada data RKT" />}
                        </ChartCard>
                    </PageCol>

                    {/* Bar Chart: Anggaran per Unit */}
                    <PageCol size={8}>
                        <ChartCard title="Distribusi Anggaran RKT per Unit" height={250}>
                            {hasAnggaranUnitData ? (
                                <VerticalBarChart data={summary.charts?.anggaran_unit} formatRupiah={formatRupiah} />
                            ) : <EmptyChartState message="Belum ada data anggaran" />}
                        </ChartCard>
                    </PageCol>
                </PageRow>

                <div className="card shadow-sm border-0 mb-4 dash-card">
                    <div className="card-header bg-white border-bottom">
                        <h6 className="m-0 font-weight-bold text-dark">5 Evaluasi Terkini (Penjaminan Mutu)</h6>
                    </div>
                    <div className="card-body p-0">
                        <div className="table-responsive">
                            <table className="table table-hover align-middle mb-0">
                                <thead className="table-light">
                                    <tr>
                                        <th>Program Kerja</th>
                                        <th>Standar Penjaminan Mutu</th>
                                        <th>Keterangan / Deskripsi</th>
                                        <th>Tgl Evaluasi</th>
                                        <th>Status Verifikasi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {summary.recent_evaluasi && summary.recent_evaluasi.length > 0 ? (
                                        summary.recent_evaluasi.map((item) => (
                                            <tr key={item.id}>
                                                <td className="fw-medium">{item.program_kerja || '-'}</td>
                                                <td>{item.standar_pm || '-'}</td>
                                                <td>{item.deskripsi || '-'}</td>
                                                <td>{item.tanggal ? new Date(item.tanggal).toLocaleDateString('id-ID') : '-'}</td>
                                                <td>
                                                    {item.is_verified ? (
                                                        <Badge variant="success">Divalidasi ({item.validator})</Badge>
                                                    ) : (
                                                        <Badge variant="warning">Menunggu Verifikasi</Badge>
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="5" className="text-center text-muted py-4">
                                                Belum ada data evaluasi kegiatan.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

            </PageContainer>
        </>
    );
};

export default HalamanDashboardRKT;
