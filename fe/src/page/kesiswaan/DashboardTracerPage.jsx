/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import FormSelect from "../../components/ui/FormSelect.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import ActionMenu from "../../components/ActionMenu.jsx";
import {
    ChartCard,
    DetailModal,
    EmptyChart,
    MetricCard,
    formatNumber,
} from "../../components/kesiswaan/ActorModuleUi.jsx";
import { getDashboardTracer } from "../../api/kesiswaan/tracer-api.js";
import { useAlert } from "../../hooks/useAlert.js";

const COLORS = {
    primary: "#265f9c",
    success: "#2e7d32",
    warning: "#eda60f",
    danger: "#c62828",
    teal: "#0f766e",
    muted: "#94a3b8",
    grid: "#d7dee8",
};

const STATUS_COLORS = {
    bekerja: COLORS.primary,
    kuliah: COLORS.success,
    wirausaha: COLORS.warning,
    tidak_bekerja: COLORS.danger,
    lainnya: COLORS.teal,
};

const STATUS_LABELS = {
    bekerja: "Bekerja",
    kuliah: "Kuliah",
    wirausaha: "Wirausaha",
    tidak_bekerja: "Tidak Bekerja",
    lainnya: "Lainnya",
};

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

const StatusBadges = ({ statuses = [] }) => (
    <div className="d-flex flex-wrap justify-content-center gap-1">
        {statuses.length > 0 ? statuses.map((status) => (
            <span
                key={status}
                className="badge"
                style={{ backgroundColor: STATUS_COLORS[status] || COLORS.muted }}
            >
                {STATUS_LABELS[status] || status}
            </span>
        )) : <span className="text-muted">-</span>}
    </div>
);

const TopList = ({ title, data = [], tone }) => (
    <div className="bg-light rounded p-3 h-100">
        <div className="fw-bold mb-3">{title}</div>
        {data.length > 0 ? (
            <div className="d-flex flex-column gap-2">
                {data.map((item, index) => (
                    <div className="d-flex align-items-start justify-content-between gap-3" key={`${title}-${item.label}`}>
                        <div className="d-flex align-items-start gap-2 min-w-0">
                            <span className="text-muted small">{index + 1}.</span>
                            <span className="small text-break">{item.label}</span>
                        </div>
                        <span className={`badge text-bg-${tone}`}>{formatNumber(item.total)}</span>
                    </div>
                ))}
            </div>
        ) : (
            <div className="d-flex align-items-center justify-content-center text-muted small" style={{ minHeight: 180 }}>
                Tidak ada data
            </div>
        )}
    </div>
);

