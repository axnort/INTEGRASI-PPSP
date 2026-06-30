import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { getDashboardPengembangan } from "../../api/dashboard-api.js";
import { useAlert } from "../../hooks/useAlert.js";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";

function SkeletonCard() {
    return (
        <div style={{
            backgroundColor: "#fff",
            borderRadius: "var(--radius-large)",
            padding: "var(--space-3)",
            border: "1px solid #E5E7EB",
            animation: "pulse 1.5s ease-in-out infinite"
        }}>
            <div style={{ height: "16px", backgroundColor: "#E2E8F0", borderRadius: "var(--radius-small)", width: "50%", marginBottom: "8px" }} />
            <div style={{ height: "32px", backgroundColor: "#E2E8F0", borderRadius: "var(--radius-small)", width: "33%", marginTop: "16px" }} />
        </div>
    );
}

function SkeletonChart() {
    return (
        <div style={{
            backgroundColor: "#fff",
            borderRadius: "var(--radius-large)",
            padding: "var(--space-3)",
            border: "1px solid #E5E7EB",
            height: "300px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            animation: "pulse 1.5s ease-in-out infinite"
        }}>
            <div style={{ width: "160px", height: "160px", backgroundColor: "#E2E8F0", borderRadius: "999px", marginBottom: "16px" }} />
            <div style={{ display: "flex", gap: "var(--space-3)" }}>
                <div style={{ width: "64px", height: "12px", backgroundColor: "#E2E8F0", borderRadius: "var(--radius-small)" }} />
                <div style={{ width: "64px", height: "12px", backgroundColor: "#E2E8F0", borderRadius: "var(--radius-small)" }} />
            </div>
        </div>
    );
}

function SummaryCard({ title, subtitle, value, icon, iconBg = "#EFF6FF", iconColor = "var(--brand-primary-500)" }) {
    return (
        <div style={{
            backgroundColor: "#fff",
            borderRadius: "var(--radius-large)",
            padding: "var(--space-3)",
            border: "1px solid #E5E7EB",
            position: "relative",
            overflow: "hidden",
            transition: "box-shadow 0.2s ease"
        }}
            onMouseEnter={e => e.currentTarget.style.boxShadow = "var(--elevation-2)"}
            onMouseLeave={e => e.currentTarget.style.boxShadow = "none"}
        >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                    <h3 className="text-body-small text-low-em" style={{ margin: 0 }}>{title}</h3>
                    {subtitle && (
                        <p style={{ fontSize: "12px", color: "#94A3B8", marginTop: "4px", marginBottom: 0 }}>{subtitle}</p>
                    )}
                    <h2 style={{ fontSize: "30px", fontWeight: 800, color: "#1E293B", marginTop: "12px", marginBottom: 0 }}>{value}</h2>
                </div>
                <div style={{
                    padding: "12px",
                    borderRadius: "var(--radius-medium)",
                    backgroundColor: iconBg,
                    color: iconColor,
                    flexShrink: 0
                }}>
                    {icon}
                </div>
            </div>
        </div>
    );
}

