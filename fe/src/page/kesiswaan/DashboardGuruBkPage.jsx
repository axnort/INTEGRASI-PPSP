import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router";
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Line,
    LineChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import DataTable from "../../components/ui/DataTable.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import { getDashboardKesiswaan } from "../../api/kesiswaan/dashboard-api.js";

const numberFormatter = new Intl.NumberFormat("id-ID");

const COLORS = {
    primary: "#265f9c",
    success: "#2e7d32",
    warning: "#eda60f",
    danger: "#c62828",
    grid: "#d7dee8",
    text: "#585858",
};

const RISK_COLORS = {
    "SP I": COLORS.primary,
    "SP II": COLORS.warning,
    "SP III": COLORS.danger,
};

const formatNumber = (value) => numberFormatter.format(Number(value || 0));

const asOptions = (items = [], defaultOption) => [
    defaultOption,
    ...items.map((item) => ({
        value: item.value,
        label: item.label,
    })),
];

const riskBadgeClass = (tone) => {
    if (tone === "danger") return "badge text-bg-danger";
    if (tone === "warning") return "badge text-bg-warning";
    if (tone === "attention") return "badge text-bg-primary";
    return "badge text-bg-success";
};

const DashboardTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;

    return (
        <div className="bg-white border rounded shadow-sm px-3 py-2" style={{ fontSize: "13px" }}>
            {label && <div className="fw-semibold mb-1">{label}</div>}
            {payload.map((item) => (
                <div key={`${item.dataKey}-${item.name}`} style={{ color: item.color }}>
                    {item.name}: {formatNumber(item.value)}
                </div>
            ))}
        </div>
    );
};

const MetricIcon = ({ type }) => {
    const paths = {
        users: "M17 20h5v-2a4 4 0 00-4-4h-1M9 20H4v-2a4 4 0 014-4h1m8-4a4 4 0 11-8 0 4 4 0 018 0zm-8 0a4 4 0 11-8 0 4 4 0 018 0z",
        trophy: "M8 21h8m-4-4v4m7-17h2v2a5 5 0 01-5 5M5 4H3v2a5 5 0 005 5m0-7h8v5a4 4 0 01-8 0V4z",
        award: "M12 15a6 6 0 100-12 6 6 0 000 12zm-3 0l-1 6 4-2 4 2-1-6",
        warning: "M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z",
        shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
    };

    return (
        <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d={paths[type]} />
        </svg>
    );
};

const MetricCard = ({ label, value, helper, tone = "primary", icon = "users" }) => {
    const toneColor = {
        primary: COLORS.primary,
        success: COLORS.success,
        warning: COLORS.warning,
        danger: COLORS.danger,
        neutral: "#111827",
    }[tone];
    const iconBg = {
        primary: "#eef6ff",
        success: "#edf9f0",
        warning: "#fff7e6",
        danger: "#fff0f0",
        neutral: "#f1f5f9",
    }[tone];

    return (
        <div className="card shadow-sm border-0 h-100" style={{ borderRadius: "8px" }}>
            <div className="card-body">
                <div className="d-flex align-items-start justify-content-between gap-2">
                    <div className="text-muted small fw-semibold">{label}</div>
                    <div
                        className="d-flex align-items-center justify-content-center flex-shrink-0"
                        style={{
                            width: "38px",
                            height: "38px",
                            borderRadius: "8px",
                            backgroundColor: iconBg,
                            color: toneColor,
                        }}
                    >
                        <MetricIcon type={icon} />
                    </div>
                </div>
                <div className="fw-bold mt-2" style={{ fontSize: "24px", lineHeight: 1.15, color: toneColor }}>
                    {formatNumber(value)}
                </div>
                <div className="text-muted small mt-2 lh-sm">{helper}</div>
            </div>
        </div>
    );
};

const ChartCard = ({ title, subtitle, children }) => (
    <div className="card shadow-sm border-0 h-100" style={{ borderRadius: "8px" }}>
        <div className="card-body">
            <h5 className="fw-bold mb-1">{title}</h5>
            {subtitle && <p className="text-muted small mb-3">{subtitle}</p>}
            {children}
        </div>
    </div>
);

const EmptyChart = ({ loading }) => (
    <div className="d-flex align-items-center justify-content-center bg-light rounded text-muted" style={{ height: "100%", minHeight: "180px" }}>
        {loading ? "Memuat data..." : "Tidak ada data"}
    </div>
);

