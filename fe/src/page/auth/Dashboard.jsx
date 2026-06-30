import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { Navigate, useNavigate } from "react-router";
import { getDashboardSummary, getDashboardCharts, getDashboardStatistik } from "../../api/dashboard-api.js";
import KepatuhanDonutChart from "../../components/KepatuhanDonutChart.jsx";
import QuickAccessSection from "../../components/QuickAccessSection.jsx";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";
import { ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, Legend } from "recharts";
import { useAlert } from "../../hooks/useAlert.js";

const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.08
        }
    }
};

const itemVariants = {
    hidden: { y: 12, opacity: 0 },
    visible: {
        y: 0,
        opacity: 1,
        transition: {
            type: "spring",
            stiffness: 120,
            damping: 18
        }
    }
};

/* ── Summary card config ── */
const SUMMARY_CARDS = [
    {
        key: "total_karyawan",
        label: "Total Karyawan",
        iconBg: "#eff6ff",
        iconColor: "#365f91",
        icon: (
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
        ),
    },
    {
        key: "pending_jurnal",
        label: "Jurnal Menunggu Validasi",
        iconBg: "#fff7ed",
        iconColor: "#ea580c",
        icon: (
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        ),
    },
    {
        key: "pending_evaluasi",
        label: "Evaluasi Mandiri Menunggu",
        iconBg: "#eff6ff",
        iconColor: "#3b82f6",
        icon: (
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
        ),
    },
    {
        key: "pkg_aktif",
        label: "PKG Periode Aktif",
        iconBg: "#f0fdf4",
        iconColor: "#16a34a",
        icon: (
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        ),
    },
];

