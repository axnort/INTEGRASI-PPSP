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
    label: "Total Penjualan Aset",
    iconBg: "#eff6ff",
    iconColor: "#365f91",
    icon: (
      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    key: "card2",
    label: "Total Pembelian Bulan Ini",
    iconBg: "#f0fdf4",
    iconColor: "#16a34a",
    icon: (
      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
      </svg>
    ),
  },
  {
    key: "card3",
    label: "Total Transaksi Pembelian",
    iconBg: "#fff7ed",
    iconColor: "#ea580c",
    icon: (
      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
      </svg>
    ),
  },
  {
    key: "card4",
    label: "Total Aset Tersedia",
    iconBg: "#fef2f2",
    iconColor: "#7c3aed",
    icon: (
      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path d="M12 2L20 6.5V17.5L12 22L4 17.5V6.5L12 2Z" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M12 2V12M12 12L20 6.5M12 12L4 6.5" strokeWidth="1.8" />
      </svg>
    ),
  },
];

export default function BendaharaDashboard({ userTitle }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAlert, setShowAlert] = useState(true);
  const [builtActivities, setBuiltActivities] = useState(null);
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

  // Hybrid: filter API dulu, kalau habis (log HTTP semua) fallback build dari endpoint
  useEffect(() => {
    if (loading) return;

    const raw = data?.aktivitas_terbaru || [];
    const filtered = raw.filter(item => !item.title?.startsWith("["));
    if (filtered.length > 0) return; // API sudah bersih, pakai itu

    const buildActivities = async () => {
      try {
        const results = await Promise.allSettled([
          api.get("/tr-pembelian-inventaris"),
          api.get("/tr-penghapusan-inventaris"),
          api.get("/tr-laporan-kerusakan"),
        ]);

        const items = [];

        if (results[0].status === "fulfilled") {
          const list = results[0].value.data || [];
          (Array.isArray(list) ? list : []).slice(0, 6).forEach((p) => {
            const ref = p.ref_pembelian;
            const itemsBeli = Array.isArray(p.inventaris) ? p.inventaris : [];
            const namaBarang = itemsBeli.map(i => i.NAMA_INVENTARIS).filter(Boolean).join(", ");
            const nilai = itemsBeli.reduce((sum, i) => sum + Number(i.NILAI_INVENTARIS || 0), 0);
            const namaRef = ref?.NAMA_REF_PEMBELIAN || namaBarang || "-";
            const nominal = nilai > 0 ? ` — Rp ${nilai.toLocaleString("id-ID")}` : "";
            items.push({
              title: `Pembelian: ${namaRef}${nominal} — ${p.STATUS_PEMBELIAN || "Dibuat"}`,
              time: p.TGL_PESAN_INV,
            });
          });
        }

        if (results[1].status === "fulfilled") {
          const list = results[1].value.data || [];
          (Array.isArray(list) ? list : []).slice(0, 5).forEach((p) => {
            const inv = p.inventaris;
            const nama = inv?.NAMA_INVENTARIS || `#${p.ID_INVENTARIS}`;
            const nominal = p.NOMINAL_PENJUALAN > 0 ? ` — Rp ${Number(p.NOMINAL_PENJUALAN).toLocaleString("id-ID")}` : "";
            items.push({
              title: `${p.TGL_PENJUALAN_INV ? "Terjual" : "Dihapuskan"}: ${nama}${nominal}`,
              time: p.TGL_PENJUALAN_INV || p.TGL_PENGHAPUSAN_INV,
            });
          });
        }

        if (results[2].status === "fulfilled") {
          const list = results[2].value.data || [];
          (Array.isArray(list) ? list : []).slice(0, 4).forEach((r) => {
            const inv = r.inventaris;
            const nama = inv?.NAMA_INVENTARIS || `#${r.ID_INVENTARIS}`;
            items.push({
              title: `Laporan kerusakan: ${nama} — ${r.STATUS_LAPORAN_KERUSAKAN || "Dilapor"}`,
              time: r.TGL_LAPORAN_KERUSAKAN,
            });
          });
        }

        items.sort((a, b) => {
          if (!a.time && !b.time) return 0;
          if (!a.time) return 1;
          if (!b.time) return -1;
          return new Date(b.time).getTime() - new Date(a.time).getTime();
        });

        if (items.length > 0) setBuiltActivities(items.slice(0, 10));
      } catch (_) {}
    };

    buildActivities();
  }, [loading, data]);

  const s = data?.stat_cards || {};
  const chart1 = data?.chart1 || { title: "", data: [] };
  const chart2 = data?.chart2 || { title: "", data: [] };
  const filteredApi = (data?.aktivitas_terbaru || []).filter(item => !item.title?.startsWith("["));
  const aktivitas = filteredApi.length > 0 ? filteredApi : (builtActivities || []);
  const alerts = data?.alerts || [];

  const handleCardClick = (key) => {
    if (key === "card1") navigate("/sarpras/penjualan-aset");
    else if (key === "card2" || key === "card3") navigate("/sarpras/pembelian-inventaris");
    else if (key === "card4") navigate("/sarpras/data-aset");
  };

  if (loading) {
    return (
      <motion.div initial="hidden" animate="visible" variants={containerVariants} className="boda-dashboard">
        <div className="boda-card" style={{ padding: "32px", textAlign: "center", color: "#64748b" }}>
          Menyinkronkan data keuangan...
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

      {/* ── Alert Banner ── */}
      {alerts.length > 0 && showAlert && (
        <motion.div
          variants={itemVariants}
          style={{
            background: "#FCF5F5",
            border: "1px solid #E2D4D4",
            borderRadius: 8,
            padding: "12px 16px",
            marginBottom: 20,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 18 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0, flexWrap: "wrap" }}>
              <div
                style={{
                  width: 34, height: 34, borderRadius: 10,
                  background: "#BE123C", color: "#fff",
                  display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </div>
              <span style={{ padding: "4px 10px", borderRadius: 999, background: "#475569", color: "#fff", fontSize: 12, fontWeight: 700, flexShrink: 0 }}>
                Informasi
              </span>
              <div style={{ color: "#111827", fontSize: 15 }}>
                {alerts.map((a, i) => (
                  <div key={i}>{a}</div>
                ))}
              </div>
            </div>
            <button onClick={() => setShowAlert(false)} style={{ border: "none", background: "transparent", fontSize: 28, lineHeight: 1, color: "#881337", cursor: "pointer", flexShrink: 0 }}>
              ×
            </button>
          </div>
        </motion.div>
      )}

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
          <h3>Monitoring Keuangan</h3>
        </div>
      </motion.div>
      <div className="boda-grid boda-grid-2">
        {/* CHART A: Tren Biaya Pengeluaran (LineChart) */}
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
                  <LineChart data={chart1.data} margin={{ top: 16, right: 24, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 11 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 11 }} />
                    <Tooltip contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)", fontSize: "12px" }} />
                    <Line type="monotone" dataKey="value" stroke="#f59e0b" strokeWidth={3} dot={{ r: 4, fill: "#f59e0b", strokeWidth: 2, stroke: "#FFF" }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontSize: "13px" }}>
                  Belum ada data pengeluaran
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* CHART B: Status Transaksi Pembelian (BarChart) */}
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
                  <BarChart data={chart2.data} margin={{ top: 16, right: 24, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 11 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 11 }} />
                    <Tooltip cursor={{ fill: "#f8fafc" }} contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)", fontSize: "12px" }} />
                    <Bar dataKey="value" fill="#16a34a" radius={[4, 4, 0, 0]} barSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontSize: "13px" }}>
                  Belum ada data status pembelian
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
          <h4>Aktivitas Keuangan Terbaru</h4>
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
                      Belum ada aktivitas keuangan terbaru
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