function DistributionPieChart({ title, data, colors }) {
    const total = data.reduce((sum, item) => sum + item.value, 0);

    const CustomTooltip = ({ active, payload }) => {
        if (active && payload && payload.length) {
            const d = payload[0].payload;
            const percentage = total > 0 ? ((d.value / total) * 100).toFixed(1) : 0;
            return (
                <div style={{
                    backgroundColor: "#fff",
                    border: "1px solid #E5E7EB",
                    boxShadow: "var(--elevation-2)",
                    borderRadius: "var(--radius-medium)",
                    padding: "12px",
                    fontSize: "13px"
                }}>
                    <p style={{ fontWeight: 600, color: "#1E293B", margin: 0 }}>{d.name}</p>
                    <p style={{ color: "#64748B", margin: "4px 0 0 0" }}>
                        Jumlah: <span style={{ fontWeight: 700 }}>{d.value}</span>
                    </p>
                    <p style={{ color: "#64748B", margin: 0 }}>
                        Partisipasi: <span style={{ fontWeight: 700 }}>{percentage}%</span>
                    </p>
                </div>
            );
        }
        return null;
    };

    return (
        <div style={{
            backgroundColor: "#fff",
            borderRadius: "var(--radius-large)",
            border: "1px solid #E5E7EB",
            padding: "var(--space-3)",
            display: "flex",
            flexDirection: "column",
            height: "100%",
            transition: "box-shadow 0.2s ease"
        }}
            onMouseEnter={e => e.currentTarget.style.boxShadow = "var(--elevation-2)"}
            onMouseLeave={e => e.currentTarget.style.boxShadow = "none"}
        >
            <h4 style={{
                fontSize: "16px",
                fontWeight: 700,
                color: "#1E293B",
                margin: "0 0 var(--space-3) 0",
                paddingBottom: "12px",
                borderBottom: "1px solid #F1F5F9"
            }}>
                {title}
            </h4>

            {total === 0 ? (
                <div style={{
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#94A3B8",
                    fontSize: "14px",
                    padding: "48px 0"
                }}>
                    Belum ada data partisipasi
                </div>
            ) : (
                <div style={{ position: "relative", width: "100%", height: "220px" }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={data}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={85}
                                paddingAngle={5}
                                dataKey="value"
                            >
                                {data.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                                ))}
                            </Pie>
                            <Tooltip content={<CustomTooltip />} />
                            <Legend
                                verticalAlign="bottom"
                                height={36}
                                iconType="circle"
                                wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                    {/* Center Text */}
                    <div style={{
                        position: "absolute",
                        inset: 0,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        pointerEvents: "none",
                        paddingBottom: "32px"
                    }}>
                        <span style={{ fontSize: "24px", fontWeight: 800, color: "#1E293B" }}>{total}</span>
                        <span style={{ fontSize: "10px", color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.05em" }}>Total</span>
                    </div>
                </div>
            )}
        </div>
    );
}

export default function PengembanganSDM() {
    const { user } = useAuth();
    const alert = useAlert();
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);

    const fetchData = async () => {
        try {
            setLoading(true);
            const res = await getDashboardPengembangan();
            setData(res.data);
        } catch (err) {
            alert.error(err.message || "Gagal memuat data pengembangan SDM.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const chartColors = ["#f1ad1e", "#3b82f6"]; // Guru (Yellow), Karyawan (Blue)

    return (
        <div style={{ padding: "0", display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
            {loading ? (
                <>
                    {/* Skeleton Summary Cards */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "var(--space-3)" }}>
                        {[1, 2, 3, 4].map(i => <SkeletonCard key={i} />)}
                    </div>
                    {/* Skeleton Charts */}
                    <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "var(--space-3)" }}>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-3)" }}>
                            <SkeletonChart />
                            <SkeletonChart />
                        </div>
                        <div style={{
                            backgroundColor: "#fff",
                            borderRadius: "var(--radius-large)",
                            padding: "var(--space-3)",
                            border: "1px solid #E5E7EB",
                            height: "300px",
                            animation: "pulse 1.5s ease-in-out infinite"
                        }} />
                    </div>
                </>
            ) : data && (
                <>
                    {/* SUMMARY CARDS */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "var(--space-3)" }}>
                        <SummaryCard
                            title="Total Pelatihan"
                            subtitle="Semua Periode"
                            value={data.pelatihan.total_all_time}
                            iconBg="#FFFBEB"
                            iconColor="#F59E0B"
                            icon={<svg width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>}
                        />
                        <SummaryCard
                            title="Total Prestasi"
                            subtitle="Semua Periode"
                            value={data.prestasi.total_all_time}
                            iconBg="#ECFDF5"
                            iconColor="#10B981"
                            icon={<svg width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>}
                        />
                        <SummaryCard
                            title="Guru Mengikuti Pelatihan"
                            subtitle={`Semester ${data.periode.semester} ${data.periode.tahun_ajaran}`}
                            value={data.pelatihan.periode_aktif.guru}
                            iconBg="#EFF6FF"
                            iconColor="#3B82F6"
                            icon={<svg width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>}
                        />
                        <SummaryCard
                            title="Prestasi Terkini"
                            subtitle={`Semester ${data.periode.semester} ${data.periode.tahun_ajaran}`}
                            value={data.prestasi.periode_aktif.total}
                            iconBg="#EEF2FF"
                            iconColor="#6366F1"
                            icon={<svg width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" /></svg>}
                        />
                    </div>

                    {/* MAIN CONTENT GRID */}
                    <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "var(--space-3)" }}>

                        {/* CHARTS */}
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-3)" }}>
                            <DistributionPieChart
                                title="Distribusi Peserta Pelatihan"
                                data={[
                                    { name: "Guru", value: data.pelatihan.periode_aktif.guru },
                                    { name: "Karyawan", value: data.pelatihan.periode_aktif.karyawan }
                                ]}
                                colors={chartColors}
                            />
                            <DistributionPieChart
                                title="Distribusi Capaian Prestasi"
                                data={[
                                    { name: "Guru", value: data.prestasi.periode_aktif.guru },
                                    { name: "Karyawan", value: data.prestasi.periode_aktif.karyawan }
                                ]}
                                colors={chartColors}
                            />
                        </div>

                        {/* RECENT PRESTASI */}
                        <div style={{
                            backgroundColor: "#fff",
                            borderRadius: "var(--radius-large)",
                            border: "1px solid #E5E7EB",
                            padding: "var(--space-3)",
                            display: "flex",
                            flexDirection: "column",
                            height: "100%",
                            transition: "box-shadow 0.2s ease"
                        }}
                            onMouseEnter={e => e.currentTarget.style.boxShadow = "var(--elevation-2)"}
                            onMouseLeave={e => e.currentTarget.style.boxShadow = "none"}
                        >
                            <div style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                marginBottom: "var(--space-3)",
                                paddingBottom: "12px",
                                borderBottom: "1px solid #F1F5F9"
                            }}>
                                <h4 style={{ fontSize: "16px", fontWeight: 700, color: "#1E293B", margin: 0 }}>Prestasi Terbaru</h4>
                                <span style={{
                                    fontSize: "11px",
                                    fontWeight: 700,
                                    backgroundColor: "#EEF2FF",
                                    color: "#6366F1",
                                    padding: "4px 10px",
                                    borderRadius: "999px",
                                    textTransform: "uppercase",
                                    letterSpacing: "0.05em"
                                }}>
                                    Top 5
                                </span>
                            </div>

                            <div style={{ flex: 1, overflowY: "auto", paddingRight: "8px", display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
                                {data.prestasi.recent.length === 0 ? (
                                    <div style={{
                                        height: "100%",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        color: "#94A3B8",
                                        fontSize: "14px",
                                        textAlign: "center",
                                        padding: "40px 0"
                                    }}>
                                        Belum ada prestasi <br /> yang dilaporkan periode ini.
                                    </div>
                                ) : (
                                    data.prestasi.recent.map((item, idx) => (
                                        <div key={idx} style={{ display: "flex", gap: "var(--space-3)" }}>
                                            <div style={{ position: "relative", marginTop: "4px" }}>
                                                <div style={{
                                                    width: "32px",
                                                    height: "32px",
                                                    borderRadius: "999px",
                                                    backgroundColor: "#EEF2FF",
                                                    border: "1px solid #E0E7FF",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    flexShrink: 0,
                                                    position: "relative",
                                                    zIndex: 1,
                                                    color: "#6366F1"
                                                }}>
                                                    <svg width="16" height="16" fill="currentColor" viewBox="0 0 20 20">
                                                        <path fillRule="evenodd" d="M10 2a1 1 0 01.832.445l2.455 3.682 4.397.639a1 1 0 01.554 1.706l-3.181 3.102.75 4.379a1 1 0 01-1.45 1.054L10 14.83l-3.931 2.068a1 1 0 01-1.45-1.054l.75-4.379-3.181-3.102a1 1 0 01.554-1.706l4.397-.639 2.455-3.682A1 1 0 0110 2z" clipRule="evenodd" />
                                                    </svg>
                                                </div>
                                                {idx !== data.prestasi.recent.length - 1 && (
                                                    <div style={{
                                                        position: "absolute",
                                                        top: "32px",
                                                        left: "50%",
                                                        marginLeft: "-1px",
                                                        width: "2px",
                                                        height: "calc(100% + 16px)",
                                                        backgroundColor: "#F1F5F9"
                                                    }} />
                                                )}
                                            </div>
                                            <div style={{
                                                flex: 1,
                                                backgroundColor: "#F8FAFC",
                                                borderRadius: "var(--radius-medium)",
                                                padding: "12px",
                                                border: "1px solid #F1F5F9",
                                                transition: "all 0.2s ease"
                                            }}
                                                onMouseEnter={e => {
                                                    e.currentTarget.style.backgroundColor = "rgba(238,242,255,0.3)";
                                                    e.currentTarget.style.borderColor = "#E0E7FF";
                                                }}
                                                onMouseLeave={e => {
                                                    e.currentTarget.style.backgroundColor = "#F8FAFC";
                                                    e.currentTarget.style.borderColor = "#F1F5F9";
                                                }}
                                            >
                                                <h5 style={{
                                                    fontSize: "14px",
                                                    fontWeight: 700,
                                                    color: "#1E293B",
                                                    margin: 0,
                                                    overflow: "hidden",
                                                    display: "-webkit-box",
                                                    WebkitLineClamp: 2,
                                                    WebkitBoxOrient: "vertical"
                                                }} title={item.nama}>{item.nama}</h5>
                                                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px", marginTop: "8px", fontSize: "12px", color: "var(--text-low-emphasis)" }}>
                                                    <span style={{ display: "flex", alignItems: "center", gap: "4px", fontWeight: 600 }}>
                                                        <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                                                        {item.karyawan}
                                                    </span>
                                                    <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                                                        <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                                                        {item.tanggal}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                    </div>
                </>
            )}

            <style>{`
                @keyframes pulse {
                    0%, 100% { opacity: 1; }
                    50% { opacity: 0.5; }
                }
            `}</style>
        </div>
    );
}
