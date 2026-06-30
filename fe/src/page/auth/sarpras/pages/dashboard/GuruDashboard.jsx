import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import api from "../../../../../api/sarpras/axiosInstance";
import { motion } from "framer-motion";
import { ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";

const fmt = (n) => (n == null ? "0" : Number(n).toLocaleString("id-ID"));

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { y: 12, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: "spring", stiffness: 120, damping: 18 },
  },
};

const SUMMARY_CARDS = [
  {
    key: "card1",
    label: "Total Peminjaman Saya",
    iconBg: "#eff6ff",
    iconColor: "#365f91",
    icon: (
      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
      </svg>
    ),
  },
  {
    key: "card2",
    label: "Peminjaman Aktif",
    iconBg: "#f0fdf4",
    iconColor: "#16a34a",
    icon: (
      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    key: "card3",
    label: "Menunggu Validasi",
    iconBg: "#fff7ed",
    iconColor: "#ea580c",
    icon: (
      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    key: "card4",
    label: "Laporan Kerusakan Saya",
    iconBg: "#fef2f2",
    iconColor: "#dc2626",
    icon: (
      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <circle cx="12" cy="12" r="9" strokeWidth="1.8" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8V12" />
        <circle cx="12" cy="16" r="1" fill="currentColor" />
      </svg>
    ),
  },
];

export default function GuruDashboard({ userTitle }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get("/dashboard/user")
      .then((response) => {
        setData(response.data);
        setLoading(false);
      })
      .catch((e) => {
        const status = e?.response?.status;
        setError(status ? `HTTP ${status}` : e.message || "Terjadi kesalahan");
        setLoading(false);
      });
  }, []);

  const s = data?.stat_cards || {};
  const chart1 = data?.chart1 || { title: "", data: [] };
  const chart2 = data?.chart2 || { title: "", data: [] };
  const aktivitas = data?.aktivitas_terbaru || [];

  const handleCardClick = (key) => {
    if (key === "card1" || key === "card2" || key === "card3") {
      navigate("/sarpras/peminjaman/daftar");
    } else if (key === "card4") {
      navigate("/sarpras/laporan-kerusakan");
    }
  };

  if (loading) {
    return (
      <motion.div initial="hidden" animate="visible" variants={containerVariants} className="boda-dashboard">
        <div className="boda-card" style={{ padding: "32px", textAlign: "center", color: "#64748b" }}>
          Menyinkronkan data aktivitas personal...
        </div>
      </motion.div>
    );
  }

  if (error) {
    return (
      <div className="boda-dashboard">
        <div className="boda-card" style={{ padding: 20, color: "#B91C1C", background: "#FEF2F2", border: "1px solid #FECACA" }}>
          Gagal memuat data: {error}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="boda-dashboard"
    >
      {/* ── Greeting ── */}
      <motion.div variants={itemVariants} style={{ marginBottom: 20 }}>
        <div style={{ color: "#334155", fontSize: 16 }}>
          {userTitle}
        </div>
      </motion.div>

      {/* ── SECTION 1: SUMMARY CARDS ── */}
      <motion.div variants={containerVariants} className="boda-grid boda-grid-4">
        {SUMMARY_CARDS.map((card) => (
          <motion.div
            key={card.key}
            variants={itemVariants}
            className="boda-info-box"
            style={{ cursor: "pointer" }}
            onClick={() => handleCardClick(card.key)}
          >
            <div
              className="boda-info-box-icon"
              style={{ backgroundColor: card.iconBg, color: card.iconColor }}
            >
              {card.icon}
            </div>
            <div className="boda-info-box-content">
              <div className="boda-info-box-text">{s[`label${card.key.slice(-1)}`] || card.label}</div>
              <div className="boda-info-box-number">{fmt(s[card.key] || 0)}</div>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* ── SECTION 2: CHARTS ── */}
      <motion.div variants={itemVariants} className="boda-section-gap">
        <div className="boda-monitoring-header">
          <span style={{ color: "#365f91" }}>
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 17a9 9 0 0118 0" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 17l4-4" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 17a2 2 0 104 0 2 2 0 00-4 0" />
            </svg>
          </span>
          <h3>Monitoring Aktivitas</h3>
        </div>
      </motion.div>
      <div className="boda-grid boda-grid-2">
        {/* CHART A: Status Peminjaman (Bar) */}
        <motion.div variants={itemVariants} className="boda-card">
          <div className="boda-card-header">
            <span style={{ color: "#eab308" }}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </span>
            <h4>{chart1.title}</h4>
          </div>
          <div className="boda-card-body">
            <div style={{ height: "280px", width: "100%" }}>
              {chart1.data?.length > 0 ? (
                <ResponsiveContainer>
                  <BarChart data={chart1.data} margin={{ top: 16, right: 24, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 11 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 11 }} />
                    <Tooltip cursor={{ fill: "#f8fafc" }} contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)", fontSize: "12px" }} />
                    <Bar dataKey="value" fill="#365f91" radius={[4, 4, 0, 0]} barSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontSize: "13px" }}>
                  Belum ada data status peminjaman
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* CHART B: Tren Peminjaman (Line) */}
        <motion.div variants={itemVariants} className="boda-card">
          <div className="boda-card-header">
            <span style={{ color: "#3b82f6" }}>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
              </svg>
            </span>
            <h4>{chart2.title}</h4>
          </div>
          <div className="boda-card-body">
            <div style={{ height: "280px", width: "100%" }}>
              {chart2.data?.length > 0 ? (
                <ResponsiveContainer>
                  <LineChart data={chart2.data} margin={{ top: 16, right: 24, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 11 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 11 }} />
                    <Tooltip contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)", fontSize: "12px" }} />
                    <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4, fill: "#3b82f6", strokeWidth: 2, stroke: "#FFF" }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontSize: "13px" }}>
                  Belum ada data tren peminjaman
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>

      {/* ── SECTION 3: RECENT ACTIVITIES ── */}
      <motion.div variants={itemVariants} className="boda-card boda-section-gap">
        <div className="boda-card-header">
          <span style={{ color: "#ef4444" }}>
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </span>
          <h4>Aktivitas Terbaru</h4>
        </div>
        <div className="boda-card-body">
          <div className="boda-table-wrapper">
            <table>
              <thead>
                <tr>
                  <th style={{ textAlign: "left" }}>Aktivitas</th>
                  <th style={{ textAlign: "right" }}>Waktu</th>
                </tr>
              </thead>
              <tbody>
                {aktivitas.length > 0 ? (
                  aktivitas.map((item, index) => (
                    <tr key={index}>
                      <td style={{ fontWeight: 500, color: "#111827" }}>{item.title}</td>
                      <td style={{ textAlign: "right", color: "#64748b", fontSize: 12 }}>{item.time}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="2" style={{ padding: "24px 8px", textAlign: "center", color: "#94a3b8", fontSize: "13px" }}>
                      Belum ada aktivitas terbaru
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