const DashboardGuruBkPage = () => {
    const { user, loading } = useAuth();
    const alert = useAlert();

    const [dashboard, setDashboard] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [semester, setSemester] = useState("all");
    const [jurusan, setJurusan] = useState("all");
    const [kodeKelas, setKodeKelas] = useState("all");
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);

    const params = useMemo(() => ({
        semester: semester === "all" ? "" : semester,
        jurusan,
        kode_kelas: kodeKelas,
        page,
        per_page: perPage,
    }), [semester, jurusan, kodeKelas, page, perPage]);

    const fetchDashboard = useCallback(async () => {
        setIsLoading(true);

        try {
            const response = await getDashboardKesiswaan(params);
            setDashboard(response);
        } catch (error) {
            alert.error(error.message || "Gagal memuat dashboard kesiswaan.");
        } finally {
            setIsLoading(false);
        }
    }, [alert, params]);

    useEffect(() => {
        if (user) {
            fetchDashboard();
        }
    }, [fetchDashboard, user]);

    if (loading) return <div>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    const ringkasan = dashboard?.ringkasan || {};
    const siswa = dashboard?.siswa || {};
    const siswaRows = siswa.data || [];
    const filterScope = semester === "all" ? "semua semester" : "semester terpilih";
    const semesterOptions = asOptions(dashboard?.list_semester, { value: "all", label: "Semua semester" });
    const jurusanOptions = asOptions(dashboard?.list_jurusan, { value: "all", label: "Semua jurusan" });
    const kelasOptions = asOptions(dashboard?.list_kelas, { value: "all", label: "Semua kelas" });

    const jurusanChartData = (dashboard?.distribusi_jurusan || []).map((item) => ({
        name: item.label,
        prestasi: Number(item.prestasi || 0),
        pelanggaran: Number(item.pelanggaran || 0),
    }));

    const riskChartData = (dashboard?.populasi_risiko || []).map((item) => ({
        name: item.label,
        total: Number(item.total || 0),
        fill: RISK_COLORS[item.label] || COLORS.primary,
    }));

    const trendData = dashboard?.tren_statistik || [];
    const topPelanggaran = dashboard?.pareto_pelanggaran || [];
    const topPrestasi = dashboard?.pareto_prestasi || [];

    const tableMeta = {
        current_page: siswa.current_page || page,
        per_page: siswa.per_page || perPage,
        last_page: siswa.last_page || 1,
        total: siswa.total || 0,
    };

    const getRowNumber = (index) => ((tableMeta.current_page - 1) * tableMeta.per_page) + index + 1;

    const siswaColumns = [
        {
            key: "row_number",
            label: "#",
            align: "center",
            sortable: false,
            render: (_, __, index) => getRowNumber(index),
        },
        {
            key: "NAMA_SISWA_TETAP",
            label: "Nama Siswa",
            render: (value, row) => (
                <div>
                    <div className="fw-semibold">{value}</div>
                    <div className="text-muted small">{row.NISN_SISWA || "-"}</div>
                </div>
            ),
        },
        {
            key: "kelas",
            label: "Kelas",
            align: "center",
            sortValue: (row) => row.kelas?.KODE_KELAS || "",
            render: (value) => value?.KODE_KELAS || "-",
        },
        {
            key: "JURUSAN",
            label: "Program Keahlian",
            render: (value) => value || "-",
        },
        {
            key: "total_poin_prestasi",
            label: "Poin Prestasi",
            align: "center",
            render: (value) => <span className="badge text-bg-success">{formatNumber(value)}</span>,
        },
        {
            key: "total_poin_pelanggaran",
            label: "Poin Pelanggaran",
            align: "center",
            render: (value) => <span className="badge text-bg-danger">{formatNumber(value)}</span>,
        },
        {
            key: "status",
            label: "Status",
            align: "center",
            sortValue: (row) => row.status?.label || "Aman",
            render: (value) => (
                <span className={riskBadgeClass(value?.tone)}>
                    {value?.label || "Aman"}
                </span>
            ),
        },
    ];

    return (
        <div className="d-flex flex-column gap-3">
            <style>{`
                .guru-bk-filter-grid {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    gap: 1rem;
                    align-items: end;
                }

                .guru-bk-chart-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 1rem;
                    align-items: stretch;
                }

                .guru-bk-filter-grid > *,
                .guru-bk-chart-grid > * {
                    min-width: 0;
                }

                @media (max-width: 991.98px) {
                    .guru-bk-filter-grid,
                    .guru-bk-chart-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }
                }

                @media (max-width: 575.98px) {
                    .guru-bk-filter-grid,
                    .guru-bk-chart-grid {
                        grid-template-columns: 1fr;
                    }
                }
            `}</style>
            <div className="card shadow-sm border-0" style={{ borderRadius: "8px" }}>
                <div className="card-body">
                    <div className="guru-bk-filter-grid">
                        <div>
                            <FormSelect
                                label="Semester"
                                value={semester}
                                options={semesterOptions}
                                placeholder={null}
                                wrapperClassName="mb-0"
                                onChange={(event) => {
                                    setSemester(event.target.value);
                                    setPage(1);
                                }}
                            />
                        </div>
                        <div>
                            <FormSelect
                                label="Jurusan"
                                value={jurusan}
                                options={jurusanOptions}
                                placeholder={null}
                                wrapperClassName="mb-0"
                                onChange={(event) => {
                                    setJurusan(event.target.value);
                                    setPage(1);
                                }}
                            />
                        </div>
                        <div>
                            <FormSelect
                                label="Kelas"
                                value={kodeKelas}
                                options={kelasOptions}
                                placeholder={null}
                                wrapperClassName="mb-0"
                                onChange={(event) => {
                                    setKodeKelas(event.target.value);
                                    setPage(1);
                                }}
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className="row g-2">
                <div className="col-12 col-md-6 col-xl">
                    <MetricCard label="Total Siswa" value={ringkasan.total_siswa} helper="Siswa aktif" tone="neutral" icon="users" />
                </div>
                <div className="col-12 col-md-6 col-xl">
                    <MetricCard label="Siswa Berprestasi" value={ringkasan.total_siswa_dengan_prestasi} helper={`${formatNumber(ringkasan.total_data_prestasi)} catatan, ${filterScope}`} tone="success" icon="trophy" />
                </div>
                <div className="col-12 col-md-6 col-xl">
                    <MetricCard label="Poin Prestasi" value={ringkasan.total_poin_prestasi} helper={`Akumulasi ${filterScope}`} tone="primary" icon="award" />
                </div>
                <div className="col-12 col-md-6 col-xl">
                    <MetricCard label="Siswa Pelanggaran" value={ringkasan.total_siswa_dengan_pelanggaran} helper={`${formatNumber(ringkasan.total_data_pelanggaran)} catatan, ${filterScope}`} tone="warning" icon="warning" />
                </div>
                <div className="col-12 col-md-6 col-xl">
                    <MetricCard label="Poin Pelanggaran" value={ringkasan.total_poin_pelanggaran} helper={`Akumulasi ${filterScope}`} tone="danger" icon="shield" />
                </div>
            </div>

            <div className="guru-bk-chart-grid">
                <div>
                    <ChartCard title="Poin per Jurusan" subtitle={`Perbandingan poin prestasi dan pelanggaran ${filterScope}.`}>
                        <div style={{ height: "320px" }}>
                            {isLoading ? (
                                <EmptyChart loading />
                            ) : jurusanChartData.length ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={jurusanChartData}>
                                        <CartesianGrid stroke={COLORS.grid} strokeDasharray="3 3" vertical={false} />
                                        <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: COLORS.text, fontSize: 12 }} />
                                        <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: COLORS.text, fontSize: 12 }} />
                                        <Tooltip content={<DashboardTooltip />} />
                                        <Legend />
                                        <Bar dataKey="prestasi" name="Prestasi" fill={COLORS.success} radius={[4, 4, 0, 0]} />
                                        <Bar dataKey="pelanggaran" name="Pelanggaran" fill={COLORS.danger} radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <EmptyChart />
                            )}
                        </div>
                    </ChartCard>
                </div>

                <div>
                    <ChartCard title="Status Risiko Siswa" subtitle={`Populasi siswa berdasarkan poin SP ${filterScope}.`}>
                        <div style={{ height: "320px" }}>
                            {isLoading ? (
                                <EmptyChart loading />
                            ) : riskChartData.some((item) => item.total > 0) ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={riskChartData} dataKey="total" nameKey="name" innerRadius={68} outerRadius={100} paddingAngle={2}>
                                            {riskChartData.map((item) => (
                                                <Cell key={item.name} fill={item.fill} />
                                            ))}
                                        </Pie>
                                        <Tooltip content={<DashboardTooltip />} />
                                        <Legend />
                                    </PieChart>
                                </ResponsiveContainer>
                            ) : (
                                <EmptyChart />
                            )}
                        </div>
                    </ChartCard>
                </div>
            </div>

            <div className="guru-bk-chart-grid">
                <div>
                    <ChartCard title="Tren Poin per Semester" subtitle="Akumulasi poin prestasi dan pelanggaran.">
                        <div style={{ height: "340px" }}>
                            {isLoading ? (
                                <EmptyChart loading />
                            ) : trendData.length ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={trendData} margin={{ top: 10, right: 24, left: 0, bottom: 24 }}>
                                        <CartesianGrid stroke={COLORS.grid} strokeDasharray="3 3" vertical={false} />
                                        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: COLORS.text, fontSize: 11 }} />
                                        <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: COLORS.text, fontSize: 12 }} />
                                        <Tooltip content={<DashboardTooltip />} />
                                        <Legend />
                                        <Line type="monotone" dataKey="prestasi" name="Prestasi" stroke={COLORS.success} strokeWidth={3} />
                                        <Line type="monotone" dataKey="pelanggaran" name="Pelanggaran" stroke={COLORS.danger} strokeWidth={3} />
                                    </LineChart>
                                </ResponsiveContainer>
                            ) : (
                                <EmptyChart />
                            )}
                        </div>
                    </ChartCard>
                </div>

                <div>
                    <ChartCard title="Catatan Terbanyak" subtitle="Top prestasi dan pelanggaran yang paling sering tercatat.">
                        <style>{`
                            .dashboard-top-list-grid {
                                display: grid;
                                grid-template-columns: repeat(2, minmax(0, 1fr));
                                gap: 1rem;
                                align-items: stretch;
                                height: 340px;
                            }

                            .dashboard-top-list-panel {
                                min-width: 0;
                                height: 100%;
                                overflow-y: auto;
                            }

                            @media (max-width: 767.98px) {
                                .dashboard-top-list-grid {
                                    grid-template-columns: 1fr;
                                    height: auto;
                                }

                                .dashboard-top-list-panel {
                                    height: auto;
                                    min-height: 180px;
                                }
                            }
                        `}</style>
                        <div className="dashboard-top-list-grid">
                            <div className="dashboard-top-list-panel bg-light rounded p-3">
                                <div className="fw-bold mb-3">Pelanggaran</div>
                                {topPelanggaran.length ? topPelanggaran.slice(0, 5).map((item) => (
                                    <div key={item.label} className="d-flex align-items-start justify-content-between gap-3 mb-2">
                                        <span className="text-muted small text-break">{item.label}</span>
                                        <span className="badge text-bg-danger flex-shrink-0">{formatNumber(item.total)}</span>
                                    </div>
                                )) : <div className="text-muted small">Tidak ada data</div>}
                            </div>
                            <div className="dashboard-top-list-panel bg-light rounded p-3">
                                <div className="fw-bold mb-3">Prestasi</div>
                                {topPrestasi.length ? topPrestasi.slice(0, 5).map((item) => (
                                    <div key={item.label} className="d-flex align-items-start justify-content-between gap-3 mb-2">
                                        <span className="text-muted small text-break">{item.label}</span>
                                        <span className="badge text-bg-success flex-shrink-0">{formatNumber(item.total)}</span>
                                    </div>
                                )) : <div className="text-muted small">Tidak ada data</div>}
                            </div>
                        </div>
                    </ChartCard>
                </div>
            </div>

            <DataTable
                title="Data Siswa"
                columns={siswaColumns}
                data={siswaRows}
                loading={isLoading}
                emptyText="Data siswa tidak ditemukan."
                meta={tableMeta}
                onPageChange={setPage}
                onPageSizeChange={(nextSize) => {
                    setPerPage(nextSize);
                    setPage(1);
                }}
            />
        </div>
    );
};

export default DashboardGuruBkPage;
