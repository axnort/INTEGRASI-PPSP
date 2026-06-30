import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import ActionMenu from "../../components/ActionMenu.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import { DetailModal, MetricCard, StatusBadge, formatDate, formatNumber } from "../../components/kesiswaan/ActorModuleUi.jsx";
import { getCalonUntukJadwal, getDataWawancara } from "../../api/kesiswaan/wawancara-api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";

const getDateKey = (value) => {
    if (!value) return "";
    return String(value).slice(0, 10);
};

const getTimeKey = (value) => {
    if (!value) return "00:00";
    const [hour = "00", minute = "00"] = String(value).split(":");
    return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
};

const getScheduleTime = (item) => {
    const date = getDateKey(item.TGL_WAWANCARA);
    if (!date) return null;

    const timestamp = new Date(`${date}T${getTimeKey(item.WAKTU_WAWANCARA)}:00`).getTime();
    return Number.isNaN(timestamp) ? null : timestamp;
};

const hasResult = (item) => String(item.HASIL_WAWANCARA || "").trim() !== "";

const isPassed = (item, currentTimestamp) => {
    const scheduleTime = getScheduleTime(item);
    return scheduleTime !== null && scheduleTime <= currentTimestamp;
};

const getScheduleStatus = (item, currentTimestamp) => {
    if (hasResult(item)) return "Selesai";
    if (isPassed(item, currentTimestamp)) return "Lewat";
    return "Terjadwal";
};