function Dashboard() {
    const { user, loading, activeRole } = useAuth();
    const navigate = useNavigate();
    const alert = useAlert();

    const userMenuNames = user?.menus?.map(m => m.nama_menu) || [];

    const handleCardClick = (key) => {
        if (key === "total_karyawan") {
            if (userMenuNames.includes("karyawan_read")) {
                navigate("/sdm/karyawan");
            } else {
                alert.error("Anda tidak memiliki akses ke data unit karyawan.");
            }
        } else if (key === "pending_jurnal") {
            if (userMenuNames.includes("jurnal_guru_read")) {
                navigate("/sdm/daftar-jurnal-guru");
            } else if (userMenuNames.includes("jurnal_karyawan_read")) {
                navigate("/sdm/daftar-jurnal-karyawan");
            } else if (userMenuNames.includes("jurnal_manajemen_read")) {
                navigate("/sdm/daftar-jurnal-manajemen");
            } else if (userMenuNames.includes("jurnal_wali_read")) {
                navigate("/sdm/daftar-jurnal-wali");
            } else if (userMenuNames.includes("jurnal_guru_create")) {
                navigate("/sdm/jurnal-guru");
            } else if (userMenuNames.includes("jurnal_karyawan_create")) {
                navigate("/sdm/jurnal-karyawan");
            } else if (userMenuNames.includes("jurnal_manajemen_create")) {
                navigate("/sdm/jurnal-manajemen/create");
            } else if (userMenuNames.includes("jurnal_wali_kelas_create")) {
                navigate("/sdm/jurnal-wali-kelas/create");
            } else {
                alert.error("Anda tidak memiliki akses ke modul jurnal.");
            }
        } else if (key === "pending_evaluasi") {
            if (userMenuNames.includes("evaluasi_mandiri_read")) {
                navigate("/sdm/evaluasi-mandiri");
            } else if (userMenuNames.includes("evaluasi_mandiri_create")) {
                navigate("/sdm/evaluasi-mandiri/create");
            } else {
                alert.error("Anda tidak memiliki akses ke modul evaluasi mandiri.");
            }
        } else if (key === "pkg_aktif") {
            if (userMenuNames.includes("pkg_sign")) {
                navigate("/sdm/pkg/validasi");
            } else if (userMenuNames.includes("pkg_schedule")) {
                navigate("/sdm/pkg/jadwal");
            } else if (userMenuNames.includes("pkg_create")) {
                navigate("/sdm/pkg/create");
            } else {
                alert.error("Anda tidak memiliki akses ke modul PKG.");
            }
        }
    };

    const [isLoadingData, setIsLoadingData] = useState(true);
    const [summary, setSummary] = useState({
        total_karyawan: 0,
        pending_jurnal: 0,
        pending_evaluasi: 0,
        pkg_aktif: 0,
        recent_activities: [],
    });

    const [charts, setCharts] = useState({
        jabatan: [],
        trend_jurnal: [],
    });

    const [isLoadingStatistik, setIsLoadingStatistik] = useState(true);
    const [statistikData, setStatistikData] = useState(null);

    useEffect(() => {
        if (!user) return;

        const fetchDashboardData = async () => {
            setIsLoadingData(true);

            try {
                const [summaryRes, chartsRes] = await Promise.all([
                    getDashboardSummary().catch(() => null),
                    getDashboardCharts().catch(() => null),
                ]);

                // Fetch secara paralel tapi dipisah agar tidak menggagalkan fetching utama jika 403
                getDashboardStatistik().then((res) => {
                    if (res?.data) setStatistikData(res.data);
                }).catch(() => {
                    setStatistikData(null); // Jika 403 atau error, kita hide component
                }).finally(() => {
                    setIsLoadingStatistik(false);
                });

                if (summaryRes?.data) {
                    setSummary({
                        total_karyawan: summaryRes.data.total_karyawan || 0,
                        pending_jurnal: summaryRes.data.pending_jurnal || 0,
                        pending_evaluasi: summaryRes.data.pending_evaluasi || 0,
                        pkg_aktif: summaryRes.data.pkg_aktif || 0,
                        recent_activities: summaryRes.data.recent_activities || [],
                    });
                }

                if (chartsRes?.data) {
                    setCharts({
                        jabatan: chartsRes.data.jabatan || [],
                        trend_jurnal: chartsRes.data.trend_jurnal || [],
                    });
                }
            } catch (error) {
                console.error("Gagal mengambil data dashboard:", error);
            } finally {
                setIsLoadingData(false);
            }
        };

        fetchDashboardData();
    }, [user]);

    if (loading) {
        return <div className="p-8 text-center text-slate-500">Memuat autentikasi...</div>;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    const getStatusBadgeClass = (status) => {
        if (status === 'Sudah Divalidasi' || status === 'Sudah Ditandatangani') return 'boda-badge boda-badge-success';
        if (status === 'Ditolak') return 'boda-badge boda-badge-danger';
        return 'boda-badge boda-badge-warning';
    };

    return (
        <motion.div
            initial="hidden"
            animate="visible"
            variants={containerVariants}
            className="boda-dashboard"
        >
            {isLoadingData ? (
                <div className="boda-card" style={{ padding: '32px', textAlign: 'center', color: '#64748b' }}>
                    Menyinkronkan data pemantauan real-time...
                </div>
            ) : (
                <>
                    {/* ── SECTION 1: INFO-BOX SUMMARY CARDS ── */}
                    <motion.div variants={containerVariants} className="boda-grid boda-grid-4">
                        {SUMMARY_CARDS.map((card) => (
                            <motion.div
                                key={card.key}
                                variants={itemVariants}
                                className="boda-info-box"
                                style={{ cursor: 'pointer' }}
                                onClick={() => handleCardClick(card.key)}
                            >
                                <div
                                    className="boda-info-box-icon"
                                    style={{ backgroundColor: card.iconBg, color: card.iconColor }}
                                >
                                    {card.icon}
                                </div>
                                <div className="boda-info-box-content">
                                    <div className="boda-info-box-text">{card.label}</div>
                                    <div className="boda-info-box-number">{summary[card.key]}</div>
                                </div>
                            </motion.div>
                        ))}
                    </motion.div>

                    {/* ── SECTION: QUICK ACCESS ── */}
                    <motion.div variants={itemVariants} className="boda-section-gap">
                        <QuickAccessSection
                            userMenus={userMenuNames}
                            roleKey={activeRole?.id_jabatan || 'global'}
                        />
                    </motion.div>

                    {/* ── SECTION 2: CHARTS ── */}
                    <motion.div variants={itemVariants} className="boda-section-gap">
                        <div className="boda-monitoring-header">
                            <span style={{ color: '#365f91' }}>
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 17a9 9 0 0118 0" />
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 17l4-4" />
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M10 17a2 2 0 104 0 2 2 0 00-4 0" />
                                </svg>
                            </span>
                            <h3>Monitoring Performa</h3>
                        </div>
                    </motion.div>
                    <div className="boda-grid boda-grid-2">
                        {/* CHART A: BAR CHART JABATAN */}
                        <motion.div variants={itemVariants} className="boda-card">
                            <div className="boda-card-header">
                                <span style={{ color: '#eab308' }}>
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                                </span>
                                <h4>Sebaran Karyawan Berdasarkan Jabatan</h4>
                            </div>
                            <div className="boda-card-body">
                                <div style={{ height: '300px', width: '100%' }}>
                                    {charts.jabatan.length > 0 ? (
                                        <ResponsiveContainer>
                                            <PieChart>
                                                <Pie
                                                    data={charts.jabatan}
                                                    dataKey="jumlah"
                                                    nameKey="nama_jabatan"
                                                    cx="40%"
                                                    cy="50%"
                                                    innerRadius={70}
                                                    outerRadius={100}
                                                    paddingAngle={3}
                                                    stroke="none"
                                                >
                                                    {charts.jabatan.map((entry, index) => {
                                                        const COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#6366f1', '#f43f5e', '#84cc16', '#0ea5e9', '#d946ef', '#f97316', '#06b6d4', '#eab308'];
                                                        return <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />;
                                                    })}
                                                </Pie>
                                                <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontSize: '12px' }} />
                                                <Legend 
                                                    layout="vertical" 
                                                    verticalAlign="middle" 
                                                    align="right"
                                                    wrapperStyle={{ fontSize: '11px', maxHeight: '280px', overflowY: 'auto', right: 0 }}
                                                />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    ) : (
                                        <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '13px' }}>
                                            Belum ada data grafik jabatan
                                        </div>
                                    )}
                                </div>
                            </div>
                        </motion.div>

                        {/* CHART B: LINE CHART TREND JURNAL */}
                        <motion.div variants={itemVariants} className="boda-card">
                            <div className="boda-card-header">
                                <span style={{ color: '#3b82f6' }}>
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" /></svg>
                                </span>
                                <h4>Trend Penyelesaian Jurnal (6 Bulan Terakhir)</h4>
                            </div>
                            <div className="boda-card-body">
                                <div style={{ height: '280px', width: '100%' }}>
                                    {charts.trend_jurnal.length > 0 ? (
                                        <ResponsiveContainer>
                                            <LineChart data={charts.trend_jurnal} margin={{ top: 16, right: 24, left: 0, bottom: 4 }}>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                                <XAxis dataKey="bulan" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                                                <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontSize: '12px' }} />
                                                <Line type="monotone" dataKey="jumlah_jurnal" stroke="#f1ad1e" strokeWidth={3} dot={{ r: 4, fill: "#f1ad1e", strokeWidth: 2, stroke: "#FFF" }} activeDot={{ r: 6 }} />
                                            </LineChart>
                                        </ResponsiveContainer>
                                    ) : (
                                        <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '13px' }}>
                                            Belum ada data tren jurnal bulanan
                                        </div>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    </div>

                    {/* ── SECTION 3: RECENT ACTIVITIES TABLE ── */}
                    <motion.div variants={itemVariants} className="boda-card boda-section-gap">
                        <div className="boda-card-header">
                            <span style={{ color: '#ef4444' }}>
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                            </span>
                            <h4>Pemantauan Pengajuan Terbaru</h4>
                        </div>
                        <div className="boda-card-body">
                            <div className="boda-table-wrapper">
                                <table>
                                    <thead>
                                        <tr>
                                            <th style={{ textAlign: 'left' }}>Tgl Diserahkan</th>
                                            <th style={{ textAlign: 'left' }}>Nama Karyawan</th>
                                            <th style={{ textAlign: 'left' }}>Cakupan / Target Laporan</th>
                                            <th style={{ textAlign: 'right' }}>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {summary.recent_activities.length > 0 ? (
                                            summary.recent_activities.map((item, index) => (
                                                <tr key={index}>
                                                    <td style={{ color: '#475569', fontWeight: 500 }}>{item.tgl_penyerahan}</td>
                                                    <td style={{ fontWeight: 700, color: '#111827' }}>{item.nama_karyawan}</td>
                                                    <td style={{ color: '#64748b' }}>{item.jenis_laporan}</td>
                                                    <td style={{ textAlign: 'right' }}>
                                                        <span className={getStatusBadgeClass(item.status)}>
                                                            {item.status}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan="4" style={{ padding: '24px 8px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>
                                                    Belum ada data aktivitas terkini
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </motion.div>
                </>
            )}

            {/* ── SECTION: STATISTIK KEPATUHAN (MANAJEMEN) ── */}
            {!isLoadingStatistik && statistikData && (
                <motion.div variants={itemVariants} className="boda-section-gap">
                    <div className="boda-monitoring-header">
                        <span style={{ color: '#365f91' }}>
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                        </span>
                        <h3>Monitoring Jurnal & Evaluasi</h3>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {/* Section Jurnal */}
                        <div className="boda-section-card">
                            <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span className="boda-accent-bar" style={{ backgroundColor: '#f1ad1e' }}></span>
                                Statistik Pembuatan Jurnal
                            </h4>
                            <div className="boda-grid boda-grid-3">
                                <KepatuhanDonutChart
                                    title="Total SDM"
                                    data={statistikData.statistik_jurnal.total}
                                    color="#f1ad1e"
                                />
                                <KepatuhanDonutChart
                                    title="Guru"
                                    data={statistikData.statistik_jurnal.guru}
                                    color="#f1ad1e"
                                />
                                <KepatuhanDonutChart
                                    title="Karyawan"
                                    data={statistikData.statistik_jurnal.karyawan}
                                    color="#f1ad1e"
                                />
                            </div>
                        </div>

                        {/* Section Evaluasi */}
                        <div className="boda-section-card">
                            <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span className="boda-accent-bar" style={{ backgroundColor: '#3b82f6' }}></span>
                                Statistik Evaluasi Mandiri
                            </h4>
                            <div className="boda-grid boda-grid-3">
                                <KepatuhanDonutChart
                                    title="Total SDM"
                                    data={statistikData.statistik_evaluasi.total}
                                    color="#3b82f6"
                                />
                                <KepatuhanDonutChart
                                    title="Guru"
                                    data={statistikData.statistik_evaluasi.guru}
                                    color="#3b82f6"
                                />
                                <KepatuhanDonutChart
                                    title="Karyawan"
                                    data={statistikData.statistik_evaluasi.karyawan}
                                    color="#3b82f6"
                                />
                            </div>
                        </div>
                    </div>
                </motion.div>
            )}

        </motion.div>
    );
}

export default Dashboard;
