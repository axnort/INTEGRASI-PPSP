import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    Area,
    AreaChart,
    CartesianGrid,
    Line,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import {
    AlertTriangle,
    BookMarked,
    BookOpen,
    CalendarDays,
    ChevronDown,
    Download,
    LibraryBig,
    RefreshCw,
    TrendingUp,
    Users,
} from "lucide-react";

import {
    downloadBlob,
    downloadDashboardPerpustakaanReport,
    getDashboardPerpustakaan,
} from "../../../../api/perpustakaan/dashboard-api.js";
import FormSelect from "../../../../components/ui/FormSelect.jsx";

const COLORS = {
    primary: "#2f6db3",
    blue: "#3b82f6",
    success: "#10b981",
    warning: "#f59e0b",
    danger: "#e11d48",
    text: "#172033",
    muted: "#8190aa",
    grid: "#e6edf5",
};

const currentYear = new Date().getFullYear();
const currentMonth = new Date().getMonth() + 1;
const numberFormatter = new Intl.NumberFormat("id-ID");

const formatNumber = (value) => numberFormatter.format(Number(value || 0));

const dashboardContainerVariants = {
    hidden: { opacity: 0, y: 16 },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.45,
            ease: "easeOut",
            staggerChildren: 0.08,
        },
    },
};

const dashboardItemVariants = {
    hidden: { opacity: 0, y: 18 },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.42,
            ease: [0.16, 1, 0.3, 1],
        },
    },
};

const DashboardTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;

    return (
        <div className="bg-white border rounded shadow-sm px-3 py-2" style={{ fontSize: 13 }}>
            {label && <div className="fw-semibold mb-1">{label}</div>}
            {payload.map((item) => (
                <div key={`${item.dataKey}-${item.name}`} style={{ color: item.color }}>
                    {item.name}: {formatNumber(item.value)}
                </div>
            ))}
        </div>
    );
};

const DownloadButton = ({ reportKey, onDownload, downloadingKey, label = "Export PDF" }) => (
    <button
        type="button"
        className="btn btn-sm d-inline-flex align-items-center gap-2 flex-shrink-0 text-white border-0"
        style={{
            background: "#c62828",
            borderRadius: 6,
            fontWeight: 800,
            minHeight: 34,
            paddingInline: 12,
            boxShadow: "0 2px 5px rgba(198, 40, 40, .22)",
        }}
        disabled={Boolean(downloadingKey)}
        onClick={() => onDownload(reportKey)}
    >
        {downloadingKey === reportKey ? <RefreshCw size={15} className="library-spin" /> : <Download size={15} />}
        {label}
    </button>
);

const ExportDropdown = ({ onDownload, downloadingKey }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const isDownloading = downloadingKey === "kunjungan-bulanan" || downloadingKey === "peminjaman-bulanan";

    return (
        <div className="position-relative d-inline-block" ref={dropdownRef}>
            <button
                type="button"
                className="btn btn-sm d-inline-flex align-items-center gap-2 flex-shrink-0 text-white border-0"
                style={{
                    background: "#c62828",
                    borderRadius: 6,
                    fontWeight: 800,
                    minHeight: 34,
                    paddingInline: 12,
                    boxShadow: "0 2px 5px rgba(198, 40, 40, .22)",
                }}
                disabled={isDownloading}
                onClick={() => setIsOpen(!isOpen)}
            >
                {isDownloading ? (
                    <RefreshCw size={15} className="library-spin" />
                ) : (
                    <Download size={15} />
                )}
                Export PDF
                <ChevronDown size={14} style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.15 }}
                        className="position-absolute end-0 mt-2 bg-white border rounded shadow-lg"
                        style={{
                            zIndex: 1050,
                            minWidth: 180,
                            borderRadius: 8,
                            border: '1px solid #edf2f7',
                            overflow: 'hidden',
                        }}
                    >
                        <button
                            type="button"
                            className="dropdown-item d-flex align-items-center gap-2 py-2.5 px-3 text-start border-0 bg-transparent w-100"
                            style={{ fontSize: 13, fontWeight: 700, color: '#4a5568', cursor: 'pointer' }}
                            onClick={() => {
                                setIsOpen(false);
                                onDownload("kunjungan-bulanan");
                            }}
                        >
                            <span className="library-dot" style={{ background: COLORS.blue, margin: 0, width: 8, height: 8 }} />
                            Rekap Kunjungan
                        </button>
                        <button
                            type="button"
                            className="dropdown-item d-flex align-items-center gap-2 py-2.5 px-3 text-start border-0 bg-transparent w-100"
                            style={{ fontSize: 13, fontWeight: 700, color: '#4a5568', cursor: 'pointer', borderTop: '1px solid #f1f5f9' }}
                            onClick={() => {
                                setIsOpen(false);
                                onDownload("peminjaman-bulanan");
                            }}
                        >
                            <span className="library-dot" style={{ background: COLORS.success, margin: 0, width: 8, height: 8 }} />
                            Rekap Peminjaman
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