const DashboardWawancaraPage = () => {
    const { user } = useAuth();
    const alert = useAlert();
    const [rows, setRows] = useState([]);
    const [meta, setMeta] = useState(null);
    const [metricRows, setMetricRows] = useState([]);
    const [totalAssigned, setTotalAssigned] = useState(0);
    const [unscheduledCount, setUnscheduledCount] = useState(0);
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [loading, setLoading] = useState(false);
    const [detail, setDetail] = useState(null);
    const [currentTimestamp, setCurrentTimestamp] = useState(() => Date.now());

    const nipKaryawan = String(user?.nip_karyawan || "").trim();
    const userName = String(user?.nama_karyawan || "").trim() || "Tim Wawancara";

    useEffect(() => {
        const intervalId = window.setInterval(() => {
            setCurrentTimestamp(Date.now());
        }, 60_000);

        return () => window.clearInterval(intervalId);
    }, []);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const params = nipKaryawan ? { nip_karyawan: nipKaryawan } : {};
            const [tableResponse, totalResponse, metricResponse, candidateResponse] = await Promise.all([
                getDataWawancara({
                    ...params,
                    page,
                    per_page: perPage,
                    status: "belum_ada_hasil",
                }),
                getDataWawancara({
                    ...params,
                    page: 1,
                    per_page: 10,
                }),
                getDataWawancara({
                    ...params,
                    page: 1,
                    per_page: 100,
                    status: "belum_ada_hasil",
                }),
                getCalonUntukJadwal(),
            ]);

            setRows(tableResponse.data);
            setMeta(tableResponse.meta);
            setTotalAssigned(totalResponse.meta?.total || 0);
            setMetricRows(metricResponse.data);
            setUnscheduledCount(Array.isArray(candidateResponse) ? candidateResponse.length : 0);
        } catch (error) {
            alert.error(error.message);
        } finally {
            setLoading(false);
        }
    }, [alert, nipKaryawan, page, perPage]);

    useEffect(() => { load(); }, [load]);

    const overdueCount = useMemo(() => (
        metricRows.filter((item) => !hasResult(item) && isPassed(item, currentTimestamp)).length
    ), [currentTimestamp, metricRows]);

    return <>
        <style>{`
            .dashboard-wawancara-metrics {
                display: grid;
                grid-template-columns: repeat(3, minmax(0, 1fr));
                gap: .75rem;
            }

            @media (max-width: 991.98px) {
                .dashboard-wawancara-metrics {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                }
            }

            @media (max-width: 575.98px) {
                .dashboard-wawancara-metrics {
                    grid-template-columns: 1fr;
                }
            }
        `}</style>

        <div className="dashboard-wawancara-metrics mb-3">
            <div>
                <MetricCard
                    label="Total Wawancara"
                    value={loading ? "..." : formatNumber(totalAssigned)}
                    helper={`Jadwal untuk ${userName}`}
                    icon="bi-calendar-event"
                    tone="primary"
                />
            </div>
            <div>
                <MetricCard
                    label="Belum Dinilai"
                    value={loading ? "..." : formatNumber(overdueCount)}
                    helper="Jadwal yang sudah melewati waktu wawancara"
                    icon="bi-exclamation-triangle"
                    tone="warning"
                />
            </div>
            <div>
                <MetricCard
                    label="Belum Dijadwalkan"
                    value={loading ? "..." : formatNumber(unscheduledCount)}
                    helper="Calon siswa yang siap dibuatkan jadwal wawancara"
                    icon="bi-people"
                    tone="neutral"
                />
            </div>
        </div>

        <DataTable
            title="Jadwal Wawancara Saya"
            data={rows}
            loading={loading}
            meta={meta}
            emptyText="Belum ada jadwal wawancara yang ditugaskan ke akun ini."
            searchActions={(
                <Link to="/jadwal-wawancara" className="btn btn-sm btn-outline-primary">
                    Lihat semua
                    <i className="bi bi-arrow-right ms-2" />
                </Link>
            )}
            columns={[
                {
                    key: "number",
                    label: "#",
                    align: "center",
                    sortable: false,
                    render: (_, __, index) => ((meta?.current_page || 1) - 1) * (meta?.per_page || 10) + index + 1,
                },
                { key: "TGL_WAWANCARA", label: "Tanggal", render: formatDate },
                { key: "WAKTU_WAWANCARA", label: "Waktu", align: "center", render: (value) => String(value || "-").slice(0, 5) },
                { key: "TEMPAT_WAWANCARA", label: "Tempat", render: (value) => value || "-" },
                {
                    key: "NAMA_CALON",
                    label: "Calon Siswa",
                    render: (value, row) => <>
                        <div className="fw-semibold">{value || "-"}</div>
                        <small className="text-muted">{row.NO_PENDAFTARAN || "-"}</small>
                    </>,
                },
                { key: "PILIHAN_PRODI", label: "Program Keahlian", render: (value) => value || "-" },
                {
                    key: "status",
                    label: "Status",
                    align: "center",
                    sortable: false,
                    render: (_, item) => <StatusBadge value={getScheduleStatus(item, currentTimestamp)} />,
                },
                {
                    key: "actions",
                    label: "Aksi",
                    align: "center",
                    sortable: false,
                    render: (_, item) => <ActionMenu actions={[
                        { label: "Lihat Detail", onClick: () => setDetail(item), color: "var(--brand-primary-500)" },
                    ]} />,
                },
            ]}
            onPageChange={setPage}
            onPageSizeChange={(value) => {
                setPerPage(value);
                setPage(1);
            }}
        />

        <DetailModal
            show={Boolean(detail)}
            onClose={() => setDetail(null)}
            title="Detail Jadwal Wawancara"
            sections={[
                {
                    title: "Data Jadwal",
                    items: [
                        { label: "Calon Siswa", value: detail?.NAMA_CALON },
                        { label: "No. Pendaftaran", value: detail?.NO_PENDAFTARAN },
                        { label: "Program Keahlian", value: detail?.PILIHAN_PRODI },
                        { label: "Tanggal", value: formatDate(detail?.TGL_WAWANCARA) },
                        { label: "Waktu", value: String(detail?.WAKTU_WAWANCARA || "-").slice(0, 5) },
                        { label: "Tempat", value: detail?.TEMPAT_WAWANCARA },
                    ],
                },
                {
                    title: "Pewawancara dan Status",
                    items: [
                        { label: "Nama Pewawancara", value: detail?.NAMA_KARYAWAN },
                        { label: "NIP Pewawancara", value: detail?.NIP_KARYAWAN },
                        { label: "Status", value: detail ? getScheduleStatus(detail, currentTimestamp) : "-" },
                        { label: "Hasil Wawancara", value: detail?.HASIL_WAWANCARA || "-" },
                    ],
                },
            ]}
        />
    </>;
};

export default DashboardWawancaraPage;