const DashboardTracerPage = () => {
    const alert = useAlert();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [kodeTa, setKodeTa] = useState("");
    const [jurusan, setJurusan] = useState("");
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [detail, setDetail] = useState(null);

    const load = useCallback(async () => {
        setLoading(true);

        try {
            setData(await getDashboardTracer({ kode_ta: kodeTa, jurusan }));
        } catch (error) {
            alert.error(error.message);
        } finally {
            setLoading(false);
        }
    }, [alert, jurusan, kodeTa]);

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        setPage(1);
    }, [kodeTa, jurusan]);

    const summary = data?.ringkasan || {};
    const statusData = (data?.status_alumni || []).filter((item) => Number(item.total) > 0);
    const trendData = (data?.tren_angkatan || []).map((item) => ({
        tahun_lulus: item.tahun_lulus,
        bekerja: Number(item.bekerja) || 0,
        kuliah: Number(item.kuliah) || 0,
        wirausaha: Number(item.wirausaha) || 0,
        tidak_bekerja: Number(item.tidak_bekerja) || 0,
        lainnya: Number(item.lainnya) || 0,
        belum_mengisi: Math.max((Number(item.total) || 0) - (Number(item.sudah_mengisi) || 0), 0),
    }));
    const waitingTimeData = (data?.tren_masa_tunggu || []).map((item) => ({
        tahun_lulus: item.tahun_lulus,
        bulan: Number(item.rata_rata_bulan) || 0,
    }));
    const alumniRows = useMemo(
        () => Array.isArray(data?.alumni_per_status_raw) ? data.alumni_per_status_raw : [],
        [data],
    );
    const lastPage = Math.max(1, Math.ceil(alumniRows.length / perPage));
    const currentPage = Math.min(page, lastPage);
    const visibleRows = alumniRows.slice((currentPage - 1) * perPage, currentPage * perPage);
    const tableMeta = {
        current_page: currentPage,
        per_page: perPage,
        last_page: lastPage,
        total: alumniRows.length,
    };

    const tableColumns = [
        {
            key: "number",
            label: "#",
            align: "center",
            sortable: false,
            render: (_, __, index) => ((currentPage - 1) * perPage) + index + 1,
        },
        {
            key: "nama",
            label: "Alumni",
            render: (value, row) => (
                <>
                    <div className="fw-semibold">{value || "-"}</div>
                    <small className="text-muted">NISN {row.nisn || "-"}</small>
                </>
            ),
        },
        { key: "jurusan", label: "Program Keahlian", render: (value) => value || "-" },
        { key: "tahun_lulus", label: "Tahun Lulus", align: "center" },
        {
            key: "statuses",
            label: "Status",
            align: "center",
            sortValue: (row) => (row.statuses || []).join(" "),
            render: (value) => <StatusBadges statuses={value} />,
        },
        { key: "tujuan_display", label: "Tujuan", render: (value) => value || "-" },
        {
            key: "actions",
            label: "Aksi",
            align: "center",
            sortable: false,
            render: (_, row) => (
                <ActionMenu actions={[{ label: "Lihat Detail", onClick: () => setDetail(row), color: "var(--brand-primary-500)" }]} />
            ),
        },
    ];

    const detailSections = detail ? [
        {
            title: "Identitas Alumni",
            items: [
                { label: "Nama", value: detail.nama },
                { label: "NISN", value: detail.nisn },
                { label: "Program Keahlian", value: detail.jurusan },
                { label: "Tahun Lulus", value: detail.tahun_lulus },
                { label: "Status Tracer", value: (detail.statuses || []).map((status) => STATUS_LABELS[status] || status).join(", ") },
                { label: "Tujuan", value: detail.tujuan_display },
                { label: "No. HP", value: detail.no_hp },
                { label: "Alamat", value: detail.alamat },
            ],
        },
        ...(detail.statuses?.includes("bekerja") ? [{
            title: "Detail Pekerjaan",
            items: [
                { label: "Perusahaan", value: detail.details?.bekerja?.perusahaan },
                { label: "Jabatan", value: detail.details?.bekerja?.jabatan },
                { label: "Lokasi", value: detail.details?.bekerja?.lokasi },
                { label: "Masa Tunggu", value: detail.details?.bekerja?.masa_tunggu },
                { label: "Linearitas", value: detail.details?.linearitas },
                { label: "Pendapatan", value: detail.details?.bekerja?.pendapatan },
            ],
        }] : []),
        ...(detail.statuses?.includes("kuliah") ? [{
            title: "Detail Studi Lanjut",
            items: [
                { label: "Kampus", value: detail.details?.kuliah?.kampus },
                { label: "Program Studi dan Jenjang", value: detail.details?.kuliah?.prodi_jenjang },
                { label: "Linearitas", value: detail.details?.linearitas },
                { label: "Pendapatan Sambil Kuliah", value: detail.details?.kuliah?.pendapatan_ganda },
            ],
        }] : []),
        ...(detail.statuses?.includes("wirausaha") ? [{
            title: "Detail Wirausaha",
            items: [
                { label: "Bidang dan Produk", value: detail.details?.wirausaha?.detail_usaha },
                { label: "Lokasi Usaha", value: detail.details?.wirausaha?.lokasi },
                { label: "Pendapatan", value: detail.details?.wirausaha?.pendapatan },
            ],
        }] : []),
    ] : [];

    return (
        <div className="d-flex flex-column gap-3">
            <style>{`
                .tracer-filter-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 1rem;
                    align-items: end;
                }

                .tracer-metric-grid,
                .tracer-chart-grid {
                    display: grid;
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: .75rem;
                }

                .tracer-chart-grid {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    align-items: stretch;
                }

                .tracer-top-list-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 1rem;
                    height: 100%;
                }

                .tracer-filter-grid > *,
                .tracer-chart-grid > * {
                    min-width: 0;
                }

                @media (max-width: 991.98px) {
                    .tracer-metric-grid,
                    .tracer-chart-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }
                }

                @media (max-width: 575.98px) {
                    .tracer-filter-grid,
                    .tracer-metric-grid,
                    .tracer-chart-grid,
                    .tracer-top-list-grid {
                        grid-template-columns: 1fr;
                    }

                    .tracer-chart-grid {
                        align-items: start;
                    }

                    .tracer-top-list-grid {
                        height: auto;
                    }

                    .tracer-top-list-grid .h-100 {
                        height: auto !important;
                    }
                }
            `}</style>

            <div className="card shadow-sm border-0">
                <div className="card-body">
                    <div className="tracer-filter-grid">
                        <div>
                            <FormSelect
                                label="Tahun Ajaran"
                                value={kodeTa}
                                placeholder={null}
                                wrapperClassName="mb-0"
                                options={[
                                    { value: "", label: "Semua tahun ajaran" },
                                    ...(data?.daftar_tahun_ajaran || []).map((item) => ({
                                        value: item.KODE_TA,
                                        label: `${item.TA} - ${item.SEMESTER}`,
                                    })),
                                ]}
                                onChange={(event) => setKodeTa(event.target.value)}
                            />
                        </div>
                        <div>
                            <FormSelect
                                label="Program Keahlian"
                                value={jurusan}
                                placeholder={null}
                                wrapperClassName="mb-0"
                                options={[
                                    { value: "", label: "Semua program keahlian" },
                                    ...(data?.daftar_jurusan || []).map((value) => ({ value, label: value })),
                                ]}
                                onChange={(event) => setJurusan(event.target.value)}
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className="tracer-metric-grid">
                {[
                    ["Total Alumni", summary.total_alumni, "Alumni sesuai filter", "bi-people", "neutral"],
                    ["Sudah Mengisi", summary.sudah_mengisi, "Respons tracer diterima", "bi-check-circle", "success"],
                    ["Keterserapan", `${summary.persentase_keterserapan || 0}%`, "Bekerja, kuliah, atau wirausaha", "bi-briefcase", "primary"],
                    ["Belum Mengisi", summary.belum_mengisi, "Belum mengirim tracer", "bi-clock", "warning"],
                ].map(([label, value, helper, icon, tone]) => (
                    <div key={label}>
                        <MetricCard
                            label={label}
                            value={typeof value === "number" ? formatNumber(value) : value}
                            helper={helper}
                            icon={icon}
                            tone={tone}
                        />
                    </div>
                ))}
            </div>

            <div className="tracer-chart-grid">
                <ChartCard title="Status Alumni" subtitle="Komposisi aktivitas alumni berdasarkan jawaban tracer.">
                    {loading ? <EmptyChart loading /> : statusData.length > 0 ? (
                        <ResponsiveContainer>
                            <PieChart>
                                <Pie data={statusData} dataKey="total" nameKey="label" innerRadius={65} outerRadius={100} paddingAngle={2}>
                                    {statusData.map((item) => (
                                        <Cell key={item.key} fill={STATUS_COLORS[item.key] || COLORS.muted} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    ) : <EmptyChart />}
                </ChartCard>

                <ChartCard title="Tren Alumni per Tahun Lulus" subtitle="Status alumni pada setiap angkatan.">
                    {loading ? <EmptyChart loading /> : trendData.length > 0 ? (
                        <ResponsiveContainer>
                            <BarChart data={trendData}>
                                <CartesianGrid stroke={COLORS.grid} strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="tahun_lulus" />
                                <YAxis allowDecimals={false} />
                                <Tooltip />
                                <Legend />
                                <Bar dataKey="bekerja" name="Bekerja" stackId="status" fill={COLORS.primary} />
                                <Bar dataKey="kuliah" name="Kuliah" stackId="status" fill={COLORS.success} />
                                <Bar dataKey="wirausaha" name="Wirausaha" stackId="status" fill={COLORS.warning} />
                                <Bar dataKey="tidak_bekerja" name="Tidak Bekerja" stackId="status" fill={COLORS.danger} />
                                <Bar dataKey="lainnya" name="Lainnya" stackId="status" fill={COLORS.teal} />
                                <Bar dataKey="belum_mengisi" name="Belum Mengisi" stackId="status" fill={COLORS.muted} />
                            </BarChart>
                        </ResponsiveContainer>
                    ) : <EmptyChart />}
                </ChartCard>

                <ChartCard
                    title="Tujuan Terbanyak"
                    subtitle="Perusahaan dan perguruan tinggi yang paling sering muncul."
                    contentStyle={{ height: "auto" }}
                >
                    <div className="tracer-top-list-grid">
                        <div>
                            <TopList title="Perusahaan" data={data?.top_5_perusahaan || []} tone="primary" />
                        </div>
                        <div>
                            <TopList title="Perguruan Tinggi" data={data?.top_5_universitas || []} tone="success" />
                        </div>
                    </div>
                </ChartCard>

                <ChartCard title="Rata-rata Masa Tunggu Kerja" subtitle="Waktu rata-rata alumni mendapatkan pekerjaan pertama.">
                    {loading ? <EmptyChart loading /> : waitingTimeData.length > 0 ? (
                        <ResponsiveContainer>
                            <AreaChart data={waitingTimeData}>
                                <defs>
                                    <linearGradient id="tracerWaitingTime" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor={COLORS.primary} stopOpacity={0.25} />
                                        <stop offset="95%" stopColor={COLORS.primary} stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid stroke={COLORS.grid} strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="tahun_lulus" />
                                <YAxis allowDecimals={false} unit=" bln" width={55} />
                                <Tooltip formatter={(value) => [`${value} bulan`, "Rata-rata"]} />
                                <Area
                                    type="monotone"
                                    dataKey="bulan"
                                    name="Rata-rata"
                                    stroke={COLORS.primary}
                                    strokeWidth={2}
                                    fill="url(#tracerWaitingTime)"
                                    dot={{ r: 4, fill: COLORS.primary }}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    ) : <EmptyChart />}
                </ChartCard>
            </div>

            <DataTable
                title="Daftar Alumni"
                data={visibleRows}
                loading={loading}
                emptyText="Belum ada alumni yang mengisi tracer."
                columns={tableColumns}
                meta={tableMeta}
                onPageChange={setPage}
                onPageSizeChange={(value) => {
                    if (PAGE_SIZE_OPTIONS.includes(value)) {
                        setPerPage(value);
                        setPage(1);
                    }
                }}
            />

            <DetailModal
                show={Boolean(detail)}
                onClose={() => setDetail(null)}
                title="Detail Alumni"
                sections={detailSections}
            />
        </div>
    );
};

export default DashboardTracerPage;