const EmptyBlock = ({ loading, minHeight = 220 }) => (
    <div
        className="d-flex align-items-center justify-content-center rounded-4 text-muted"
        style={{ minHeight, background: "#f8fafc" }}
    >
        {loading ? "Memuat data..." : "Tidak ada data"}
    </div>
);

const BorrowerSkeletonList = ({ rows = 5 }) => (
    <div className="library-borrower-list" aria-label="Memuat data siswa terajin">
        {Array.from({ length: rows }, (_, index) => (
            <div className="library-borrower-row" key={`borrower-skeleton-${index}`}>
                <div className="library-skeleton library-skeleton-avatar" />
                <div className="min-w-0">
                    <div className="library-skeleton library-skeleton-name" />
                    <div className="library-skeleton library-skeleton-meta" />
                </div>
                <div className="d-flex flex-column align-items-end gap-2">
                    <div className="library-skeleton library-skeleton-count" />
                    <div className="library-skeleton library-skeleton-unit" />
                </div>
            </div>
        ))}
    </div>
);

const StatCard = ({
    label,
    value,
    helper,
    icon,
    iconColor,
    iconBg,
    reportKey,
    onDownload,
    downloadingKey,
}) => (
    <div className="library-stat-card">
        <div className="d-flex align-items-start justify-content-between gap-3">
            <div className="min-w-0">
                <div className="library-stat-label">{label}</div>
                <div className="library-stat-value">{formatNumber(value)}</div>
            </div>
            <div
                className="d-flex align-items-center justify-content-center flex-shrink-0"
                style={{
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    color: iconColor,
                    background: iconBg,
                }}
            >
                {icon}
            </div>
        </div>
        <div className="library-card-divider" />
        <div className="d-flex align-items-center justify-content-between gap-2">
            <span className="library-helper">{helper}</span>
            {reportKey ? (
                <DownloadButton
                    reportKey={reportKey}
                    downloadingKey={downloadingKey}
                    onDownload={onDownload}
                />
            ) : null}
        </div>
    </div>
);

const ColoredSummaryCard = ({
    title,
    value,
    icon,
    color,
}) => (
    <div className="library-alert-card text-white" style={{ background: color }}>
        <div>
            <div className="library-alert-title">{title}</div>
            <div className="library-alert-value">{formatNumber(value)}</div>
        </div>
        <div className="d-flex flex-column align-items-end gap-3">
            <div className="library-alert-icon">{icon}</div>
        </div>
    </div>
);

const initials = (name = "") => {
    const parts = String(name || "Anonim").trim().split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] || "A";
    const second = parts.length > 1 ? parts[1][0] : "";

    return `${first}${second}`.toUpperCase();
};

