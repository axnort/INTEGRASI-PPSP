import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import api from "../../../../../api/sarpras/axiosInstance";
import { motion } from "framer-motion";
import { ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";

const fmt = (n) => (n == null ? "0" : Number(n).toLocaleString("id-ID"));

const dayName = () => {
  const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const now = new Date();
  const d = days[now.getDay()];
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
  ][now.getMonth()];
  return `${d}, ${dd} ${mm} ${now.getFullYear()}`;
};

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
    key: "total_aset",
    label: "Total Aset",
    iconBg: "#eff6ff",
    iconColor: "#365f91",
    icon: (
      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path d="M12 2L20 6.5V17.5L12 22L4 17.5V6.5L12 2Z" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M12 2V12M12 12L20 6.5M12 12L4 6.5" strokeWidth="1.8" />
      </svg>
    ),
  },
  {
    key: "peminjaman_aktif",
    label: "Peminjaman Aktif",
    iconBg: "#f0fdf4",
    iconColor: "#16a34a",
    icon: (
      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 21V19C16 17.3431 14.6569 16 13 16H7C5.34315 16 4 17.3431 4 19V21" />
        <circle cx="10" cy="8" r="4" strokeWidth="1.8" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 21V19.5C20 18.1193 19.0609 16.9586 17.786 16.6211" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.5 4.62109C15.7749 4.95861 16.714 6.11929 16.714 7.5C16.714 8.88071 15.7749 10.0414 14.5 10.3789" />
      </svg>
    ),
  },
  {
    key: "mutasi_proses",
    label: "Aset Tanpa Ruangan",
    iconBg: "#fff7ed",
    iconColor: "#ea580c",
    icon: (
      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7H19M19 7L15.5 3.5M19 7L15.5 10.5" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17H5M5 17L8.5 13.5M5 17L8.5 20.5" />
      </svg>
    ),
  },
  {
    key: "laporan_kerusakan",
    label: "Laporan Kerusakan",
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

export default function AdminDashboard({ userTitle }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showPeminjamanAlert, setShowPeminjamanAlert] = useState(true);
  const [builtActivities, setBuiltActivities] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get("/dashboard")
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

  // Opsi 2: Build aktivitas dari multi endpoint Sarpras (fallback karena filter ACTOR_ROLE di /dashboard kosong)
  useEffect(() => {
    if (loading) return;

    const buildActivities = async () => {
      try {
        const results = await Promise.allSettled([
          api.get("/tr-peminjaman-inventaris"),
          api.get("/tr-laporan-kerusakan"),
          api.get("/tr-penempatan-inventaris"),
          api.get("/tr-stock-opname"),
        ]);

        const items = [];

        // Peminjaman
        if (results[0].status === "fulfilled") {
          const list = results[0].value.data || [];
          (Array.isArray(list) ? list : []).slice(0, 5).forEach((p) => {
            const status = p.STATUS_PEMINJAMAN_INV || "Diajukan";
            items.push({
              title: `Peminjaman #${p.ID_TR_PEMINJAMAN_INV} — ${status}`,
              time: p.TGL_MULAI_PINJAM,
            });
          });
        }

        // Laporan Kerusakan
        if (results[1].status === "fulfilled") {
          const list = results[1].value.data || [];
          (Array.isArray(list) ? list : []).slice(0, 5).forEach((r) => {
            const inv = r.inventaris;
            const nama = inv?.NAMA_INVENTARIS || `#${r.ID_INVENTARIS}`;
            items.push({
              title: `Laporan kerusakan: ${nama}`,
              time: r.TGL_LAPORAN_KERUSAKAN,
            });
          });
        }

        // Mutasi / Penempatan
        if (results[2].status === "fulfilled") {
          const list = results[2].value.data || [];
          (Array.isArray(list) ? list : []).slice(0, 5).forEach((p) => {
            const inv = p.inventaris;
            const ruang = p.ruang;
            const namaInv = inv?.NAMA_INVENTARIS || `#${p.ID_INVENTARIS}`;
            const namaRuang = ruang?.NAMA_RUANG || `#${p.ID_RUANG}`;
            items.push({
              title: `Mutasi: ${namaInv} → ${namaRuang}`,
              time: p.TGL_PENEMPATAN,
            });
          });
        }

        // Stock Opname
        if (results[3].status === "fulfilled") {
          const list = results[3].value.data || [];
          (Array.isArray(list) ? list : []).slice(0, 5).forEach((s) => {
            const inv = s.inventaris;
            const nama = inv?.NAMA_INVENTARIS || `#${s.ID_INVENTARIS}`;
            items.push({
              title: `Stock Opname: ${nama}`,
              time: s.TGL_STOCK_OPNAME,
            });
          });
        }

        // Sort by waktu (desc), ambil 10 terbaru
        items.sort((a, b) => {
          if (!a.time && !b.time) return 0;
          if (!a.time) return 1;
          if (!b.time) return -1;
          return new Date(b.time).getTime() - new Date(a.time).getTime();
        });

        setBuiltActivities(items.slice(0, 10));
      } catch (_) {
        // Silent fail — fallback tetap ke aktivitas dari API
      }
    };

    buildActivities();
  }, [loading]);

  const s = data?.stat_cards || {};
  const chart = data?.chart_aset_masuk_keluar || [];
  const kategori = data?.chart_distribusi_kategori || [];
  const aktivitas = builtActivities || data?.aktivitas_terbaru || [];
  const alert = data?.alert || {};

  const countPeminjaman = Number(s?.peminjaman_menunggu || 0);
  const countTerlambat = Number(alert?.peminjaman_terlambat || 0);
  const hasPeminjamanWarning = countPeminjaman > 0 || countTerlambat > 0;

  const peminjamanParts = [];
  if (countPeminjaman > 0) peminjamanParts.push(<span key="p"><span style={{ color: "#9F1239", fontWeight: 600 }}>{fmt(countPeminjaman)} peminjaman</span> belum diverifikasi</span>);
  if (countTerlambat > 0) peminjamanParts.push(<span key="t"><span style={{ color: "#9F1239", fontWeight: 600 }}>{fmt(countTerlambat)} peminjaman</span> lewat batas waktu</span>);

  if (loading) {
    return (
      <motion.div initial="hidden" animate="visible" variants={containerVariants} className="boda-dashboard">
        <div className="boda-card" style={{ padding: "32px", textAlign: "center", color: "#64748b" }}>
          Menyinkronkan data dashboard...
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

  const handleCardClick = (key) => {
    if (key === "total_aset") navigate("/sarpras/data-aset");
    else if (key === "peminjaman_aktif") navigate("/sarpras/peminjaman/daftar");
    else if (key === "mutasi_proses") navigate("/sarpras/mutasi", { state: { filterNoRoom: true } });
    else if (key === "laporan_kerusakan") navigate("/sarpras/laporan-kerusakan");
  };

  const getStatusBadgeClass = (status) => {
    const s = (status || "").toLowerCase();
    if (s === "diverifikasi" || s === "selesai") return "boda-badge boda-badge-success";
    if (s === "ditolak") return "boda-badge boda-badge-danger";
    return "boda-badge boda-badge-warning";
  };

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
          {userTitle || `Selamat datang — ${dayName()}`}
        </div>
      </motion.div>

      {/* ── Alert Peminjaman ── */}
      {hasPeminjamanWarning && showPeminjamanAlert && (
        <motion.div
          variants={itemVariants}
          style={{
            background: "#FCF5F5",
            border: "1px solid #E2D4D4",
            borderRadius: 8,
            padding: "12px 16px",
            marginBottom: 20,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 18,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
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
              Peminjaman
            </span>
            <div style={{ color: "#111827", fontSize: 16 }}>
              Terdapat{" "}
              {peminjamanParts.length === 1 && peminjamanParts[0]}
              {peminjamanParts.length === 2 && <>{peminjamanParts[0]} dan {peminjamanParts[1]}</>}.
            </div>
          </div>
          <button onClick={() => setShowPeminjamanAlert(false)} style={{ border: "none", background: "transparent", fontSize: 28, lineHeight: 1, color: "#881337", cursor: "pointer" }}>
            ×
          </button>
        </motion.div>
      )}

      {/* ── SECTION 1: SUMMARY CARDS ── */}
      <motion.div variants={containerVariants} className="boda-grid boda-grid-4">
        {SUMMARY_CARDS.map((card) => {
          let sub = null;
          if (card.key === "total_aset") sub = `+${fmt(s.aset_bulan_ini || 0)} bulan ini`;
          else if (card.key === "peminjaman_aktif") sub = `${fmt(s.peminjaman_menunggu || 0)} menunggu validasi`;
          else if (card.key === "mutasi_proses") sub = "perlu penempatan segera";
          else if (card.key === "laporan_kerusakan") sub = `${fmt(s.kerusakan_belum_ditangani || 0)} menunggu validasi`;

          return (
            <motion.div
              key={card.key}
              variants={itemVariants}
              className="boda-info-box"
              style={{ cursor: "pointer" }}
              onClick={() => handleCardClick(card.key)}
            >
              <div className="boda-info-box-icon" style={{ backgroundColor: card.iconBg, color: card.iconColor }}>
                {card.icon}
              </div>
              <div className="boda-info-box-content">
                <div className="boda-info-box-text">{card.label}</div>
                <div className="boda-info-box-number">{fmt(s[card.key] || 0)}</div>
                {sub && (
                  <div style={{ fontSize: 11, fontWeight: 600, color: "#F97316", marginTop: 2 }}>
                    {sub}
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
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
          <h3>Monitoring Performa</h3>
        </div>
      </motion.div>
      <div className="boda-grid boda-grid-2">
        {/* CHART A: Distribusi Kategori */}
        <motion.div variants={itemVariants} className="boda-card">
          <div className="boda-card-header">
            <span style={{ color: "#eab308" }}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </span>
            <h4>Distribusi Kategori Aset</h4>
          </div>
          <div className="boda-card-body">
            <div style={{ height: "280px", width: "100%" }}>
              {kategori.length > 0 ? (
                <ResponsiveContainer>
                  <BarChart data={kategori} margin={{ top: 16, right: 24, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 11 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 11 }} />
                    <Tooltip cursor={{ fill: "#f8fafc" }} contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)", fontSize: "12px" }} />
                    <Bar dataKey="total" fill="#365f91" radius={[4, 4, 0, 0]} barSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontSize: "13px" }}>
                  Belum ada data kategori aset
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* CHART B: Aset Masuk & Keluar */}
        <motion.div variants={itemVariants} className="boda-card">
          <div className="boda-card-header">
            <span style={{ color: "#3b82f6" }}>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
              </svg>
            </span>
            <h4>Aset Masuk & Keluar (7 Bulan Terakhir)</h4>
          </div>
          <div className="boda-card-body">
            <div style={{ display: "flex", justifyContent: "center", gap: 18, marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 14, height: 14, borderRadius: "50%", background: "#10B981" }} />
                <span style={{ fontSize: 14, color: "#1F2937" }}>Masuk</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 14, height: 14, borderRadius: "50%", background: "#F59E0B" }} />
                <span style={{ fontSize: 14, color: "#1F2937" }}>Keluar</span>
              </div>
            </div>
            <div style={{ height: "280px", width: "100%" }}>
              {chart.length > 0 ? (
                <ResponsiveContainer>
                  <LineChart data={chart} margin={{ top: 16, right: 24, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 11 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 11 }} />
                    <Tooltip contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)", fontSize: "12px" }} />
                    <Line type="monotone" dataKey="masuk" stroke="#10B981" strokeWidth={3} dot={{ r: 4, fill: "#10B981", strokeWidth: 2, stroke: "#FFF" }} activeDot={{ r: 6 }} />
                    <Line type="monotone" dataKey="keluar" stroke="#F59E0B" strokeWidth={3} dot={{ r: 4, fill: "#F59E0B", strokeWidth: 2, stroke: "#FFF" }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontSize: "13px" }}>
                  Belum ada data aset masuk & keluar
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
          <h4>Aktivitas Terbaru Sarpras</h4>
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
