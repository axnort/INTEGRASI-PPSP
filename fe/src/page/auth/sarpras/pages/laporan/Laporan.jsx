import { useState, useRef, useCallback, useMemo } from "react";
import {
  Area,
  AreaChart,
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
import api from "../../../../../api/sarpras/axiosInstance";
import { useAuth } from "../../../../../hooks/sarpras/useAuth";

const CHART_COLORS = ["#1e3a5f", "#0f9e75", "#f59e0b", "#dc2626", "#2563eb", "#7c3aed", "#0891b2", "#be123c"];

function formatRupiah(value) {
  return `Rp ${Number(value || 0).toLocaleString("id-ID")}`;
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("id-ID");
}

function getMonthKey(value) {
  const date = parseDateTime(value);
  if (!date) return "Tanpa Tanggal";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthLabel(monthKey) {
  if (monthKey === "Tanpa Tanggal") return monthKey;
  const [year, month] = monthKey.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleDateString("id-ID", { month: "short", year: "numeric" });
}

function getWeekKey(value) {
  const date = parseDateTime(value);
  if (!date) return "Tanpa Tanggal";
  const yearStart = new Date(date.getFullYear(), 0, 1);
  const dayOffset = Math.floor((date - yearStart) / 86400000);
  const week = Math.ceil((dayOffset + yearStart.getDay() + 1) / 7);
  return `${date.getFullYear()}-W${String(week).padStart(2, "0")}`;
}

function ChartCard({ title, children, className = "" }) {
  return (
    <div className={`card shadow-sm border-0 mb-3 ${className}`}>
      <div className="card-header bg-white fw-semibold">{title}</div>
      <div className="card-body">{children}</div>
    </div>
  );
}

const LAPORAN_MENU = [
  { id: "posisi", label: "Posisi Barang per Ruangan", roles: ["s", "ks"], caption: "Menampilkan posisi barang berdasarkan ruangan" },
  { id: "mutasi", label: "Histori Perpindahan Inventaris", roles: ["s", "ks"], caption: "Menampilkan asal dan tujuan ruangan berdasarkan jangka waktu tertentu" },
  { id: "peminjaman", label: "Rekapitulasi Peminjaman", roles: ["s", "ks"], caption: "Menampilkan peminjam dan inventaris/ruangan yang dipinjam berdasarkan jangka waktu tertentu" },
  { id: "kerusakan", label: "Laporan Kerusakan", roles: ["s", "ks", "b"], caption: "Menampilkan NIP Pelapor, nama inventaris/ruangan yang rusak, dan tindak lanjut perbaikan" },
  { id: "stockopname", label: "Hasil Stock Opname", roles: ["s", "ks"], caption: "Menampilkan data yang diambil dari status terakhir inventaris" },
  { id: "penghapusan", label: "Penghapusan Inventaris", roles: ["s", "ks"], caption: "Menampilkan data yang diambil dari transaksi penghapusan inventaris" },
  { id: "penjualan", label: "Penjualan per Bulan/Kategori", roles: ["s", "ks", "b"], caption: "Menampilkan laporan penjualan unit per barang per kategori" },
];

function exportCSV(rows, filename) {
  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename + ".csv"; a.click();
  URL.revokeObjectURL(url);
}

function extractKeteranganText(keterangan) {
  if (!keterangan) return "—";
  try {
    const parsed = JSON.parse(keterangan);
    if (parsed && typeof parsed === "object" && parsed.text) {
      return parsed.text;
    }
    return keterangan;
  } catch {
    return keterangan;
  }
}

function parseDateTime(value) {
  if (!value) return null;
  const dt = new Date(String(value).replace(" ", "T"));
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function getMutasiStatus(item, nowMs = Date.now()) {
  const tgl = parseDateTime(item?.TGL_PENEMPATAN);
  if (tgl && nowMs < tgl.getTime()) return "Belum Mulai";
  return "Berlangsung";
}

// Komponen Reusable untuk Header Tabel yang bisa di-Sort
const SortableTH = ({ label, sortKey, sortConfig, onSort }) => {
  const isActive = sortConfig.key === sortKey;
  return (
    <th style={{ cursor: 'pointer', whiteSpace: 'nowrap', userSelect: 'none' }} onClick={() => onSort(sortKey)}>
      {label} {isActive ? (sortConfig.direction === 'asc' ? '?' : '?') : '?'}
    </th>
  );
};

// Fungsi Utility untuk Sorting array
function sortItems(items, sort, inventaris = []) {
  if (!sort.key) return items;
  return [...items].sort((a, b) => {
    let va = a[sort.key]; 
    let vb = b[sort.key];
    
    if (sort.key === 'NAMA_INVENTARIS') {
        va = inventaris.find(i => i.ID_INVENTARIS === a.ID_INVENTARIS)?.NAMA_INVENTARIS || "";
        vb = inventaris.find(i => i.ID_INVENTARIS === b.ID_INVENTARIS)?.NAMA_INVENTARIS || "";
    }
    
    if (!va) va = ""; if (!vb) vb = "";
    if (typeof va === 'string') va = va.toLowerCase();
    if (typeof vb === 'string') vb = vb.toLowerCase();
    
    if (va < vb) return sort.direction === 'asc' ? -1 : 1;
    if (va > vb) return sort.direction === 'asc' ? 1 : -1;
    return 0;
  });
}

function getKategoriAset(inv) {
  return inv?.kategori_barang?.NAMA_KAT_BARANG || inv?.NAMA_KATEGORI || inv?.KATEGORI || inv?.KATEGORI_ASET || "Kategori Lainnya";
}

// Utility untuk group data by Kategori
function groupByKategori(data, inventaris) {
  const map = new Map();
  data.forEach((item) => {
     const inv = inventaris.find(i => i.ID_INVENTARIS === item.ID_INVENTARIS);
     const key = getKategoriAset(inv);
     const collection = map.get(key);
     if (!collection) map.set(key, [item]);
     else collection.push(item);
  });
  return Array.from(map.entries()).map(([kategori, items]) => ({ kategori, items }));
}

// Utility untuk group data by Ruangan
function groupByRuangan(data, ruangan) {
  const map = new Map();
  data.forEach((item) => {
     const key = item.ID_RUANG;
     const collection = map.get(key);
     if (!collection) map.set(key, [item]);
     else collection.push(item);
  });
  
  // Convert to array with room info
  return Array.from(map.entries()).map(([idRuang, items]) => {
    const ruang = ruangan.find(r => r.ID_RUANG === idRuang);
    return { ruangan: ruang || { NAMA_RUANG: "Ruangan Tidak Dikenal" }, items };
  });
}

function DateFilter({ tglMulai, tglAkhir, onChange, onApply, loading }) {
  return (
    <div className="d-flex flex-wrap gap-2 mb-3">
      <div className="col-md-6" style={{ flex: 1, minWidth: '150px' }}>
        <label>Dari Tanggal</label>
        <input type="date" value={tglMulai} onChange={e => onChange("tglMulai", e.target.value)} />
      </div>
      <div className="col-md-6" style={{ flex: 1, minWidth: '150px' }}>
        <label>Sampai Tanggal</label>
        <input type="date" value={tglAkhir} min={tglMulai} onChange={e => onChange("tglAkhir", e.target.value)} />
      </div>
      <button className="btn btn-sm btn-primary" onClick={onApply} disabled={loading}>{loading ? "Memuat..." : "Tampilkan"}</button>
    </div>
  );
}

/* --- Helper: PDF preview & export (landscape, tabel) --- */
function generatePDFHTML({ title, subtitle, headers, rows, summaryCards = [] }) {
  const today = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  const summaryHTML = summaryCards.length > 0
    ? `<div class="summary-cards">${summaryCards.map(s => `<div class="summary-card"><div class="summary-label">${s.label}</div><div class="summary-value">${s.value}</div></div>`).join("")}</div>`
    : "";
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<title>${title}</title>
<style>
  @page { size: landscape; margin: 15mm 20mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Roboto', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1a2947; background: #fff; padding: 0; }
  .report-container { max-width: 100%; }
  .report-header { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #1e3a5f; padding-bottom: 16px; margin-bottom: 20px; }
  .report-header-left h1 { font-size: 20px; font-weight: 800; color: #1e3a5f; margin-bottom: 2px; }
  .report-header-left h2 { font-size: 14px; font-weight: 600; color: #475569; }
  .report-header-right { text-align: right; font-size: 11px; color: #64748b; }
  .report-header-right .institution { font-size: 13px; font-weight: 700; color: #1e3a5f; }
  .summary-cards { display: flex; gap: 16px; margin-bottom: 20px; flex-wrap: wrap; }
  .summary-card { background: #f4f7fb; border-radius: 8px; padding: 12px 18px; min-width: 160px; border: 1px solid #e2e8f0; }
  .summary-label { font-size: 10px; color: #64748b; text-transform: uppercase; letter-spacing: .05em; font-weight: 600; margin-bottom: 4px; }
  .summary-value { font-size: 18px; font-weight: 700; color: #1e3a5f; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 20px; }
  thead th { background: #1e3a5f; color: #fff; padding: 8px 12px; text-align: left; font-weight: 600; font-size: 10px; text-transform: uppercase; letter-spacing: .03em; white-space: nowrap; }
  tbody td { padding: 7px 12px; border-bottom: 1px solid #e8edf4; color: #374151; vertical-align: top; }
  tbody tr:nth-child(even) td { background: #f8fafc; }
  tbody tr:hover td { background: #eef4fb; }
  .text-mono { font-family: 'Courier New', monospace; font-size: 10px; color: #94a3b8; }
  .text-right { text-align: right; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 10px; font-size: 9px; font-weight: 600; }
  .text-bg-success { background: #e1f5ee; color: #085041; }
  .text-bg-warning { background: #faeeda; color: #633806; }
  .text-bg-danger { background: #fcebeb; color: #791f1f; }
  .text-bg-info { background: #e6f1fb; color: #0c447c; }
  .text-bg-secondary { background: #f1efe8; color: #5f5e5a; }
  .empty-row td { text-align: center; padding: 30px; color: #94a3b8; font-style: italic; }
  .report-footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 30px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 10px; color: #94a3b8; }
  .signature-block { text-align: center; min-width: 180px; }
  .signature-line { border-bottom: 1px solid #374151; width: 180px; margin: 50px auto 6px; }
  .signature-name { font-size: 11px; color: #374151; font-weight: 600; }
  .signature-title { font-size: 10px; color: #64748b; }
  .section-title { font-size: 13px; font-weight: 700; color: #1e3a5f; padding: 10px 0 6px; border-bottom: 2px solid #e8edf4; margin-bottom: 8px; margin-top: 16px; }
  @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } .no-print { display: none !important; } }
</style>
</head>
<body>
<div class="report-container">
  <div class="report-header">
    <div class="report-header-left">
      <h1>${title}</h1>
      <h2>${subtitle || "Sistem Manajemen Sarana dan Prasarana"}</h2>
    </div>
    <div class="report-header-right">
      <div class="institution">SMK / Instansi Pendidikan</div>
      <div>Dicetak: ${today}</div>
    </div>
  </div>
  ${summaryHTML}
  <table>
    <thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead>
    <tbody>
      ${rows.length === 0
        ? `<tr class="empty-row"><td colspan="${headers.length}">Tidak ada data untuk periode yang dipilih</td></tr>`
        : rows.map((row) => `<tr>${row.map(cell => `<td>${cell}</td>`).join("")}</tr>`).join("")}
    </tbody>
  </table>
  <div class="report-footer">
    <div>Total: ${rows.length} data &nbsp;|&nbsp; Dicetak pada ${today}</div>
    <div class="signature-block">
      <div class="signature-line"></div>
      <div class="signature-name">(&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;)</div>
      <div class="signature-title">Koor. Sarana Prasarana</div>
    </div>
  </div>
</div>
</body>
</html>`;
}

function generateMultiSectionPDFHTML({ title, subtitle, sections, summaryCards = [] }) {
  const today = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  const summaryHTML = summaryCards.length > 0
    ? `<div class="summary-cards">${summaryCards.map(s => `<div class="summary-card"><div class="summary-label">${s.label}</div><div class="summary-value">${s.value}</div></div>`).join("")}</div>`
    : "";
  const sectionsHTML = sections.map(sec => `
    <div class="section-title">${sec.title} <span style="font-weight:400;color:#64748b;font-size:11px">(${sec.rows.length} item)</span></div>
    <table>
      <thead><tr>${sec.headers.map(h => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>
        ${sec.rows.length === 0
          ? `<tr class="empty-row"><td colspan="${sec.headers.length}">Tidak ada data</td></tr>`
          : sec.rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join("")}</tr>`).join("")}
      </tbody>
    </table>
  `).join("");
  const totalItems = sections.reduce((sum, s) => sum + s.rows.length, 0);
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<title>${title}</title>
<style>
  @page { size: landscape; margin: 15mm 20mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Roboto', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1a2947; background: #fff; padding: 0; }
  .report-container { max-width: 100%; }
  .report-header { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #1e3a5f; padding-bottom: 16px; margin-bottom: 20px; }
  .report-header-left h1 { font-size: 20px; font-weight: 800; color: #1e3a5f; margin-bottom: 2px; }
  .report-header-left h2 { font-size: 14px; font-weight: 600; color: #475569; }
  .report-header-right { text-align: right; font-size: 11px; color: #64748b; }
  .report-header-right .institution { font-size: 13px; font-weight: 700; color: #1e3a5f; }
  .summary-cards { display: flex; gap: 16px; margin-bottom: 20px; flex-wrap: wrap; }
  .summary-card { background: #f4f7fb; border-radius: 8px; padding: 12px 18px; min-width: 160px; border: 1px solid #e2e8f0; }
  .summary-label { font-size: 10px; color: #64748b; text-transform: uppercase; letter-spacing: .05em; font-weight: 600; margin-bottom: 4px; }
  .summary-value { font-size: 18px; font-weight: 700; color: #1e3a5f; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 10px; }
  thead th { background: #1e3a5f; color: #fff; padding: 8px 12px; text-align: left; font-weight: 600; font-size: 10px; text-transform: uppercase; letter-spacing: .03em; white-space: nowrap; }
  tbody td { padding: 7px 12px; border-bottom: 1px solid #e8edf4; color: #374151; vertical-align: top; }
  tbody tr:nth-child(even) td { background: #f8fafc; }
  tbody tr:hover td { background: #eef4fb; }
  .text-mono { font-family: 'Courier New', monospace; font-size: 10px; color: #94a3b8; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 10px; font-size: 9px; font-weight: 600; }
  .text-bg-success { background: #e1f5ee; color: #085041; }
  .text-bg-warning { background: #faeeda; color: #633806; }
  .text-bg-danger { background: #fcebeb; color: #791f1f; }
  .text-bg-info { background: #e6f1fb; color: #0c447c; }
  .text-bg-secondary { background: #f1efe8; color: #5f5e5a; }
  .empty-row td { text-align: center; padding: 30px; color: #94a3b8; font-style: italic; }
  .section-title { font-size: 13px; font-weight: 700; color: #1e3a5f; padding: 10px 0 6px; border-bottom: 2px solid #e8edf4; margin-bottom: 8px; margin-top: 16px; }
  .report-footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 30px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 10px; color: #94a3b8; }
  .signature-block { text-align: center; min-width: 180px; }
  .signature-line { border-bottom: 1px solid #374151; width: 180px; margin: 50px auto 6px; }
  .signature-name { font-size: 11px; color: #374151; font-weight: 600; }
  .signature-title { font-size: 10px; color: #64748b; }
  @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } .no-print { display: none !important; } }
</style>
</head>
<body>
<div class="report-container">
  <div class="report-header">
    <div class="report-header-left">
      <h1>${title}</h1>
      <h2>${subtitle || "Sistem Manajemen Sarana dan Prasarana"}</h2>
    </div>
    <div class="report-header-right">
      <div class="institution">SMK / Instansi Pendidikan</div>
      <div>Dicetak: ${today}</div>
    </div>
  </div>
  ${summaryHTML}
  ${sectionsHTML}
  <div class="report-footer">
    <div>Total: ${totalItems} data &nbsp;|&nbsp; Dicetak pada ${today}</div>
    <div class="signature-block">
      <div class="signature-line"></div>
      <div class="signature-name">(&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;)</div>
      <div class="signature-title">Koor. Sarana Prasarana</div>
    </div>
  </div>
</div>
</body>
</html>`;
}

/* --- PDF Preview Modal --- */
function PDFPreviewModal({ html, onClose, title }) {
  const iframeRef = useRef(null);

  const handlePrint = useCallback(() => {
    const iframe = iframeRef.current;
    if (iframe && iframe.contentWindow) {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    }
  }, []);

  if (!html) return null;

  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const blobUrl = URL.createObjectURL(blob);

  return (
    <div className="position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-flex align-items-center justify-content-center p-3" style={{ zIndex: 2000 }} onClick={onClose}>
      <div className="bg-white rounded shadow-lg p-4 w-100" style={{ maxWidth: 960, maxHeight: "90vh", overflowY: "auto" }} onClick={e => e.stopPropagation()}>
        <div className="d-flex align-items-center justify-content-between gap-3 mb-3">
          <div>
            <h2>Preview Laporan</h2>
            <p>{title}</p>
          </div>
          <div className="d-flex align-items-center gap-2">
            <button className="btn btn-primary btn-sm" onClick={handlePrint}>
              Cetak / Simpan PDF
            </button>
            <button className="btn btn-sm btn-outline-secondary" onClick={onClose}>x</button>
          </div>
        </div>
        <div className="p-3 flex-grow-1 overflow-auto">
          <iframe
            ref={iframeRef}
            src={blobUrl}
            title="PDF Preview"
            className="w-100 border rounded bg-white"
            onLoad={() => URL.revokeObjectURL(blobUrl)}
          />
        </div>
        <div className="border-top p-3 text-muted small">
          <span>Klik "Cetak / Simpan PDF" lalu pilih "Save as PDF" pada dialog printer untuk mengekspor sebagai file PDF</span>
        </div>
      </div>
    </div>
  );
}

/* --- Export button component --- */
function ExportButton({ onPreviewPDF }) {
  return (
    <div className="d-flex flex-wrap gap-2 my-3">
      <button className="btn btn-sm btn-danger" onClick={onPreviewPDF}>
        <i className="bi bi-file-earmark-pdf" aria-hidden="true"></i> Preview & Export PDF
      </button>
    </div>
  );
}

/* -------------------------------------------------------
   LAP-1: Posisi barang per ruangan
   ------------------------------------------------------- */
function LapPosisi() {
  const [inventaris, setInventaris] = useState([]);
  const [penempatan, setPenempatan] = useState([]);
  const [ruangan, setRuangan] = useState([]);
  const [filter, setFilter] = useState({ tglMulai: "", tglAkhir: "" });
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [loading, setLoading] = useState(false);
  const [applied, setApplied] = useState(false);
  const [pdfHtml, setPdfHtml] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [inv, pen, rua] = await Promise.all([api.get("/mst-inventaris"), api.get("/tr-penempatan-inventaris"), api.get("/mst-ruang")]);
      let pData = Array.isArray(pen.data) ? pen.data : [];
      const fromDate = filter.tglMulai ? new Date(`${filter.tglMulai}T00:00:00`) : null;
      const toDate = filter.tglAkhir ? new Date(`${filter.tglAkhir}T23:59:59`) : null;
      if (fromDate || toDate) {
        pData = pData.filter(p => {
          const tgl = parseDateTime(p.TGL_PENEMPATAN);
          return tgl && (!fromDate || tgl >= fromDate) && (!toDate || tgl <= toDate);
        });
      }
      setInventaris(Array.isArray(inv.data) ? inv.data : []);
      setPenempatan(pData); setRuangan(Array.isArray(rua.data) ? rua.data : []);
      setApplied(true);
    } catch { } finally { setLoading(false); }
  };

  const handleSort = (key) => setSortConfig(s => ({ key, direction: s.key === key && s.direction === 'asc' ? 'desc' : 'asc' }));

  const rows = useMemo(() => {
    return ruangan.map(r => {
      let items = penempatan.filter(p => p.ID_RUANG === r.ID_RUANG);
      items = sortItems(items, sortConfig, inventaris);
      return { ruangan: r, items };
    }).filter(r => r.items.length > 0);
  }, [ruangan, penempatan, sortConfig, inventaris]);

  const totalItems = rows.reduce((sum, r) => sum + r.items.length, 0);
  const roomChartData = useMemo(() => {
    return rows
      .map(r => ({
        ruangan: r.ruangan.NAMA_RUANG || "Ruangan Tidak Dikenal",
        total: r.items.length,
      }))
      .sort((a, b) => b.total - a.total);
  }, [rows]);

  const doPreviewPDF = () => {
    const periodText = filter.tglMulai && filter.tglAkhir ? `Periode: ${filter.tglMulai} s/d ${filter.tglAkhir}` : "Semua periode";
    const sections = rows.map(r => ({
      title: r.ruangan.NAMA_RUANG,
      headers: ["No", "ID Inventaris", "Nama Inventaris", "Kode", "Kondisi", "Status", "Tgl Penempatan"],
      rows: r.items.map((p, idx) => {
        const inv = inventaris.find(i => i.ID_INVENTARIS === p.ID_INVENTARIS);
        return [
          idx + 1,
          `<span class="text-mono">${p.ID_INVENTARIS}</span>`,
          inv?.NAMA_INVENTARIS || "—",
          `<span class="text-mono">${inv?.KODE_INVENTARIS || "—"}</span>`,
          inv?.KONDISI_TERAKHIR_INV || "—",
          inv?.STATUS_INV || "—",
          p.TGL_PENEMPATAN
        ];
      })
    }));
    setPdfHtml(generateMultiSectionPDFHTML({
      title: "Laporan Posisi Barang per Ruangan", subtitle: periodText, sections,
      summaryCards: [ { label: "Total Ruangan", value: rows.length }, { label: "Total Inventaris Aktif", value: totalItems } ]
    }));
  };

  return (
    <div>
      <DateFilter tglMulai={filter.tglMulai} tglAkhir={filter.tglAkhir} onChange={(k, v) => setFilter(p => ({ ...p, [k]: v }))} onApply={load} loading={loading} />
      
      {/* 1. Pesan jika tombol "Tampilkan" belum diklik */}
      {!applied && (
        <div style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>
          <p>Silakan klik "Tampilkan" untuk melihat data</p>
        </div>
      )}

      {/* 2. Pesan jika tombol "Tampilkan" SUDAH diklik tapi Data Kosong */}
      {applied && rows.length === 0 && (
        <div style={{ padding: "40px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "8px", margin: "16px 0" }}>
          <p style={{ fontSize: "14px", margin: 0 }}>Tidak ada data posisi inventaris untuk filter yang dipilih</p>
        </div>
      )}

      {/* 3. Tampilkan Data Jika Ada */}
      {applied && rows.length > 0 && (
        <>
          <div style={{ display: "flex", gap: 12, margin: "16px 0", flexWrap: "wrap" }}>
            <div className="card shadow-sm border-0 p-3 mb-3"><div className="text-muted small">Total Ruangan</div><div className="h4 mb-0 fw-bold">{rows.length}</div></div>
            <div className="card shadow-sm border-0 p-3 mb-3"><div className="text-muted small">Total Inventaris Aktif</div><div className="h4 mb-0 fw-bold">{totalItems}</div></div>
          </div>

          <ExportButton onPreviewPDF={doPreviewPDF} />
          
          {rows.map(r => (
            <div key={r.ruangan.ID_RUANG} className="card shadow-sm border-0 mb-3">
              <div className="card-header bg-white fw-semibold d-flex flex-wrap align-items-center justify-content-between gap-2">{r.ruangan.NAMA_RUANG} <span className="badge text-bg-secondary">{r.items.length} item</span></div>
              <div className="table-responsive"><table className="table table-striped-even table-hover align-middle mb-0">
                <thead><tr>
                  <th>ID</th>
                  <SortableTH label="Nama Inventaris" sortKey="NAMA_INVENTARIS" sortConfig={sortConfig} onSort={handleSort} />
                  <th>Kode</th><th>Kondisi</th><th>Status</th>
                  <SortableTH label="Tgl Penempatan" sortKey="TGL_PENEMPATAN" sortConfig={sortConfig} onSort={handleSort} />
                </tr></thead>
                <tbody>{r.items.map(p => { const inv = inventaris.find(i => i.ID_INVENTARIS === p.ID_INVENTARIS); return (
                  <tr key={p.ID_PENEMPATAN}><td className="font-monospace text-secondary">{p.ID_INVENTARIS}</td><td>{inv?.NAMA_INVENTARIS || "—"}</td><td className="font-monospace text-secondary">{inv?.KODE_INVENTARIS || "—"}</td><td><span className={`badge ${inv?.KONDISI_TERAKHIR_INV === "Baik" ? "text-bg-success" : inv?.KONDISI_TERAKHIR_INV === "Hilang" ? "text-bg-danger" : inv?.KONDISI_TERAKHIR_INV === "Rusak" ? "text-bg-warning" : "text-bg-secondary"}`}>{inv?.KONDISI_TERAKHIR_INV || "—"}</span></td><td>{inv?.STATUS_INV || "—"}</td><td>{p.TGL_PENEMPATAN}</td></tr>
                ); })}</tbody>
              </table></div>
            </div>
          ))}
        </>
      )}
      
      <PDFPreviewModal html={pdfHtml} onClose={() => setPdfHtml(null)} title="Laporan Posisi Barang per Ruangan" />
    </div>
  );
}

/* -------------------------------------------------------
   LAP-2: Histori perpindahan inventaris (GROUP BY RUANGAN)
   ------------------------------------------------------- */
function LapMutasi() {
  const [data, setData] = useState([]);
  const [inventaris, setInventaris] = useState([]);
  const [ruangan, setRuangan] = useState([]);
  const [filter, setFilter] = useState({ tglMulai: "", tglAkhir: "" });
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [loading, setLoading] = useState(false);
  const [applied, setApplied] = useState(false);
  const [pdfHtml, setPdfHtml] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [pen, inv, rua] = await Promise.all([api.get("/tr-penempatan-inventaris"), api.get("/mst-inventaris"), api.get("/mst-ruang")]);
      let d = Array.isArray(pen.data) ? pen.data : [];
      const fromDate = filter.tglMulai ? new Date(`${filter.tglMulai}T00:00:00`) : null;
      const toDate = filter.tglAkhir ? new Date(`${filter.tglAkhir}T23:59:59`) : null;
      if (fromDate || toDate) {
        d = d.filter(p => {
          const tgl = parseDateTime(p.TGL_PENEMPATAN);
          return tgl && (!fromDate || tgl >= fromDate) && (!toDate || tgl <= toDate);
        });
      }
      setData(d); setInventaris(Array.isArray(inv.data) ? inv.data : []); setRuangan(Array.isArray(rua.data) ? rua.data : []);
      setApplied(true);
    } catch { } finally { setLoading(false); }
  };

  const handleSort = (key) => setSortConfig(s => ({ key, direction: s.key === key && s.direction === 'asc' ? 'desc' : 'asc' }));

  const groupedByRuangan = useMemo(() => {
    return groupByRuangan(data, ruangan).map(g => ({
      ...g,
      items: sortItems(g.items, sortConfig, inventaris)
    }));
  }, [data, ruangan, sortConfig, inventaris]);

  const doPreviewPDF = () => {
    const periodText = filter.tglMulai && filter.tglAkhir ? `Periode: ${filter.tglMulai} s/d ${filter.tglAkhir}` : "Semua periode";
    const sections = groupedByRuangan.map(g => ({
      title: g.ruangan.NAMA_RUANG,
      headers: ["No", "ID", "Inventaris", "Ruangan", "Tgl Penempatan", "Kondisi Inventaris"],
      rows: g.items.map((d, idx) => {
        const inv = inventaris.find(i => i.ID_INVENTARIS === d.ID_INVENTARIS);
        const kondisi = inv?.KONDISI_TERAKHIR_INV || d.KONDISI_TERAKHIR_INV || "—";
        return [ idx + 1, `<span class="text-mono">${d.ID_PENEMPATAN}</span>`, inv?.NAMA_INVENTARIS || `#${d.ID_INVENTARIS}`, g.ruangan?.NAMA_RUANG || d.ID_RUANG || "—", d.TGL_PENEMPATAN, kondisi ];
      })
    }));
    setPdfHtml(generateMultiSectionPDFHTML({
      title: "Laporan Histori Perpindahan Inventaris", subtitle: periodText, sections,
      summaryCards: [ { label: "Total Perpindahan", value: data.length }, { label: "Total Ruangan", value: groupedByRuangan.length } ]
    }));
  };

  return (
    <div>
      <DateFilter tglMulai={filter.tglMulai} tglAkhir={filter.tglAkhir} onChange={(k, v) => setFilter(p => ({ ...p, [k]: v }))} onApply={load} loading={loading} />
      
      {/* 1. Pesan jika tombol "Tampilkan" belum diklik */}
      {!applied && (
        <div style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>
          <p>Silakan klik "Tampilkan" untuk melihat data</p>
        </div>
      )}

      {/* 2. Pesan jika tombol "Tampilkan" SUDAH diklik tapi Data Kosong */}
      {applied && groupedByRuangan.length === 0 && (
        <div style={{ padding: "40px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "8px", margin: "16px 0" }}>
          <p style={{ fontSize: "14px", margin: 0 }}>Tidak ada data perpindahan inventaris untuk filter yang dipilih</p>
        </div>
      )}

      {/* 3. Tampilkan Data Jika Ada */}
      {applied && groupedByRuangan.length > 0 && (
        <>
          <div style={{ display: "flex", gap: 12, margin: "16px 0", flexWrap: "wrap" }}>
            <div className="card shadow-sm border-0 p-3 mb-3"><div className="text-muted small">Total Perpindahan</div><div className="h4 mb-0 fw-bold">{data.length}</div></div>
            <div className="card shadow-sm border-0 p-3 mb-3"><div className="text-muted small">Sedang Berlangsung</div><div className="h4 mb-0 fw-bold">{data.filter(d => getMutasiStatus(d) === "Berlangsung").length}</div></div>
          </div>

          <ExportButton onPreviewPDF={doPreviewPDF} />
          
          {groupedByRuangan.map(group => (
            <div key={group.ruangan.ID_RUANG} className="card shadow-sm border-0 mb-3">
              <div className="card-header bg-white fw-semibold d-flex flex-wrap align-items-center justify-content-between gap-2">Ruangan Tujuan: {group.ruangan.NAMA_RUANG} <span className="badge text-bg-secondary">{group.items.length} item</span></div>
              <div className="table-responsive"><table className="table table-striped-even table-hover align-middle mb-0">
                <thead><tr>
                  <th>ID</th>
                  <SortableTH label="Inventaris" sortKey="NAMA_INVENTARIS" sortConfig={sortConfig} onSort={handleSort} />
                  <th>Ruangan</th>
                  <SortableTH label="Tgl Penempatan" sortKey="TGL_PENEMPATAN" sortConfig={sortConfig} onSort={handleSort} />
                  <th>Kondisi Inventaris</th>
                </tr></thead>
                <tbody>
                  {group.items.map(d => {
                    const inv = inventaris.find(i => i.ID_INVENTARIS === d.ID_INVENTARIS);
                    const kondisi = inv?.KONDISI_TERAKHIR_INV || d.KONDISI_TERAKHIR_INV || "—";
                    return (
                      <tr key={d.ID_PENEMPATAN}><td className="font-monospace text-secondary">{d.ID_PENEMPATAN}</td><td>{inv?.NAMA_INVENTARIS || `#${d.ID_INVENTARIS}`}</td><td>{group.ruangan?.NAMA_RUANG || d.ID_RUANG || "—"}</td><td>{d.TGL_PENEMPATAN}</td><td><span className={`badge ${kondisi === "Baik" ? "text-bg-success" : kondisi === "Rusak" ? "text-bg-warning" : kondisi === "Hilang" ? "text-bg-danger" : "text-bg-secondary"}`}>{kondisi}</span></td></tr>
                    );
                  })}
                </tbody>
              </table></div>
            </div>
          ))}
        </>
      )}
      
      <PDFPreviewModal html={pdfHtml} onClose={() => setPdfHtml(null)} title="Laporan Histori Perpindahan Inventaris" />
    </div>
  );
}

/* -------------------------------------------------------
   LAP-3: Rekapitulasi Peminjaman (Selesai + KPI Peminjam Terbanyak)
   ------------------------------------------------------- */
function LapPeminjaman() {
  const [data, setData] = useState([]);
  const [filter, setFilter] = useState({ 
    tglMulai: "", 
    tglAkhir: "",
    status: "SELESAI" 
  });
  const [sortConfig, setSortConfig] = useState({ key: 'TGL_SELESAI_PINJAM', direction: 'desc' });
  const [loading, setLoading] = useState(false);
  const [applied, setApplied] = useState(false); // ? Tambahkan state applied
  const [pdfHtml, setPdfHtml] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      // tgl_mulai/tgl_akhir tidak dikirim ke API (BE tidak handle),
      // filter tanggal dilakukan client-side di bawah
      if (filter.status) params.append("status", filter.status);
      
      const res = await api.get(`/tr-peminjaman-inventaris?${params}`);
      let dataArray = Array.isArray(res.data) ? res.data : 
                       Array.isArray(res.data?.data) ? res.data.data : [];
      
      // Filter tanggal client-side
      const fromDate = filter.tglMulai ? new Date(`${filter.tglMulai}T00:00:00`) : null;
      const toDate = filter.tglAkhir ? new Date(`${filter.tglAkhir}T23:59:59`) : null;
      if (fromDate || toDate) {
        dataArray = dataArray.filter(p => {
          const tgl = parseDateTime(p.TGL_MULAI_PINJAM);
          return tgl && (!fromDate || tgl >= fromDate) && (!toDate || tgl <= toDate);
        });
      }
      
      setData(dataArray);
      setApplied(true); // ? Tandai sudah load
    } catch (err) {
      console.error("Error:", err);
    } finally { 
      setLoading(false); 
    }
  };

  const handleSort = (key) => setSortConfig(s => ({ 
    key, 
    direction: s.key === key && s.direction === 'asc' ? 'desc' : 'asc' 
  }));

  const sortedData = useMemo(() => {
    if (!data?.length) return [];
    return [...data].sort((a, b) => {
      const getValue = (obj, field) => {
        if (field === 'nama_peminjam') return obj.karyawan?.NAMA_KARYAWAN || "";
        if (field === 'nip') return obj.NIP_KARYAWAN || "";
        return obj[field] || "";
      };
      let valA = getValue(a, sortConfig.key);
      let valB = getValue(b, sortConfig.key);
      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();
      if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
      if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [data, sortConfig]);

  // ?? KPI: Peminjam Terbanyak
  const topPeminjam = useMemo(() => {
    if (!data?.length) return null;
    const counts = {};
    data.forEach(item => {
      const nip = item.NIP_KARYAWAN || 'unknown';
      const nama = item.karyawan?.NAMA_KARYAWAN || 'Tanpa Nama';
      if (!counts[nip]) counts[nip] = { nip, nama, count: 0 };
      counts[nip].count++;
    });
    
    let top = { nip: '', nama: '', count: 0 };
    for (const key in counts) {
      if (counts[key].count > top.count) top = counts[key];
    }
    return top.count > 0 ? top : null;
  }, [data]);

  // ?? KPI: Rata-rata Durasi Pinjam
  const topPeminjamChartData = useMemo(() => {
    if (!data?.length) return [];
    const counts = new Map();
    data.forEach(item => {
      const nip = item.NIP_KARYAWAN || "unknown";
      const nama = item.karyawan?.NAMA_KARYAWAN || "Tanpa Nama";
      const current = counts.get(nip) || { nama, total: 0 };
      current.total += 1;
      counts.set(nip, current);
    });
    return Array.from(counts.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 7);
  }, [data]);

  const densityChartData = useMemo(() => {
    if (!data?.length) return [];
    const monthKeys = new Set(data.map(item => getMonthKey(item.TGL_MULAI_PINJAM)));
    const useMonthly = monthKeys.size > 3;
    const groups = new Map();
    data.forEach(item => {
      const key = useMonthly ? getMonthKey(item.TGL_MULAI_PINJAM) : getWeekKey(item.TGL_MULAI_PINJAM);
      const current = groups.get(key) || {
        key,
        label: useMonthly ? formatMonthLabel(key) : key.replace("-W", " Minggu "),
        total: 0,
      };
      current.total += 1;
      groups.set(key, current);
    });
    return Array.from(groups.values()).sort((a, b) => a.key.localeCompare(b.key));
  }, [data]);

  const avgDurasi = useMemo(() => {
    if (!data?.length) return 0;
    const totalDays = data.reduce((acc, cur) => {
      const mulai = new Date(cur.TGL_MULAI_PINJAM);
      const selesai = new Date(cur.TGL_SELESAI_PINJAM);
      if (!isNaN(mulai) && !isNaN(selesai)) {
        return acc + (selesai - mulai) / (1000 * 60 * 60 * 24);
      }
      return acc;
    }, 0);
    return Math.round(totalDays / data.length);
  }, [data]);

  const doPreviewPDF = () => {
    if (!data?.length) return;
    const periodText = filter.tglMulai && filter.tglAkhir 
      ? `Periode: ${filter.tglMulai} s/d ${filter.tglAkhir}` 
      : "Semua periode";
    
    const tableRows = sortedData.map((p, idx) => [
      idx + 1,
      `<span class="text-mono">${p.NIP_KARYAWAN || "—"}</span>`,
      p.karyawan?.NAMA_KARYAWAN || "—",
      p.TGL_MULAI_PINJAM || "—",
      p.TGL_SELESAI_PINJAM || "—",
      p.KETERANGAN_PEMINJAMAN_INV || "—"
    ]);
    
    setPdfHtml(generatePDFHTML({
      title: "Laporan Rekapitulasi Peminjaman (Selesai)", 
      subtitle: periodText,
      headers: ["No", "NIP", "Nama Peminjam", "Tanggal Pinjam", "Tanggal Kembali", "Keterangan"], 
      rows: tableRows,
      summaryCards: [
        { label: "Total Selesai", value: data.length },
        { label: "Rata-rata Durasi", value: `${avgDurasi} hari` },
        { label: "Peminjam Terbanyak", value: topPeminjam ? `${topPeminjam.nama} (${topPeminjam.count}x)` : "—" }
      ]
    }));
  };

  return (
    <div>
      {/* Filter Section */}
      <div className="d-flex flex-wrap gap-2 mb-3" style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
        <div className="col-md-6" style={{ flex: 1, minWidth: '150px' }}>
          <label>Dari Tanggal</label>
          <input type="date" value={filter.tglMulai} onChange={e => setFilter(p => ({ ...p, tglMulai: e.target.value }))} />
        </div>
        <div className="col-md-6" style={{ flex: 1, minWidth: '150px' }}>
          <label>Sampai Tanggal</label>
          <input type="date" value={filter.tglAkhir} min={filter.tglMulai} onChange={e => setFilter(p => ({ ...p, tglAkhir: e.target.value }))} />
        </div>
        <div className="col-md-6" style={{ minWidth: '180px' }}>
          <label>Status</label>
          <select 
            value={filter.status} 
            onChange={e => setFilter(p => ({ ...p, status: e.target.value }))}
            style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
          >
            <option value="SELESAI">Selesai</option>
            <option value="DISETUJUI">Sedang Dipinjam</option>
            <option value="PENDING">Pending</option>
            <option value="">Semua Status</option>
          </select>
        </div>
        <button className="btn btn-sm btn-primary" onClick={load} disabled={loading} style={{ alignSelf: "flex-end", padding: "8px 20px" }}>
          {loading ? "Memuat..." : "Tampilkan"}
        </button>
      </div>
      
      {/* 1. Pesan jika tombol "Tampilkan" belum diklik */}
      {!applied && (
        <div style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>
          <p>Silakan klik "Tampilkan" untuk melihat data</p>
        </div>
      )}

      {/* 2. Pesan jika tombol "Tampilkan" SUDAH diklik tapi Data Kosong */}
      {applied && data.length === 0 && (
        <div style={{ padding: "40px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "8px", margin: "16px 0" }}>
          <p style={{ fontSize: "14px", margin: 0 }}>Tidak ada data peminjaman selesai untuk filter yang dipilih</p>
        </div>
      )}

      {/* 3. Tampilkan Data Jika Ada */}
      {applied && data.length > 0 && (
        <>
          {/* KPI Cards */}
          <div style={{ display: "flex", gap: 12, margin: "16px 0", flexWrap: "wrap" }}>
            <div className="card shadow-sm border-0 p-3 mb-3"><div className="text-muted small">Total Selesai</div><div className="h4 mb-0 fw-bold">{data.length}</div></div>
            <div className="card shadow-sm border-0 p-3 mb-3"><div className="text-muted small">Rata-rata Durasi</div><div className="h4 mb-0 fw-bold">{avgDurasi} hari</div></div>
            <div className="card shadow-sm border-0 p-3 mb-3"><div className="text-muted small">Peminjam Terbanyak</div><div className="h4 mb-0 fw-bold" style={{fontSize: '16px'}}>
              {topPeminjam ? `${topPeminjam.nama} (${topPeminjam.count}x)` : "—"}
            </div></div>
          </div>

          <ExportButton onPreviewPDF={doPreviewPDF} />
          
          <div className="row g-3">
            <ChartCard title="Top Peminjam">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={topPeminjamChartData} margin={{ top: 8, right: 18, left: 0, bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="nama" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={58} />
                  <YAxis allowDecimals={false} tickFormatter={formatNumber} />
                  <Tooltip formatter={(value) => [`${formatNumber(value)} kali`, "Frekuensi"]} />
                  <Bar dataKey="total" name="Frekuensi Pinjam" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Kepadatan Peminjaman">
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={densityChartData} margin={{ top: 8, right: 18, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tickFormatter={formatNumber} />
                  <Tooltip formatter={(value) => [`${formatNumber(value)} transaksi`, "Total"]} />
                  <Area type="monotone" dataKey="total" name="Total Peminjaman" stroke="#0f9e75" fill="#0f9e75" fillOpacity={0.18} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Table Section */}
          <div className="card shadow-sm border-0 mb-3"><div className="card-header bg-white fw-semibold d-flex flex-wrap align-items-center justify-content-between gap-2">Daftar Peminjaman Selesai</div>
            <div className="table-responsive"><table className="table table-striped-even table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>No</th>
                  <SortableTH label="NIP" sortKey="nip" sortConfig={sortConfig} onSort={handleSort} />
                  <SortableTH label="Nama Peminjam" sortKey="nama_peminjam" sortConfig={sortConfig} onSort={handleSort} />
                  <SortableTH label="Tanggal Pinjam" sortKey="TGL_MULAI_PINJAM" sortConfig={sortConfig} onSort={handleSort} />
                  <SortableTH label="Tanggal Kembali" sortKey="TGL_SELESAI_PINJAM" sortConfig={sortConfig} onSort={handleSort} />
                  <th>Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {sortedData.map((p, i) => (
                  <tr key={p.ID_TR_PEMINJAMAN_INV || i}>
                    <td>{i + 1}</td>
                    <td className="font-monospace text-secondary">{p.NIP_KARYAWAN || "—"}</td>
                    <td>{p.karyawan?.NAMA_KARYAWAN || "—"}</td>
                    <td>{p.TGL_MULAI_PINJAM || "—"}</td>
                    <td>{p.TGL_SELESAI_PINJAM || "—"}</td>
                    <td style={{fontSize: 12, maxWidth: 250}}>{p.KETERANGAN_PEMINJAMAN_INV || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          </div>
        </>
      )}
      
      <PDFPreviewModal html={pdfHtml} onClose={() => setPdfHtml(null)} title="Laporan Rekapitulasi Peminjaman (Selesai)" />
    </div>
  );
}

/* -------------------------------------------------------
   LAP-4: Laporan kerusakan - Updated (tanpa Nama Inventaris)
   ------------------------------------------------------- */
function LapKerusakan() {
  const [data, setData] = useState([]);
  const [inventaris, setInventaris] = useState([]);
  const [filter, setFilter] = useState({ 
    tglMulai: "", 
    tglAkhir: ""
  });
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [loading, setLoading] = useState(false);
  const [applied, setApplied] = useState(false);
  const [pdfHtml, setPdfHtml] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [res, invRes] = await Promise.all([api.get("/tr-laporan-kerusakan"), api.get("/mst-inventaris")]);
      let d = Array.isArray(res.data) ? res.data : [];
      
      // Filter tanggal
      const fromDate = filter.tglMulai ? new Date(`${filter.tglMulai}T00:00:00`) : null;
      const toDate = filter.tglAkhir ? new Date(`${filter.tglAkhir}T23:59:59`) : null;
      if (fromDate || toDate) {
        d = d.filter(r => {
          const tgl = parseDateTime(r.TGL_LAPORAN_KERUSAKAN);
          return tgl && (!fromDate || tgl >= fromDate) && (!toDate || tgl <= toDate);
        });
      }
      
      setData(d); 
      setInventaris(Array.isArray(invRes.data) ? invRes.data : []); 
      setApplied(true);
    } catch { } finally { setLoading(false); }
  };

  const handleSort = (key) => setSortConfig(s => ({ key, direction: s.key === key && s.direction === 'asc' ? 'desc' : 'asc' }));
  
  const sortedData = useMemo(() => {
    if (!data.length) return [];
    return sortItems(data, sortConfig, inventaris);
  }, [data, sortConfig, inventaris]);

  const getKondisiBadge = (status) => {
    if ((status || "Rusak") === "Baik") return { text: "Baik", class: "text-bg-success" };
    return { text: "Rusak", class: "text-bg-warning" };
  };

  const doPreviewPDF = () => {
    const periodText = filter.tglMulai && filter.tglAkhir ? `Periode: ${filter.tglMulai} s/d ${filter.tglAkhir}` : "Semua periode";
    
    const tableRows = sortedData.map((d, idx) => {
      const kondisi = getKondisiBadge(d.STATUS_LAPORAN);
      return [
        idx + 1,
        `<span class="text-mono">${d.ID_TR_LAPORAN}</span>`,
        d.NIP_KARYAWAN || "—",
        d.TGL_LAPORAN_KERUSAKAN,
        d.KETERANGAN_LAPORAN || "—",
        `<span class="badge ${kondisi.class}">${kondisi.text}</span>`
      ];
    });
    
    setPdfHtml(generatePDFHTML({
      title: "Laporan Kerusakan Inventaris", 
      subtitle: periodText,
      headers: ["No", "ID", "NIP Pelapor", "Tanggal", "Keterangan", "Kondisi"], 
      rows: tableRows,
      summaryCards: [
        { label: "Total Laporan", value: sortedData.length },
      ]
    }));
  };

  return (
    <div>
      <DateFilter tglMulai={filter.tglMulai} tglAkhir={filter.tglAkhir} onChange={(k, v) => setFilter(p => ({ ...p, [k]: v }))} onApply={load} loading={loading} />
      
      {/* 1. Pesan jika tombol "Tampilkan" belum diklik */}
      {!applied && (
        <div style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>
          <p>Silakan klik "Tampilkan" untuk melihat data</p>
        </div>
      )}

      {/* 2. Pesan jika tombol "Tampilkan" SUDAH diklik tapi Data Kosong */}
      {applied && sortedData.length === 0 && (
        <div style={{ padding: "40px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "8px", margin: "16px 0" }}>
          <p style={{ fontSize: "14px", margin: 0 }}>Tidak ada data laporan kerusakan untuk filter yang dipilih</p>
        </div>
      )}

      {/* 3. Tampilkan Data Jika Ada */}
      {applied && sortedData.length > 0 && (
        <>
          <div style={{ display: "flex", gap: 12, margin: "16px 0", flexWrap: "wrap" }}>
            <div className="card shadow-sm border-0 p-3 mb-3"><div className="text-muted small">Total Laporan</div><div className="h4 mb-0 fw-bold">{sortedData.length}</div></div>
          </div>

          <ExportButton onPreviewPDF={doPreviewPDF} />
          
          {/* Table - Tanpa Nama Inventaris */}
          <div className="card shadow-sm border-0 mb-3">
            <div className="table-responsive">
              <table className="table table-striped-even table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <SortableTH label="ID" sortKey="ID_TR_LAPORAN" sortConfig={sortConfig} onSort={handleSort} />
                    <SortableTH label="NIP Pelapor" sortKey="NIP_KARYAWAN" sortConfig={sortConfig} onSort={handleSort} />
                    <SortableTH label="Tanggal" sortKey="TGL_LAPORAN_KERUSAKAN" sortConfig={sortConfig} onSort={handleSort} />
                    <th>Keterangan Laporan</th>
                    <th>Kondisi</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedData.map(d => {
                    const kondisi = getKondisiBadge(d.STATUS_LAPORAN);
                    return (
                      <tr key={d.ID_TR_LAPORAN}>
                        <td className="font-monospace text-secondary">{d.ID_TR_LAPORAN}</td>
                        <td>{d.NIP_KARYAWAN || "—"}</td>
                        <td>{d.TGL_LAPORAN_KERUSAKAN}</td>
                        <td style={{ maxWidth: 400, fontSize: 12 }}>{d.KETERANGAN_LAPORAN || "—"}</td>
                        <td><span className={`badge ${kondisi.class}`}>{kondisi.text}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
      
      <PDFPreviewModal html={pdfHtml} onClose={() => setPdfHtml(null)} title="Laporan Kerusakan Inventaris" />
    </div>
  );
}

/* -------------------------------------------------------
   LAP-5: Stock opname (Kategori Aset)
   ------------------------------------------------------- */
function LapStockOpname() {
  const [data, setData] = useState([]);
  const [inventaris, setInventaris] = useState([]);
  const [filter, setFilter] = useState({ tglMulai: "", tglAkhir: "" });
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [loading, setLoading] = useState(false);
  const [applied, setApplied] = useState(false);
  const [pdfHtml, setPdfHtml] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [so, inv] = await Promise.all([api.get("/tr-stock-opname"), api.get("/mst-inventaris")]);
      let d = Array.isArray(so.data) ? so.data : [];
      const fromDate = filter.tglMulai ? new Date(`${filter.tglMulai}T00:00:00`) : null;
      const toDate = filter.tglAkhir ? new Date(`${filter.tglAkhir}T23:59:59`) : null;
      if (fromDate || toDate) {
        d = d.filter(r => {
          const tgl = parseDateTime(r.TGL_STOCK_OPNAME);
          return tgl && (!fromDate || tgl >= fromDate) && (!toDate || tgl <= toDate);
        });
      }
      setData(d); setInventaris(Array.isArray(inv.data) ? inv.data : []); setApplied(true);
    } catch { } finally { setLoading(false); }
  };

  const handleSort = (key) => setSortConfig(s => ({ key, direction: s.key === key && s.direction === 'asc' ? 'desc' : 'asc' }));

  const groupedData = useMemo(() => {
    const grouped = groupByKategori(data, inventaris);
    return grouped.map(g => ({ ...g, items: sortItems(g.items, sortConfig, inventaris) }));
  }, [data, inventaris, sortConfig]);

  const isKondisiAktual = (item, kondisi) => String(item.KONDISI_AKTUAL || "").trim().toLowerCase() === kondisi.toLowerCase();
  const countKondisiAktual = (kondisi) => data.filter(d => isKondisiAktual(d, kondisi)).length;
  const kondisiChartData = useMemo(() => {
    const expected = ["Baik", "Rusak Ringan", "Rusak Berat"];
    const counts = new Map(expected.map(kondisi => [kondisi, 0]));
    data.forEach(item => {
      const kondisi = String(item.KONDISI_AKTUAL || "Tidak Diketahui").trim() || "Tidak Diketahui";
      counts.set(kondisi, (counts.get(kondisi) || 0) + 1);
    });
    return Array.from(counts.entries())
      .filter(([, total]) => total > 0)
      .map(([name, value]) => ({ name, value }));
  }, [data]);

  const doPreviewPDF = () => {
    const periodText = filter.tglMulai && filter.tglAkhir ? `Periode: ${filter.tglMulai} s/d ${filter.tglAkhir}` : "Semua periode";
    const sections = groupedData.map(g => ({
      title: `Kategori: ${g.kategori}`,
      headers: ["No", "ID", "Nama Inventaris", "Tanggal", "Kondisi Sistem", "Kondisi Aktual", "Tindak Lanjut"],
      rows: g.items.map((d, idx) => {
        const inv = inventaris.find(i => i.ID_INVENTARIS === d.ID_INVENTARIS);
        const badgeClass = d.KONDISI_AKTUAL === "Baik" ? "text-bg-success" : d.KONDISI_AKTUAL === "Hilang" ? "text-bg-danger" : d.KONDISI_AKTUAL === "Rusak" ? "text-bg-warning" : "text-bg-secondary";
        return [ idx + 1, `<span class="text-mono">${d.ID_STOCK_OPNAME}</span>`, inv?.NAMA_INVENTARIS || `#${d.ID_INVENTARIS}`, d.TGL_STOCK_OPNAME, d.KONDISI_DI_SISTEM || "—", `<span class="badge ${badgeClass}">${d.KONDISI_AKTUAL}</span>`, d.TINDAK_LANJUT || "—" ];
      })
    }));
    setPdfHtml(generateMultiSectionPDFHTML({
      title: "Laporan Hasil Stock Opname", subtitle: periodText, sections,
      summaryCards: [
        { label: "Total Stock Opname", value: data.length },
        { label: "Kondisi Baik", value: countKondisiAktual("Baik") },
        { label: "Kondisi Rusak Ringan", value: countKondisiAktual("Rusak Ringan") },
        { label: "Kondisi Rusak Berat", value: countKondisiAktual("Rusak Berat") },
        { label: "Perlu Tindakan", value: data.filter(d => !isKondisiAktual(d, "Baik")).length },
      ]
    }));
  };

  return (
    <div>
      <DateFilter tglMulai={filter.tglMulai} tglAkhir={filter.tglAkhir} onChange={(k, v) => setFilter(p => ({ ...p, [k]: v }))} onApply={load} loading={loading} />
      
      {/* 1. Pesan jika tombol "Tampilkan" belum diklik */}
      {!applied && (
        <div style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>
          <p>Silakan klik "Tampilkan" untuk melihat data</p>
        </div>
      )}

      {/* 2. Pesan jika tombol "Tampilkan" SUDAH diklik tapi Data Kosong */}
      {applied && groupedData.length === 0 && (
        <div style={{ padding: "40px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "8px", margin: "16px 0" }}>
          <p style={{ fontSize: "14px", margin: 0 }}>Tidak ada data stock opname untuk filter yang dipilih</p>
        </div>
      )}

      {/* 3. Tampilkan Data Jika Ada */}
      {applied && groupedData.length > 0 && (
        <>
          <div style={{ display: "flex", gap: 12, margin: "16px 0", flexWrap: "wrap" }}>
            <div className="card shadow-sm border-0 p-3 mb-3"><div className="text-muted small">Total Stock Opname</div><div className="h4 mb-0 fw-bold">{data.length}</div></div>
            <div className="card shadow-sm border-0 p-3 mb-3"><div className="text-muted small">Kondisi Baik</div><div className="h4 mb-0 fw-bold">{countKondisiAktual("Baik")}</div></div>
            <div className="card shadow-sm border-0 p-3 mb-3"><div className="text-muted small">Kondisi Rusak Ringan</div><div className="h4 mb-0 fw-bold">{countKondisiAktual("Rusak Ringan")}</div></div>
            <div className="card shadow-sm border-0 p-3 mb-3"><div className="text-muted small">Kondisi Rusak Berat</div><div className="h4 mb-0 fw-bold">{countKondisiAktual("Rusak Berat")}</div></div>
            <div className="card shadow-sm border-0 p-3 mb-3"><div className="text-muted small">Perlu Tindakan</div><div className="h4 mb-0 fw-bold">{data.filter(d => !isKondisiAktual(d, "Baik")).length}</div></div>
          </div>

          <ExportButton onPreviewPDF={doPreviewPDF} />
          
          {groupedData.map(group => (
            <div key={group.kategori} className="card shadow-sm border-0 mb-3">
              <div className="card-header bg-white fw-semibold d-flex flex-wrap align-items-center justify-content-between gap-2">Kategori Aset: {group.kategori} <span className="badge text-bg-secondary">{group.items.length} item</span></div>
              <div className="table-responsive"><table className="table table-striped-even table-hover align-middle mb-0">
                <thead><tr>
                  <SortableTH label="ID" sortKey="ID_STOCK_OPNAME" sortConfig={sortConfig} onSort={handleSort} />
                  <SortableTH label="Inventaris" sortKey="NAMA_INVENTARIS" sortConfig={sortConfig} onSort={handleSort} />
                  <SortableTH label="Tanggal" sortKey="TGL_STOCK_OPNAME" sortConfig={sortConfig} onSort={handleSort} />
                  <th>Kondisi Sistem</th><th>Kondisi Aktual</th><th>Tindak Lanjut</th>
                </tr></thead>
                <tbody>{group.items.map(d => { const inv = inventaris.find(i => i.ID_INVENTARIS === d.ID_INVENTARIS); return <tr key={d.ID_STOCK_OPNAME}><td className="font-monospace text-secondary">{d.ID_STOCK_OPNAME}</td><td>{inv?.NAMA_INVENTARIS || `#${d.ID_INVENTARIS}`}</td><td>{d.TGL_STOCK_OPNAME}</td><td>{d.KONDISI_DI_SISTEM || "—"}</td><td><span className={`badge ${d.KONDISI_AKTUAL === "Baik" ? "text-bg-success" : d.KONDISI_AKTUAL === "Hilang" ? "text-bg-danger" : d.KONDISI_AKTUAL === "Rusak" ? "text-bg-warning" : "text-bg-secondary"}`}>{d.KONDISI_AKTUAL}</span></td><td style={{ fontSize: 12 }}>{d.TINDAK_LANJUT}</td></tr>; })}</tbody>
              </table></div>
            </div>
          ))}
        </>
      )}
      
      <PDFPreviewModal html={pdfHtml} onClose={() => setPdfHtml(null)} title="Laporan Hasil Stock Opname" />
    </div>
  );
}

/* -------------------------------------------------------
   LAP-6: Penghapusan inventaris (Kategori Aset)
   ------------------------------------------------------- */
function LapPenghapusan() {
  const [data, setData] = useState(null);
  const [inventaris, setInventaris] = useState([]);
  const [filter, setFilter] = useState({ tglMulai: "", tglAkhir: "" });
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [loading, setLoading] = useState(false);
  const [applied, setApplied] = useState(false); // ? Tambahkan state applied
  const [pdfHtml, setPdfHtml] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filter.tglMulai) params.append("tgl_mulai", filter.tglMulai);
      if (filter.tglAkhir) params.append("tgl_akhir", filter.tglAkhir);
      const [res, invRes] = await Promise.all([
        api.get(`/tr-penghapusan-inventaris/laporan?${params}`),
        api.get("/mst-inventaris")
      ]);
      setData(res.data);
      setInventaris(Array.isArray(invRes.data) ? invRes.data : []);
      setApplied(true); // ? Tandai sudah load
    } catch { } finally { setLoading(false); }
  };

  const handleSort = (key) => setSortConfig(s => ({ key, direction: s.key === key && s.direction === 'asc' ? 'desc' : 'asc' }));

  const groupedData = useMemo(() => {
    if (!data?.data) return [];
    const grouped = groupByKategori(data.data, inventaris);
    return grouped.map(g => ({ ...g, items: sortItems(g.items, sortConfig, inventaris) }));
  }, [data, inventaris, sortConfig]);

  const doPreviewPDF = () => {
    if (!data) return;
    const periodText = filter.tglMulai && filter.tglAkhir ? `Periode: ${filter.tglMulai} s/d ${filter.tglAkhir}` : "Semua periode";
    const sections = groupedData.map(g => ({
      title: `Kategori: ${g.kategori}`,
      headers: ["No", "ID Penghapusan", "Nama Inventaris", "Tanggal Penghapusan", "Keterangan"],
      rows: g.items.map((d, idx) => {
        const inv = inventaris.find(i => i.ID_INVENTARIS === d.ID_INVENTARIS);
        return [ idx + 1, `<span class="text-mono">${d.ID_PENGHAPUSAN_INV}</span>`, inv?.NAMA_INVENTARIS || d.ID_INVENTARIS, d.TGL_PENGHAPUSAN_INV, extractKeteranganText(d.KET_PENGHAPUSAN_INV) ]
      })
    }));
    setPdfHtml(generateMultiSectionPDFHTML({
      title: "Laporan Penghapusan Inventaris", subtitle: periodText, sections,
      summaryCards: [ { label: "Total Penghapusan", value: (data.data || []).length } ]
    }));
  };

  return (
    <div>
      <DateFilter tglMulai={filter.tglMulai} tglAkhir={filter.tglAkhir} onChange={(k, v) => setFilter(p => ({ ...p, [k]: v }))} onApply={load} loading={loading} />
      
      {/* 1. Pesan jika tombol "Tampilkan" belum diklik */}
      {!applied && (
        <div style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>
          <p>Silakan klik "Tampilkan" untuk melihat data</p>
        </div>
      )}

      {/* 2. Pesan jika tombol "Tampilkan" SUDAH diklik tapi Data Kosong */}
      {applied && groupedData.length === 0 && (
        <div style={{ padding: "40px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "8px", margin: "16px 0" }}>
          <p style={{ fontSize: "14px", margin: 0 }}>Tidak ada data penghapusan inventaris untuk filter yang dipilih</p>
        </div>
      )}

      {/* 3. Tampilkan Data Jika Ada */}
      {applied && groupedData.length > 0 && (
        <>
          <div style={{ display: "flex", gap: 12, margin: "16px 0", flexWrap: "wrap" }}>
            <div className="card shadow-sm border-0 p-3 mb-3"><div className="text-muted small">Total Aset Dihapus</div><div className="h4 mb-0 fw-bold">{(data.data || []).length}</div></div>
          </div>

          <ExportButton onPreviewPDF={doPreviewPDF} />
          
          {groupedData.map(group => (
            <div key={group.kategori} className="card shadow-sm border-0 mb-3">
              <div className="card-header bg-white fw-semibold d-flex flex-wrap align-items-center justify-content-between gap-2">Kategori Aset: {group.kategori} <span className="badge text-bg-secondary">{group.items.length} item</span></div>
              <div className="table-responsive"><table className="table table-striped-even table-hover align-middle mb-0">
                <thead><tr>
                  <th>ID</th>
                  <SortableTH label="Nama Inventaris" sortKey="NAMA_INVENTARIS" sortConfig={sortConfig} onSort={handleSort} />
                  <SortableTH label="Tgl Hapus" sortKey="TGL_PENGHAPUSAN_INV" sortConfig={sortConfig} onSort={handleSort} />
                  <th>Keterangan</th>
                </tr></thead>
                <tbody>{group.items.map(d => {
                  const inv = inventaris.find(i => i.ID_INVENTARIS === d.ID_INVENTARIS);
                  return <tr key={d.ID_PENGHAPUSAN_INV}><td className="font-monospace text-secondary">{d.ID_PENGHAPUSAN_INV}</td><td>{inv?.NAMA_INVENTARIS || d.ID_INVENTARIS}</td><td>{d.TGL_PENGHAPUSAN_INV}</td><td style={{ fontSize: 12 }}>{extractKeteranganText(d.KET_PENGHAPUSAN_INV)}</td></tr>
                })}</tbody>
              </table></div>
            </div>
          ))}
        </>
      )}
      
      <PDFPreviewModal html={pdfHtml} onClose={() => setPdfHtml(null)} title="Laporan Penghapusan Inventaris" />
    </div>
  );
}

/* -------------------------------------------------------
   LAP-7: Penjualan per bulan per kategori (Kategori Aset)
   ------------------------------------------------------- */
function LapPenjualan() {
  const [data, setData] = useState(null);
  const [inventaris, setInventaris] = useState([]);
  const [filter, setFilter] = useState({ tglMulai: "", tglAkhir: "" });
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [loading, setLoading] = useState(false);
  const [applied, setApplied] = useState(false); // ? Tambahkan state applied
  const [pdfHtml, setPdfHtml] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filter.tglMulai) params.append("tgl_mulai", filter.tglMulai);
      if (filter.tglAkhir) params.append("tgl_akhir", filter.tglAkhir);
      
      const [res, invRes] = await Promise.all([
        api.get(`/tr-penghapusan-inventaris/laporan?${params}`),
        api.get("/mst-inventaris")
      ]);
      setData(res.data);
      setInventaris(Array.isArray(invRes.data) ? invRes.data : []);
      setApplied(true); // ? Tandai sudah load
    } catch { } finally { setLoading(false); }
  };

  const handleSort = (key) => setSortConfig(s => ({ key, direction: s.key === key && s.direction === 'asc' ? 'desc' : 'asc' }));

  const groupedTransactions = useMemo(() => {
    if (!data?.data) return [];
    const grouped = groupByKategori(data.data, inventaris);
    return grouped.map(g => ({ ...g, items: sortItems(g.items, sortConfig, inventaris) }));
  }, [data, inventaris, sortConfig]);

  const monthlySalesChartData = useMemo(() => {
    if (!data?.data) return [];
    const groups = new Map();
    data.data.forEach(item => {
      const key = getMonthKey(item.TGL_PENJUALAN_INV || item.TGL_PENGHAPUSAN_INV);
      const current = groups.get(key) || { key, bulan: formatMonthLabel(key), total: 0 };
      current.total += Number(item.NOMINAL_PENJUALAN || 0);
      groups.set(key, current);
    });
    return Array.from(groups.values()).sort((a, b) => a.key.localeCompare(b.key));
  }, [data]);

  const categorySalesChartData = useMemo(() => {
    const entries = Object.entries(data?.per_kategori || {});
    if (entries.length > 0) {
      return entries.map(([name, value]) => ({
        name,
        value: Number(value.nominal || 0),
      }));
    }
    return groupedTransactions.map(group => ({
      name: group.kategori,
      value: group.items.reduce((sum, item) => sum + Number(item.NOMINAL_PENJUALAN || 0), 0),
    }));
  }, [data, groupedTransactions]);

  const doPreviewPDF = () => {
    if (!data) return;
    const periodText = filter.tglMulai && filter.tglAkhir ? `Periode: ${filter.tglMulai} s/d ${filter.tglAkhir}` : "Semua periode";
    const kategoriEntries = Object.entries(data.per_kategori || {});

    // Section 1: Ringkasan Per Kategori
    const kategoriRows = kategoriEntries.map(([k, v], idx) => [
      idx + 1, k, v.jumlah, `Rp ${Number(v.nominal).toLocaleString("id-ID")}`
    ]);
    const sections = [ { title: "Ringkasan Penjualan per Kategori", headers: ["No", "Kategori", "Jumlah Aset", "Total Nominal"], rows: kategoriRows } ];

    // Details split per category
    groupedTransactions.forEach(group => {
      sections.push({
        title: `Detail Transaksi: ${group.kategori}`,
        headers: ["No", "ID Penghapusan", "Nama Inventaris", "Tgl Hapus", "Tgl Jual", "Nominal", "Keterangan"],
        rows: group.items.map((d, idx) => {
          const inv = inventaris.find(i => i.ID_INVENTARIS === d.ID_INVENTARIS);
          return [ idx + 1, `<span class="text-mono">${d.ID_PENGHAPUSAN_INV}</span>`, inv?.NAMA_INVENTARIS || d.ID_INVENTARIS, d.TGL_PENGHAPUSAN_INV, d.TGL_PENJUALAN_INV || "—", `Rp ${Number(d.NOMINAL_PENJUALAN || 0).toLocaleString("id-ID")}`, extractKeteranganText(d.KET_PENGHAPUSAN_INV) ]
        })
      });
    });

    setPdfHtml(generateMultiSectionPDFHTML({
      title: "Laporan Penjualan per Bulan / Kategori", subtitle: periodText, sections,
      summaryCards: [
        { label: "Total Pemasukan", value: `Rp ${Number(data.total_nominal || 0).toLocaleString("id-ID")}` },
        { label: "Total Kategori", value: kategoriEntries.length },
        { label: "Total Transaksi", value: (data.data || []).length },
      ]
    }));
  };

  return (
    <div>
      <DateFilter tglMulai={filter.tglMulai} tglAkhir={filter.tglAkhir} onChange={(k, v) => setFilter(p => ({ ...p, [k]: v }))} onApply={load} loading={loading} />
      
      {/* 1. Pesan jika tombol "Tampilkan" belum diklik */}
      {!applied && (
        <div style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>
          <p>Silakan klik "Tampilkan" untuk melihat data</p>
        </div>
      )}

      {/* 2. Pesan jika tombol "Tampilkan" SUDAH diklik tapi Data Kosong */}
      {applied && groupedTransactions.length === 0 && (
        <div style={{ padding: "40px", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "8px", margin: "16px 0" }}>
          <p style={{ fontSize: "14px", margin: 0 }}>Tidak ada data penjualan untuk filter yang dipilih</p>
        </div>
      )}

      {/* 3. Tampilkan Data Jika Ada */}
      {applied && groupedTransactions.length > 0 && (
        <>
          <div style={{ display: "flex", gap: 12, margin: "16px 0", flexWrap: "wrap" }}>
            <div className="card shadow-sm border-0 p-3 mb-3"><div className="text-muted small">Total Pemasukan</div><div className="h4 mb-0 fw-bold" style={{ color: "#0f9e75" }}>Rp {Number(data.total_nominal || 0).toLocaleString("id-ID")}</div></div>
            <div className="card shadow-sm border-0 p-3 mb-3"><div className="text-muted small">Total Transaksi</div><div className="h4 mb-0 fw-bold">{(data.data || []).length}</div></div>
            <div className="card shadow-sm border-0 p-3 mb-3"><div className="text-muted small">Kategori Terjual</div><div className="h4 mb-0 fw-bold">{Object.keys(data.per_kategori || {}).length}</div></div>
          </div>

          <ExportButton onPreviewPDF={doPreviewPDF} />
          
          <div className="card shadow-sm border-0 mb-3"><div className="card-header bg-white fw-semibold d-flex flex-wrap align-items-center justify-content-between gap-2">Ringkasan Penjualan per Kategori</div>
            <table className="table table-striped-even table-hover align-middle mb-0"><thead><tr><th>Kategori</th><th>Jumlah Aset</th><th>Total Nominal</th></tr></thead>
              <tbody>{Object.entries(data.per_kategori || {}).length === 0 ? <tr><td colSpan={3} className="text-center text-muted py-4">Tidak ada data</td></tr>
                : Object.entries(data.per_kategori || {}).map(([k, v]) => <tr key={k}><td>{k}</td><td>{v.jumlah}</td><td>Rp {Number(v.nominal).toLocaleString("id-ID")}</td></tr>)}</tbody>
            </table>
          </div>

          {/* Grouped Details By Category */}
          {groupedTransactions.map((group) => (
            <div key={group.kategori} className="card shadow-sm border-0 mb-3" style={{ marginTop: 16 }}>
              <div className="card-header bg-white fw-semibold d-flex flex-wrap align-items-center justify-content-between gap-2">Detail Kategori: {group.kategori} <span className="badge text-bg-secondary">{group.items.length} transaksi</span></div>
              <div className="table-responsive"><table className="table table-striped-even table-hover align-middle mb-0">
                <thead><tr>
                  <th>ID</th>
                  <SortableTH label="Nama Inventaris" sortKey="NAMA_INVENTARIS" sortConfig={sortConfig} onSort={handleSort} />
                  <SortableTH label="Tgl Hapus" sortKey="TGL_PENGHAPUSAN_INV" sortConfig={sortConfig} onSort={handleSort} />
                  <SortableTH label="Tgl Jual" sortKey="TGL_PENJUALAN_INV" sortConfig={sortConfig} onSort={handleSort} />
                  <th>Nominal</th><th>Keterangan</th>
                </tr></thead>
                <tbody>{group.items.map(d => {
                   const inv = inventaris.find(i => i.ID_INVENTARIS === d.ID_INVENTARIS);
                   return <tr key={d.ID_PENGHAPUSAN_INV}><td className="font-monospace text-secondary">{d.ID_PENGHAPUSAN_INV}</td><td>{inv?.NAMA_INVENTARIS || d.ID_INVENTARIS}</td><td>{d.TGL_PENGHAPUSAN_INV}</td><td>{d.TGL_PENJUALAN_INV || "—"}</td><td>Rp {Number(d.NOMINAL_PENJUALAN || 0).toLocaleString("id-ID")}</td><td style={{ fontSize: 12 }}>{extractKeteranganText(d.KET_PENGHAPUSAN_INV)}</td></tr>
                })}</tbody>
              </table></div>
            </div>
          ))}
        </>
      )}
      
      <PDFPreviewModal html={pdfHtml} onClose={() => setPdfHtml(null)} title="Laporan Penjualan per Bulan / Kategori" />
    </div>
  );
}

/* -------------------------------------------------------
   Main Laporan Component
   ------------------------------------------------------- */
const COMPONENTS = {
  posisi: LapPosisi,
  mutasi: LapMutasi,
  peminjaman: LapPeminjaman,
  kerusakan: LapKerusakan,
  stockopname: LapStockOpname,
  penghapusan: LapPenghapusan,
  penjualan: LapPenjualan,
};

export default function Laporan() {
  const { roleCode, can } = useAuth();

  // Filter menu berdasarkan role user yang login
  const visibleMenus = LAPORAN_MENU.filter(m => {
    if (!roleCode) return true; 
    if (roleCode === "a" || roleCode === "sys") return true; 
    return m.roles.includes(roleCode);
  });

  const [active, setActive] = useState(() => visibleMenus[0]?.id || "posisi");
  const ActiveComp = COMPONENTS[active] || LapPosisi;

  if (visibleMenus.length > 0 && !visibleMenus.find(m => m.id === active)) {
    setTimeout(() => setActive(visibleMenus[0]?.id || "posisi"), 0);
  }

  const activeMenu = LAPORAN_MENU.find(m => m.id === active);

  return (
    <div className="">
            <div className="d-flex gap-3 align-items-start" style={{ flexDirection: 'column', gap: '16px' }}>
        
        {/* Dropdown Selector untuk Laporan - SDM Style */}
        <div className="card shadow-sm border-0 p-3" style={{ 
          padding: '16px 20px',
          background: '#ffffff',
          borderRadius: '16px',
          boxShadow: '0 4px 15px rgba(0,0,0,0.08)',
          border: '1px solid #e2e8f0'
        }}>
          <div className="d-flex align-items-center gap-3">
            <label className="fw-semibold text-nowrap" style={{ fontSize: 14, color: '#475569', margin: 0 }}>Pilih Laporan</label>
            <select
              className="form-select"
              value={active}
              onChange={(e) => setActive(e.target.value)}
              style={{ maxWidth: 320, cursor: 'pointer', borderRadius: '8px' }}
            >
              {visibleMenus.map(m => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
            {activeMenu && (
              <span className="badge text-bg-secondary">{activeMenu.caption}</span>
            )}
            {visibleMenus.length === 0 && (
              <span style={{ fontSize: 13, color: "#64748b" }}>
                Anda tidak memiliki akses ke laporan manapun.
              </span>
            )}
          </div>
        </div>

        {/* Report Content */}
        <div className="flex-grow-1 min-w-0" style={{ width: '100%', boxSizing: 'border-box' }}>
          <div className="card shadow-sm border-0 mb-3">
            <div style={{ padding: "20px 24px 0" }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: "#1a2947", marginBottom: 6 }}>{activeMenu?.label || ""}</h2>
              <p style={{ fontSize: 14, color: "#64748b", marginBottom: 20, lineHeight: 1.5 }}>{activeMenu?.caption || ""}</p>
            </div>
            <div style={{ padding: "0 24px 24px" }}>
              <ActiveComp key={active} />
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