function DashboardPerpustakaan() {
    const [year, setYear] = useState("");
    const [dashboard, setDashboard] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [downloadingKey, setDownloadingKey] = useState("");
    const month = currentMonth;

    const fetchDashboard = useCallback(async () => {
        setIsLoading(true);
        setLoadError("");

        try {
            setDashboard(await getDashboardPerpustakaan({ tahun: year }));
        } catch (error) {
            console.error("Gagal mengambil dashboard perpustakaan:", error);
            setLoadError(error.message || "Gagal mengambil dashboard perpustakaan.");
            setDashboard(null);
        } finally {
            setIsLoading(false);
        }
    }, [year]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchDashboard();
    }, [fetchDashboard]);

    const summary = dashboard?.summary || {};
    const monthlyRows = dashboard?.rekap_bulanan || [];
    const popularBooks = dashboard?.buku_populer || [];
    const topBorrowers = dashboard?.siswa_terajin || [];
    const maxPopular = Math.max(...popularBooks.map((item) => Number(item.total_peminjaman || 0)), 1);
    const topBorrowerColors = ["#e4e8ff", "#ffe2f2", "#eee6ff", "#fff2d9", "#dcfce7"];

    const stats = useMemo(() => [
        {
            label: "Total Buku",
            value: summary.total_buku,
            helper: "koleksi buku aktif",
            icon: <BookOpen size={24} strokeWidth={2.2} />,
            iconColor: COLORS.blue,
            iconBg: "#eff6ff",
        },
        {
            label: "Pengunjung Hari Ini",
            value: summary.pengunjung_hari_ini,
            helper: "dibanding kemarin",
            icon: <TrendingUp size={24} strokeWidth={2.2} />,
            iconColor: COLORS.danger,
            iconBg: "#fff1f2",
        },
        {
            label: "Buku Dipinjam",
            value: summary.buku_dipinjam,
            helper: `${formatNumber(summary.buku_terlambat)} terlambat dikembalikan`,
            icon: <Users size={24} strokeWidth={2.2} />,
            iconColor: COLORS.success,
            iconBg: "#ecfdf5",
        },
        {
            label: "Total Anggota",
            value: summary.total_anggota,
            helper: "total anggota aktif",
            icon: <BookMarked size={24} strokeWidth={2.2} />,
            iconColor: COLORS.warning,
            iconBg: "#fffbeb",
        },
    ], [
        summary.buku_dipinjam,
        summary.buku_terlambat,
        summary.pengunjung_hari_ini,
        summary.total_anggota,
        summary.total_buku,
    ]);

    const handleDownload = async (reportKey) => {
        if (downloadingKey) return;

        setDownloadingKey(reportKey);
        setLoadError("");

        try {
            const params = reportKey === "kunjungan-bulanan"
                ? { bulan: month, tahun: year }
                : { tahun: year };

            downloadBlob(await downloadDashboardPerpustakaanReport(reportKey, params));
        } catch (error) {
            setLoadError(error.message || "Gagal mengunduh laporan dashboard perpustakaan.");
        } finally {
            setDownloadingKey("");
        }
    };

    return (
        <motion.div
            className="library-dashboard"
            initial="hidden"
            animate="visible"
            variants={dashboardContainerVariants}
        >
            <style>{`
                .library-dashboard {
                    --library-radius: 24px;
                    display: flex;
                    flex-direction: column;
                    gap: 24px;
                }
                .library-spin { animation: library-spin .85s linear infinite; }
                @keyframes library-spin { to { transform: rotate(360deg); } }
                .library-dashboard-toolbar {
                    background: #fff;
                    border: 1px solid #edf2f7;
                    border-radius: 8px;
                    box-shadow: 0 8px 24px rgba(15, 23, 42, .05);
                    padding: 18px 20px;
                }
                .library-filter-row {
                    display: grid;
                    grid-template-columns: minmax(0, 1fr);
                    gap: 16px;
                }
                .library-stat-card,
                .library-panel {
                    background: #fff;
                    border: 1px solid #edf2f7;
                    border-radius: var(--library-radius);
                    box-shadow: 0 14px 36px rgba(15, 23, 42, .06);
                }
                .library-stat-card {
                    min-height: 168px;
                    padding: 26px 28px;
                    height: 100%;
                    display: flex;
                    flex-direction: column;
                    justify-content: space-between;
                }
                .library-stat-label {
                    color: #667896;
                    font-size: 15px;
                    font-weight: 800;
                }
                .library-stat-value {
                    color: #111827;
                    font-size: 34px;
                    font-weight: 900;
                    line-height: 1;
                    margin-top: 8px;
                }
                .library-helper {
                    color: #8b9bb6;
                    font-size: 13px;
                    font-weight: 800;
                }
                .library-card-divider {
                    height: 1px;
                    background: #edf2f7;
                    margin: auto 0 16px;
                }
                .library-grid-stat {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
                    gap: 20px;
                    align-items: stretch;
                }
                .library-grid-stat > * {
                    min-width: 0;
                    height: 100%;
                }
                .library-main-grid {
                    display: grid;
                    grid-template-columns: minmax(0, 2fr) minmax(340px, .92fr);
                    gap: 24px;
                    align-items: stretch;
                }
                .library-panel {
                    padding: 28px 30px;
                }
                .library-panel-title {
                    color: #111827;
                    font-size: clamp(22px, 1.55vw, 30px);
                    font-weight: 900;
                    letter-spacing: 0;
                    line-height: 1.1;
                    margin: 0;
                }
                .library-section-title {
                    color: #111827;
                    font-size: clamp(22px, 1.55vw, 30px);
                    font-weight: 900;
                    letter-spacing: 0;
                    line-height: 1.1;
                    margin: 0;
                }
                .library-panel-header {
                    display: grid;
                    grid-template-columns: minmax(0, 1fr) auto;
                    align-items: start;
                    gap: 18px;
                    margin-bottom: 24px;
                }
                .library-panel-header > .btn {
                    justify-self: end;
                    margin-top: 0;
                }
                .library-legend {
                    display: flex;
                    align-items: center;
                    gap: 18px;
                    color: #667896;
                    font-size: 14px;
                    font-weight: 800;
                    margin-top: 20px;
                    padding-bottom: 22px;
                    border-bottom: 1px solid #edf2f7;
                }
                .library-dot {
                    display: inline-block;
                    width: 11px;
                    height: 11px;
                    border-radius: 999px;
                    margin-right: 6px;
                }
                .library-popular-list {
                    display: flex;
                    flex-direction: column;
                    gap: 20px;
                }
                .library-popular-heading {
                    color: ${COLORS.text};
                    font-size: 20px;
                    font-weight: 900;
                    letter-spacing: 0;
                    line-height: 1.2;
                    margin: 0;
                }
                .library-popular-title,
                .library-borrower-name {
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }
                .library-popular-title {
                    color: #172033;
                    font-size: 14px;
                    font-weight: 900;
                }
                .library-popular-subtitle {
                    color: #8a9ab5;
                    font-size: 12px;
                    font-weight: 700;
                    margin-top: 2px;
                }
                .library-progress {
                    height: 8px;
                    background: #edf2f7;
                    border-radius: 999px;
                    overflow: hidden;
                    margin-top: 10px;
                }
                .library-progress > span {
                    display: block;
                    height: 100%;
                    border-radius: 999px;
                    background: #2f7df6;
                }
                .library-borrower-list {
                    flex: 1;
                    min-height: 0;
                    overflow: auto;
                    padding-right: 8px;
                }
                .library-borrower-panel {
                    height: 100%;
                    display: flex;
                    flex-direction: column;
                }
                .library-borrower-panel .library-panel-header {
                    flex-shrink: 0;
                }
                .library-borrower-row {
                    display: grid;
                    grid-template-columns: 58px minmax(0, 1fr) 64px;
                    gap: 16px;
                    align-items: center;
                    padding: 18px 0;
                    border-bottom: 1px solid #edf2f7;
                }
                .library-avatar {
                    width: 48px;
                    height: 48px;
                    border-radius: 999px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #6d4aff;
                    font-weight: 900;
                    box-shadow: inset 0 0 0 2px rgba(255,255,255,.65);
                }
                .library-borrower-name {
                    color: #172033;
                    font-size: 16px;
                    font-weight: 900;
                }
                .library-borrower-meta {
                    color: #8a9ab5;
                    font-size: 13px;
                    font-weight: 700;
                    margin-top: 3px;
                }
                .library-borrower-count {
                    color: #172033;
                    font-size: 30px;
                    font-weight: 900;
                    line-height: 1;
                    text-align: right;
                }
                .library-borrower-unit {
                    color: #8a9ab5;
                    font-size: 12px;
                    font-weight: 800;
                    text-align: right;
                    margin-top: 4px;
                }
                .library-skeleton {
                    position: relative;
                    overflow: hidden;
                    border-radius: 999px;
                    background: #eef3f8;
                }
                .library-skeleton::after {
                    content: "";
                    position: absolute;
                    inset: 0;
                    transform: translateX(-100%);
                    background: linear-gradient(90deg, transparent, rgba(255,255,255,.72), transparent);
                    animation: library-skeleton 1.15s ease-in-out infinite;
                }
                @keyframes library-skeleton {
                    100% { transform: translateX(100%); }
                }
                .library-skeleton-avatar {
                    width: 48px;
                    height: 48px;
                }
                .library-skeleton-name {
                    width: min(280px, 72%);
                    height: 16px;
                    border-radius: 6px;
                }
                .library-skeleton-meta {
                    width: min(210px, 58%);
                    height: 12px;
                    margin-top: 9px;
                    border-radius: 6px;
                }
                .library-skeleton-count {
                    width: 42px;
                    height: 26px;
                    border-radius: 6px;
                }
                .library-skeleton-unit {
                    width: 54px;
                    height: 10px;
                    border-radius: 6px;
                }
                .library-alert-stack {
                    display: flex;
                    flex-direction: column;
                    gap: 24px;
                    height: 100%;
                }
                .library-alert-card {
                    flex: 1;
                    min-height: 128px;
                    border-radius: 24px;
                    box-shadow: 0 18px 42px rgba(15, 23, 42, .12);
                    padding: 24px;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 18px;
                }
                .library-alert-title {
                    font-size: 14px;
                    font-weight: 900;
                    letter-spacing: .03em;
                    text-transform: uppercase;
                    opacity: .9;
                }
                .library-alert-value {
                    font-size: 32px;
                    font-weight: 900;
                    line-height: 1;
                    margin-top: 10px;
                }
                .library-alert-icon {
                    width: 54px;
                    height: 54px;
                    border-radius: 16px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: rgba(255,255,255,.16);
                }
                @media (max-width: 1199.98px) {
                    .library-main-grid { grid-template-columns: 1fr; }
                }
                @media (max-width: 767.98px) {
                    .library-filter-row { grid-template-columns: 1fr; }
                    .library-grid-stat { grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }
                    .library-stat-card,
                    .library-panel { border-radius: 18px; padding: 20px; }
                    .library-borrower-row { grid-template-columns: 48px minmax(0, 1fr) 56px; gap: 12px; }
                }
            `}</style>

            <motion.div className="library-dashboard-toolbar" variants={dashboardItemVariants}>
                <div className="library-filter-row">
                    <FormSelect
                        label="Tahun"
                        placeholder="Semua tahun"
                        value={year}
                        onChange={(event) => setYear(event.target.value)}
                        options={Array.from({ length: 7 }, (_, index) => {
                            const item = currentYear - 3 + index;

                            return { value: item, label: item };
                        })}
                        wrapperClassName="mb-0"
                        className="h-10 rounded border border-slate-300 bg-white px-3 pr-9 font-roboto text-[14px] outline-none focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20"
                        style={{ width: "100%", cursor: "pointer" }}
                    />
                </div>
            </motion.div>

            {loadError ? (
                <motion.div className="alert alert-danger mb-0" role="alert" variants={dashboardItemVariants}>
                    {loadError}
                </motion.div>
            ) : null}

            <div className="library-grid-stat">
                {stats.map((item) => (
                    <motion.div key={item.label} variants={dashboardItemVariants}>
                        <StatCard
                            {...item}
                            onDownload={handleDownload}
                            downloadingKey={downloadingKey}
                        />
                    </motion.div>
                ))}
            </div>

            <div className="library-main-grid">
                <motion.section className="library-panel library-borrower-panel" variants={dashboardItemVariants}>
                    <div className="library-panel-header">
                        <div>
                            <h2 className="library-panel-title">Laporan Rekap Bulanan</h2>
                            <div className="library-legend">
                                <span><span className="library-dot" style={{ background: COLORS.blue }} />Kunjungan</span>
                                <span><span className="library-dot" style={{ background: COLORS.success }} />Peminjaman</span>
                            </div>
                        </div>
                        <ExportDropdown
                            downloadingKey={downloadingKey}
                            onDownload={handleDownload}
                        />
                    </div>

                    <div style={{ height: 420 }}>
                        {isLoading ? (
                            <EmptyBlock loading minHeight={420} />
                        ) : monthlyRows.length ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={monthlyRows} margin={{ top: 24, right: 18, left: 0, bottom: 8 }}>
                                    <defs>
                                        <linearGradient id="libraryBorrowGradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor={COLORS.success} stopOpacity={0.22} />
                                            <stop offset="95%" stopColor={COLORS.success} stopOpacity={0.01} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid stroke={COLORS.grid} strokeDasharray="4 5" vertical={false} />
                                    <XAxis dataKey="bulan" tickLine={false} axisLine={false} tick={{ fill: COLORS.muted, fontSize: 12, fontWeight: 700 }} />
                                    <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: COLORS.muted, fontSize: 12, fontWeight: 700 }} />
                                    <Tooltip content={<DashboardTooltip />} />
                                    <Area
                                        type="monotone"
                                        dataKey="buku_dipinjam"
                                        name="Peminjaman"
                                        stroke={COLORS.success}
                                        strokeWidth={3}
                                        fill="url(#libraryBorrowGradient)"
                                        dot={{ r: 4, strokeWidth: 2, fill: "#fff" }}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="pengunjung"
                                        name="Kunjungan"
                                        stroke={COLORS.blue}
                                        strokeWidth={3}
                                        dot={{ r: 4, strokeWidth: 2, fill: "#fff" }}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        ) : (
                            <EmptyBlock minHeight={420} />
                        )}
                    </div>
                </motion.section>

                <motion.section className="library-panel" variants={dashboardItemVariants}>
                    <div className="library-panel-header">
                        <h2 className="library-popular-heading">Buku Terpopuler</h2>
                        <DownloadButton
                            reportKey="buku-populer"
                            downloadingKey={downloadingKey}
                            onDownload={handleDownload}
                        />
                    </div>

                    {isLoading ? (
                        <EmptyBlock loading minHeight={350} />
                    ) : popularBooks.length ? (
                        <div className="library-popular-list">
                            {popularBooks.map((item) => {
                                const total = Number(item.total_peminjaman || 0);

                                return (
                                    <div key={`${item.isbn}-${item.judul}`}>
                                        <div className="d-flex align-items-start justify-content-between gap-3">
                                            <div className="min-w-0">
                                                <div className="library-popular-title">{item.judul || "-"}</div>
                                                <div className="library-popular-subtitle">Koleksi buku perpustakaan.</div>
                                            </div>
                                            <div className="text-end flex-shrink-0">
                                                <span className="fw-bold" style={{ color: COLORS.text }}>{formatNumber(total)}</span>
                                                <span className="ms-1" style={{ color: COLORS.muted, fontSize: 12 }}>pinjam</span>
                                            </div>
                                        </div>
                                        <div className="library-progress">
                                            <span style={{ width: `${Math.max((total / maxPopular) * 100, 8)}%` }} />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <EmptyBlock minHeight={350} />
                    )}
                </motion.section>
            </div>

            <div className="library-main-grid">
                <motion.section className="library-panel" variants={dashboardItemVariants}>
                    <div className="library-panel-header">
                        <h2 className="library-section-title">Siswa Terajin Meminjam Buku</h2>
                        <DownloadButton
                            reportKey="siswa-terajin"
                            downloadingKey={downloadingKey}
                            onDownload={handleDownload}
                        />
                    </div>

                    {isLoading ? (
                        <BorrowerSkeletonList rows={6} />
                    ) : topBorrowers.length ? (
                        <div className="library-borrower-list">
                            {topBorrowers.map((item, index) => (
                                <div className="library-borrower-row" key={item.ID_SISWA_TETAP || item.NISN_SISWA || index}>
                                    <div
                                        className="library-avatar"
                                        style={{ background: topBorrowerColors[index % topBorrowerColors.length] }}
                                    >
                                        {initials(item.NAMA_SISWA_TETAP)}
                                    </div>
                                    <div className="min-w-0">
                                        <div className="library-borrower-name">{item.NAMA_SISWA_TETAP || "Anonim"}</div>
                                        <div className="library-borrower-meta">
                                            NISN: {item.NISN_SISWA || "-"}{item.kode_kelas ? ` / ${item.kode_kelas}` : ""}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="library-borrower-count">{formatNumber(item.total_peminjaman)}</div>
                                        <div className="library-borrower-unit">Pinjaman</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <EmptyBlock minHeight={348} />
                    )}
                </motion.section>

                <motion.div className="library-alert-stack" variants={dashboardItemVariants}>
                    <ColoredSummaryCard
                        title="Buku Terlambat"
                        value={summary.buku_terlambat}
                        color="#f59e0b"
                        icon={<AlertTriangle size={28} strokeWidth={2.4} />}
                    />
                    <ColoredSummaryCard
                        title="Belum Dikembalikan"
                        value={summary.buku_belum_dikembalikan ?? summary.buku_dipinjam}
                        color="#2563eb"
                        icon={<BookOpen size={28} strokeWidth={2.4} />}
                    />
                    <ColoredSummaryCard
                        title="Presensi Hari Ini"
                        value={summary.presensi_hari_ini}
                        color="#059669"
                        icon={<Users size={28} strokeWidth={2.4} />}
                    />
                    <ColoredSummaryCard
                        title="Booking Buku"
                        value={summary.booking_buku}
                        color="#e11d48"
                        icon={<CalendarDays size={28} strokeWidth={2.4} />}
                    />
                </motion.div>
            </div>
        </motion.div>
    );
}

export default DashboardPerpustakaan;
