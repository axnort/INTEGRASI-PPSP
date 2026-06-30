import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { getAllPenjualan, createPenjualan, deletePenjualan, updatePenjualan, konfirmasiPenjualan, jualBarangPenjualan, tandaiTerjualPenjualan } from "../../../../../api/sarpras/penjualanApi";
import { getAllInventaris } from "../../../../../api/sarpras/inventarisApi";
import { useAuth } from "../../../../../hooks/sarpras/useAuth";
import DataTable from "../../../../../components/ui/DataTable";
import SearchInput from "../../../../../components/ui/SearchInput";
import { ButtonAdd, ButtonExportPdf } from "../../../../../components/ui/Buttons";

const KONDISI_COLORS = {
  "Baik":           { bg: "#eef7ee", text: "#2d6a2d", dot: "#4caf50" },
  "Rusak":   { bg: "#fff8e1", text: "#7a5c00", dot: "#f4b51f" },
  "Rusak Berat":    { bg: "#fdecea", text: "#8b1a1a", dot: "#e53e3e" },
  "Menunggu Konfirmasi":{ bg: "#e8f4fd", text: "#1a4a6b", dot: "#4299e1" },
};

const STATUS_CONFIG = {
  "Tersedia": { label: "Tersedia", icon: "", color: "#1e3a5f", bg: "#eef4fb" },
  "Menunggu Konfirmasi": { label: "Menunggu Konfirmasi", icon: "", color: "#7a5c00", bg: "#fff8e1" },
  "Dikonfirmasi": { label: "Dikonfirmasi", icon: "", color: "#1a4a6b", bg: "#e8f4fd" },
  "Dijual": { label: "Dijual", icon: "", color: "#8a5a00", bg: "#fff3d6" },
  "Terjual": { label: "Terjual", icon: "", color: "#2d6a2d", bg: "#eef7ee" },
  "Ditolak": { label: "Ditolak", icon: "", color: "#8b1a1a", bg: "#fdecea" },
};

const formatRupiah = (v) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(v || 0));

const formatTanggal = (value) => {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

const initialForm = {
  ID_INVENTARIS: "",
  KET_PENGHAPUSAN_INV: "",
  NOMINAL_PENJUALAN: "",
};

function KondisiBadge({ kondisi }) {
  const c = KONDISI_COLORS[kondisi] || { bg: "#f0f0f0", text: "#555", dot: "#999" };
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      background: c.bg, color: c.text,
      fontSize: 12, fontWeight: 600, borderRadius: 6, padding: "3px 8px",
    }}>
      <span style={{ width: 7, height: 7, borderRadius: "50%", background: c.dot, display: "inline-block" }} />
      {kondisi || "—"}
    </span>
  );
}

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || { label: status, icon: "", color: "#555", bg: "#f0f0f0" };
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      background: cfg.bg, color: cfg.color,
      fontSize: 12, fontWeight: 700, borderRadius: 20, padding: "4px 10px",
      border: `1px solid ${cfg.color}22`,
    }}>
      <span style={{ fontSize: 10 }}>{cfg.icon}</span>
      {cfg.label}
    </span>
  );
}

function AsetCard({ item, inventarisMap, onDelete, onKonfirmasi, onTolak, can, onEdit, onJualBarang, onTerjual }) {
  const inv = inventarisMap[item.ID_INVENTARIS];
  const status = inv?.STATUS_INV || "Tersedia";
  const kondisi = inv?.KONDISI_TERAKHIR_INV || "—";
  const tanggalInput = item.TGL_PENGHAPUSAN_INV;
  const tanggalPenjualan = item.TGL_PENJUALAN_INV;
  const isTerjual = status === "Terjual";

  return (
    <div className="card shadow-sm border-0 h-100">
      <div className="ratio ratio-4x3 bg-light overflow-hidden position-relative">
        {inv?.LINK_FOTO_BARANG
          ? <img src={inv.LINK_FOTO_BARANG} alt={inv?.NAMA_INVENTARIS} />
          : <div className="bg-light text-muted d-flex align-items-center justify-content-center h-100">
              <i className="bi bi-image" aria-hidden="true" style={{ fontSize: 40 }}></i>
            </div>
        }
        <div className="position-absolute top-0 start-0 m-2">
          <StatusBadge status={status} />
        </div>
        <div className="position-absolute top-0 end-0 m-2">
          <KondisiBadge kondisi={kondisi} />
        </div>
      </div>

      <div className="card-body">
        <div className="text-muted small fw-semibold">
          <span>{inv?.KODE_INVENTARIS || `INV-${item.ID_INVENTARIS}`}</span>
        </div>
        <h3 className="h6 fw-semibold mb-2">{inv?.NAMA_INVENTARIS || `Inventaris #${item.ID_INVENTARIS}`}</h3>

        <div className="small text-muted mb-2">
          {isTerjual ? "Harga Terjual" : "Harga Penawaran"}
        </div>
        <div className="h5 fw-bold text-primary mb-2">{formatRupiah(item.NOMINAL_PENJUALAN)}</div>

        <div className="small text-muted">
          Tanggal Input: {formatTanggal(tanggalInput)}
        </div>

        {isTerjual && (
          <div className="small text-muted">
            Tanggal Penjualan: {formatTanggal(tanggalPenjualan)}
          </div>
        )}

        <div className="card-footer bg-white d-flex flex-wrap gap-2">
          
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {can(["ks"]) && status === "Menunggu Konfirmasi" && (
              <>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => onKonfirmasi(item)}
                >
                  Konfirmasi
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => onTolak(item)}
                >
                  Tolak
                </button>
              </>
            )}

            {can(["s", "a"]) && status === "Dikonfirmasi" && (
              <button
                className="btn btn-primary btn-sm"
                onClick={() => onJualBarang(item)}
              >
                Jual Barang
              </button>
            )}

            {can(["s", "a"]) && status === "Dijual" && (
              <button
                className="btn btn-primary btn-sm"
                onClick={() => onTerjual(item)}
              >
                Terjual
              </button>
            )}

            {can(["s", "a"]) && status !== "Terjual" && (
              <>
                <button className="btn btn-outline-secondary btn-sm" onClick={() => onEdit(item)}>
                  Edit
                </button>
                <button className="btn btn-danger btn-sm" onClick={() => onDelete(item.ID_PENGHAPUSAN_INV)}>
                  Hapus
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-flex align-items-center justify-content-center p-3" style={{ zIndex: 2000 }} onClick={onClose}>
      <div className="bg-white rounded shadow-lg p-4 w-100" style={{ maxWidth: 720 }} onClick={e => e.stopPropagation()}>
        <div className="d-flex align-items-center justify-content-between gap-3 mb-3">
          <h2>{title}</h2>
          <button className="btn btn-sm btn-outline-secondary" onClick={onClose}>x</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export default function PenjualanAset() {
  const { can, roleCode, user } = useAuth();
  

  const [dataPenjualan, setDataPenjualan] = useState([]);
  const [inventarisList, setInventarisList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("Semua");

  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showKonfirmasiModal, setShowKonfirmasiModal] = useState(false);
  const [showNipErrorModal, setShowNipErrorModal] = useState(false);
  const [selectedDeleteId, setSelectedDeleteId] = useState(null);
  const [selectedKonfirmasiItem, setSelectedKonfirmasiItem] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [konfirmasiAction, setKonfirmasiAction] = useState("DIKONFIRMASI");
  
  const [showTerjualModal, setShowTerjualModal] = useState(false);
  const [selectedTerjualItem, setSelectedTerjualItem] = useState(null);
  const [hargaJualFinal, setHargaJualFinal] = useState("");
  const [fotoNotaFile, setFotoNotaFile] = useState(null);
  const fotoNotaRef = useRef(null);

  const [pdfHtml, setPdfHtml] = useState(null);



  const inventarisMap = useMemo(() =>
    Object.fromEntries(inventarisList.map(i => [i.ID_INVENTARIS, i])),
    [inventarisList]
  );

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      const [pjResult, invResult] = await Promise.all([
        getAllPenjualan(),
        getAllInventaris(),
      ]);
      setDataPenjualan(Array.isArray(pjResult) ? pjResult : []);
      setInventarisList(Array.isArray(invResult) ? invResult : []);
    } catch {
      showMsg("Gagal mengambil data.", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const showMsg = (text, type = "success") => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: "", type: "" }), 3000);
  };

  const toDateTimeNow = (dateValue) => {
  if (!dateValue) return null;

  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");

  return `${dateValue} ${hh}:${mm}:${ss}`;
};

const toDateInput = (value) => {
  if (!value) return "";
  return String(value).slice(0, 10);
};

const openCreate = () => {
  setEditItem(null);
  setForm(initialForm);
  setShowModal(true);
};

const openEdit = (item) => {
  setEditItem(item);
  setForm({
    ID_INVENTARIS: String(item.ID_INVENTARIS),
    KET_PENGHAPUSAN_INV: item.KET_PENGHAPUSAN_INV || "",
    NOMINAL_PENJUALAN: String(item.NOMINAL_PENJUALAN || ""),
  });
  setShowModal(true);
};

const handleExportPdfBelumDikonfirmasi = () => {
  if (dataBelumDikonfirmasiPdf.length === 0) {
    showMsg("Tidak ada barang yang belum dikonfirmasi atau ditolak.", "error");
    return;
  }

  const today = new Date().toLocaleDateString("id-ID", {
    day: "numeric", month: "long", year: "numeric",
  });

  const statusClass = (status) => {
    if (status === "Menunggu Konfirmasi") return "badge text-bg-warning";
    if (status === "Ditolak") return "badge text-bg-danger";
    return "badge text-bg-secondary";
  };

  const rows = dataBelumDikonfirmasiPdf.map((item, index) => {
    const inv = inventarisMap[item.ID_INVENTARIS];
    return `<tr>
      <td style="text-align: center;">${index + 1}</td>
      <td class="text-mono">${inv?.KODE_INVENTARIS || "-"}</td>
      <td>${inv?.NAMA_INVENTARIS || "-"}</td>
      <td>${inv?.KONDISI_TERAKHIR_INV || "-"}</td>
      <td><span class="${statusClass(inv?.STATUS_INV)}">${inv?.STATUS_INV || "-"}</span></td>
      <td class="text-right">${formatRupiah(item.NOMINAL_PENJUALAN)}</td>
      <td>${formatTanggal(item.TGL_PENGHAPUSAN_INV)}</td>
      <td>${item.KET_PENGHAPUSAN_INV || "-"}</td>
    </tr>`;
  }).join("");

  const totalMenunggu = dataBelumDikonfirmasiPdf.filter(
    item => inventarisMap[item.ID_INVENTARIS]?.STATUS_INV === "Menunggu Konfirmasi"
  ).length;
  const totalDitolak = dataBelumDikonfirmasiPdf.filter(
    item => inventarisMap[item.ID_INVENTARIS]?.STATUS_INV === "Ditolak"
  ).length;

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<title>Rincian Barang Belum Dikonfirmasi / Ditolak</title>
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
  .text-mono { font-family: 'Courier New', monospace; font-size: 10px; color: #94a3b8; }
  .text-right { text-align: right; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 10px; font-size: 9px; font-weight: 600; }
  .text-bg-warning { background: #faeeda; color: #633806; }
  .text-bg-danger { background: #fcebeb; color: #791f1f; }
  .text-bg-secondary { background: #f1efe8; color: #5f5e5a; }
  .report-footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 30px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 10px; color: #94a3b8; }
  .signature-block { text-align: center; min-width: 180px; }
  .signature-line { border-bottom: 1px solid #374151; width: 180px; margin: 50px auto 6px; }
  .signature-name { font-size: 11px; color: #374151; font-weight: 600; }
  .signature-title { font-size: 10px; color: #64748b; }
  @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
</style>
</head>
<body>
<div class="report-container">
  <div class="report-header">
    <div class="report-header-left">
      <h1>Rincian Barang Belum Dikonfirmasi / Ditolak</h1>
      <h2>Sistem Manajemen Sarana dan Prasarana</h2>
    </div>
    <div class="report-header-right">
      <div class="institution">SMK / Instansi Pendidikan</div>
      <div>Dicetak: ${today}</div>
    </div>
  </div>
  <div class="summary-cards">
    <div class="summary-card"><div class="summary-label">Total Barang</div><div class="summary-value">${dataBelumDikonfirmasiPdf.length}</div></div>
    <div class="summary-card"><div class="summary-label">Menunggu Konfirmasi</div><div class="summary-value">${totalMenunggu}</div></div>
    <div class="summary-card"><div class="summary-label">Ditolak</div><div class="summary-value">${totalDitolak}</div></div>
  </div>
  <table>
    <thead><tr>
      <th style="width: 30px; text-align: center;">No</th>
      <th>Kode Aset</th>
      <th>Nama Aset</th>
      <th>Kondisi</th>
      <th>Status</th>
      <th style="text-align: right;">Harga Penawaran</th>
      <th>Tanggal Input</th>
      <th>Keterangan</th>
    </tr></thead>
    <tbody>
      ${rows}
    </tbody>
  </table>
  <div class="report-footer">
    <div>Total: ${dataBelumDikonfirmasiPdf.length} data &nbsp;|&nbsp; Dicetak pada ${today}</div>
    <div class="signature-block">
      <div class="signature-line"></div>
      <div class="signature-name">(&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;)</div>
      <div class="signature-title">Kepala Sekolah</div>
    </div>
  </div>
</div>
</body>
</html>`;

  setPdfHtml(html);
};

const handleSubmit = async (e) => {
  e.preventDefault();

  if (
    !form.ID_INVENTARIS ||
    !form.KET_PENGHAPUSAN_INV.trim() ||
    !form.NOMINAL_PENJUALAN
  ) {
    showMsg("Aset, keterangan, dan harga jual wajib diisi.", "error");
    return;
  }

  if (!editItem && usedInventarisIds.has(Number(form.ID_INVENTARIS))) {
    showMsg("Aset ini sudah masuk proses penjualan.", "error");
    return;
  }

  if (Number(form.NOMINAL_PENJUALAN) <= 0) {
    showMsg("Harga jual harus lebih dari 0.", "error");
    return;
  }

  try {
    setSubmitting(true);

    const today = new Date().toISOString().slice(0, 10);

    const payload = {
      ID_INVENTARIS: Number(form.ID_INVENTARIS),
      TGL_PENGHAPUSAN_INV: toDateTimeNow(today),
      KET_PENGHAPUSAN_INV: form.KET_PENGHAPUSAN_INV.trim(),
      NOMINAL_PENJUALAN: Number(form.NOMINAL_PENJUALAN),
    };

    if (editItem) {
      await updatePenjualan(editItem.ID_PENGHAPUSAN_INV, payload);
      showMsg("Data penjualan berhasil diperbarui.");
    } else {
      await createPenjualan(payload);
      showMsg("Permohonan penjualan berhasil dibuat.");
    }

    setShowModal(false);
    setForm(initialForm);
    fetchAll();
  } catch (error) {
    const backendMessage = error.response?.data?.message;
    showMsg(backendMessage || "Gagal menyimpan data.", "error");
  } finally {
    setSubmitting(false);
  }
};

const handleJualBarang = async (item) => {
  try {
    await jualBarangPenjualan(item.ID_PENGHAPUSAN_INV);
    showMsg("Barang berhasil dijual.");
    fetchAll();
  } catch (err) {
    showMsg("Gagal menjual barang.", "error");
  }
};

const handleTerjual = (item) => {
  setSelectedTerjualItem(item);
  setHargaJualFinal(String(item.NOMINAL_PENJUALAN || ""));
  setShowTerjualModal(true);
};

const confirmTerjual = async () => {
  if (!selectedTerjualItem) return;

  if (!hargaJualFinal || Number(hargaJualFinal) <= 0) {
    showMsg("Harga jual final harus lebih dari 0.", "error");
    return;
  }

  try {
    setSubmitting(true);

    const fd = new FormData();
    fd.append("NOMINAL_PENJUALAN", Number(hargaJualFinal));
    if (fotoNotaFile) fd.append("FOTO_NOTA", fotoNotaFile);

    await tandaiTerjualPenjualan(selectedTerjualItem.ID_PENGHAPUSAN_INV, fd);

    showMsg("Barang berhasil ditandai terjual.");
    fetchAll();
  } catch (err) {
    showMsg(err.response?.data?.message || "Gagal update status.", "error");
  } finally {
    setSubmitting(false);
    setShowTerjualModal(false);
    setSelectedTerjualItem(null);
    setHargaJualFinal("");
    setFotoNotaFile(null);
  }
};

const handleKonfirmasi = (item) => {
  setSelectedKonfirmasiItem(item);
  setKonfirmasiAction("DIKONFIRMASI");
  setShowKonfirmasiModal(true);
};

const handleTolak = (item) => {
  setSelectedKonfirmasiItem(item);
  setKonfirmasiAction("DITOLAK");
  setShowKonfirmasiModal(true);
};

const confirmKonfirmasi = async () => {
  if (!selectedKonfirmasiItem) return;

  try {
    setSubmitting(true);

    const nip = user?.NIP_KARYAWAN || user?.nip || user?.npp || "";
    const today = new Date().toISOString().slice(0, 10);

    const payload = {
      STATUS: konfirmasiAction,
      NIP_VALIDATOR_PENGHAPUSAN: nip,
      TGL_PENJUALAN_INV:
        konfirmasiAction === "DIKONFIRMASI"
          ? toDateTimeNow(today)
          : null,
    };

    await konfirmasiPenjualan(
      selectedKonfirmasiItem.ID_PENGHAPUSAN_INV,
      payload
    );

    showMsg(
      konfirmasiAction === "DIKONFIRMASI"
        ? "Penjualan berhasil dikonfirmasi."
        : "Penjualan berhasil ditolak."
    );

    fetchAll();
  } catch (error) {
    console.log("KONFIRMASI ERROR:", error.response?.data);
    showMsg(
      error.response?.data?.message || "Gagal memproses penjualan.",
      "error"
    );
  } finally {
    setSubmitting(false);
    setShowKonfirmasiModal(false);
    setSelectedKonfirmasiItem(null);
    setKonfirmasiAction("DIKONFIRMASI");
  }
};

  const handleDelete = (id) => {
  setSelectedDeleteId(id);
  setShowDeleteModal(true);
};

const confirmDelete = async () => {
  try {
    await deletePenjualan(selectedDeleteId);
    showMsg("Data penjualan berhasil dihapus.");
    fetchAll();
  } catch {
    showMsg("Gagal menghapus data.", "error");
  } finally {
    setShowDeleteModal(false);
    setSelectedDeleteId(null);
  }
};

  const statusCounts = useMemo(() => {
    let tersedia = 0, reservasi = 0, terjual = 0, totalNominal = 0;
    dataPenjualan.forEach(item => {
      if (item.TGL_PENJUALAN_INV) {
        terjual++;
        totalNominal += Number(item.NOMINAL_PENJUALAN || 0);
      } else {
        const inv = inventarisMap[item.ID_INVENTARIS];
        if (inv?.STATUS_INV === "Dipinjam" || inv?.STATUS_INV === "Reservasi") reservasi++;
        else tersedia++;
      }
    });
    return { tersedia, reservasi, terjual, totalNominal };
  }, [dataPenjualan, inventarisMap]);

  const filtered = useMemo(() => {
    const getStatus = (item) => {
      const inv = inventarisMap[item.ID_INVENTARIS];
      return inv?.STATUS_INV || "Tersedia";
    };

    const getPriority = (item) => {
      const status = getStatus(item);

      if (can(["ks"])) {
        const order = {
          "Menunggu Konfirmasi": 1,
          "Dikonfirmasi": 2,
          "Ditolak": 3,
          "Dijual": 4,
          "Terjual": 5,
        };

        return order[status] || 99;
      }

      const order = {
        "Dikonfirmasi": 1,
        "Ditolak": 2,
        "Menunggu Konfirmasi": 3,
        "Dijual": 4,
        "Terjual": 5,
      };

      return order[status] || 99;
    };

    return dataPenjualan
      .filter(item => {
        const inv = inventarisMap[item.ID_INVENTARIS];
        const status = getStatus(item);
        const keyword = search.toLowerCase();

        const matchSearch =
          !keyword ||
          (inv?.NAMA_INVENTARIS || "").toLowerCase().includes(keyword) ||
          (inv?.KODE_INVENTARIS || "").toLowerCase().includes(keyword) ||
          String(item.ID_INVENTARIS).includes(keyword);

        const matchFilter =
          activeFilter === "Semua" || status === activeFilter;

        return matchSearch && matchFilter;
      })
      .sort((a, b) => {
        const priorityA = getPriority(a);
        const priorityB = getPriority(b);

        if (priorityA !== priorityB) return priorityA - priorityB;

        return new Date(b.TGL_PENGHAPUSAN_INV || 0) - new Date(a.TGL_PENGHAPUSAN_INV || 0);
      });
  }, [dataPenjualan, inventarisMap, search, activeFilter, can]);

  const dataBelumDikonfirmasiPdf = useMemo(() => {
    return dataPenjualan.filter((item) => {
      const inv = inventarisMap[item.ID_INVENTARIS];
      const status = inv?.STATUS_INV;

      return status === "Menunggu Konfirmasi" || status === "Ditolak";
    });
  }, [dataPenjualan, inventarisMap]);

  const showButtonPdfKepsek = can(["ks"]) && dataBelumDikonfirmasiPdf.length > 0;
  
  const canCreate = can(["s", "a"]);
  const iframeRef = useRef(null);

  const handlePrintPdf = useCallback(() => {
    const iframe = iframeRef.current;
    if (iframe && iframe.contentWindow) {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    }
  }, []);

  const filterTabs = ["Semua","Menunggu Konfirmasi","Dikonfirmasi","Ditolak","Dijual","Terjual",];
  
  const penjualanColumns = [
    {
      key: "kode",
      label: "Kode Aset",
      render: (_, item) => {
        const inv = inventarisMap[item.ID_INVENTARIS];
        return <span className="fw-semibold">{inv?.KODE_INVENTARIS || `INV-${item.ID_INVENTARIS}`}</span>;
      },
    },
    {
      key: "nama",
      label: "Nama Aset",
      render: (_, item) => inventarisMap[item.ID_INVENTARIS]?.NAMA_INVENTARIS || `Inventaris #${item.ID_INVENTARIS}`,
    },
    {
      key: "kondisi",
      label: "Kondisi",
      align: "center",
      render: (_, item) => <KondisiBadge kondisi={inventarisMap[item.ID_INVENTARIS]?.KONDISI_TERAKHIR_INV || "-"} />,
    },
    {
      key: "status",
      label: "Status",
      align: "center",
      render: (_, item) => <StatusBadge status={inventarisMap[item.ID_INVENTARIS]?.STATUS_INV || "Tersedia"} />,
    },
    { key: "TGL_PENGHAPUSAN_INV", label: "Tanggal Input", render: (value) => formatTanggal(value) },
    { key: "TGL_PENJUALAN_INV", label: "Tanggal Penjualan", render: (value) => formatTanggal(value) },
    { key: "NOMINAL_PENJUALAN", label: "Nominal", align: "right", render: (value) => formatRupiah(value) },
    {
      key: "actions",
      label: "Aksi",
      align: "center",
      sortable: false,
      render: (_, item) => {
        const status = inventarisMap[item.ID_INVENTARIS]?.STATUS_INV || "Tersedia";
        return (
          <div className="d-flex flex-wrap justify-content-center gap-2">
            {can(["ks"]) && status === "Menunggu Konfirmasi" && (
              <>
                <button type="button" className="btn btn-sm btn-primary" onClick={() => handleKonfirmasi(item)}>Konfirmasi</button>
                <button type="button" className="btn btn-sm btn-danger" onClick={() => handleTolak(item)}>Tolak</button>
              </>
            )}
            {can(["s", "a"]) && status === "Dikonfirmasi" && <button type="button" className="btn btn-sm btn-primary" onClick={() => handleJualBarang(item)}>Jual Barang</button>}
            {can(["s", "a"]) && status === "Dijual" && <button type="button" className="btn btn-sm btn-primary" onClick={() => handleTerjual(item)}>Terjual</button>}
            {can(["s", "a"]) && status !== "Terjual" && (
              <>
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => openEdit(item)}>Edit</button>
                <button type="button" className="btn btn-sm btn-danger" onClick={() => handleDelete(item.ID_PENGHAPUSAN_INV)}>Hapus</button>
              </>
            )}
          </div>
        );
      },
    },
  ];

  const usedInventarisIds = useMemo(() => {
    return new Set(
      dataPenjualan
        .filter(item => {
          const inv = inventarisMap[item.ID_INVENTARIS];
          return inv?.STATUS_INV !== "Ditolak";
        })
        .map(item => Number(item.ID_INVENTARIS))
    );
  }, [dataPenjualan, inventarisMap]);

  return (
    <div className="d-grid gap-4">
      {message.text && (
        <div className={`alert ${message.type === "success" ? "alert-success" : "alert-danger"}`}>{message.text}</div>
      )}

      <div className="row g-3">
        <div className="col-12 col-sm-6 col-xl"><div className="card shadow-sm border-0 p-3 h-100">
          <span className="text-muted small">Total Aset</span>
          <strong className="h5 fw-bold mb-0">{dataPenjualan.length}</strong>
        </div></div>
        <div className="col-12 col-sm-6 col-xl"><div className="card shadow-sm border-0 p-3 h-100">
          <span className="text-muted small">Tersedia</span>
          <strong className="h5 fw-bold text-success mb-0">{statusCounts.tersedia}</strong>
        </div></div>
        <div className="col-12 col-sm-6 col-xl"><div className="card shadow-sm border-0 p-3 h-100">
          <span className="text-muted small">Reservasi</span>
          <strong className="h5 fw-bold text-warning mb-0">{statusCounts.reservasi}</strong>
        </div></div>
        <div className="col-12 col-sm-6 col-xl"><div className="card shadow-sm border-0 p-3 h-100">
          <span className="text-muted small">Terjual</span>
          <strong className="h5 fw-bold text-primary mb-0">{statusCounts.terjual}</strong>
        </div></div>
        <div className="col-12 col-sm-6 col-xl"><div className="card shadow-sm border-0 p-3 h-100">
          <span className="text-muted small">Total Pemasukan</span>
          <strong className="h5 fw-bold text-info mb-0">{formatRupiah(statusCounts.totalNominal)}</strong>
        </div></div>
      </div>

      <DataTable
        title="Daftar Penjualan Aset"
        columns={penjualanColumns}
        data={filtered}
        loading={loading}
        emptyText="Belum ada data penjualan aset."
        searchActions={
          <div className="d-flex flex-wrap align-items-center gap-2">
            <SearchInput value={search} onChange={setSearch} placeholder="Cari nama atau kode aset..." />
            <select className="form-select form-select-sm" style={{ width: "14rem" }} value={activeFilter} onChange={(e) => setActiveFilter(e.target.value)}>
              {filterTabs.map(tab => <option key={tab} value={tab}>{tab}</option>)}
            </select>
          </div>
        }
        headerActions={
          <div className="d-flex flex-wrap gap-2">
            {showButtonPdfKepsek && <ButtonExportPdf label="Buat PDF" onClick={handleExportPdfBelumDikonfirmasi} />}
            {canCreate && <ButtonAdd label="Tambah Penjualan" onClick={openCreate} />}
          </div>
        }
      />
      {showModal && (
        <Modal title={editItem ? "Edit Penjualan" : "Tambah Penjualan Aset"} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit} className="d-grid gap-3">
            <div className="row g-3">
              <div className="col-md-6">
                <label>Aset</label>
                <select
                  value={form.ID_INVENTARIS}
                  onChange={e => setForm(p => ({ ...p, ID_INVENTARIS: e.target.value }))}
                  required
                  disabled={!!editItem}
                  className="form-select"
                >
                  <option value="">Pilih aset</option>
                  {inventarisList
                    .filter(i => {
                      const isCurrentEditItem =
                        editItem && Number(i.ID_INVENTARIS) === Number(editItem.ID_INVENTARIS);

                      return (
                        !i.IS_DELETE &&
                        (
                          isCurrentEditItem ||
                          (
                            !usedInventarisIds.has(Number(i.ID_INVENTARIS)) &&
                            ["Tersedia", "Dalam Perbaikan"].includes(i.STATUS_INV) &&
                            i.KONDISI_TERAKHIR_INV?.includes("Rusak")
                          )
                        )
                      );
                    })
                    .map(i => (
                      <option key={i.ID_INVENTARIS} value={i.ID_INVENTARIS}>
                        {i.KODE_INVENTARIS} — {i.NAMA_INVENTARIS}
                      </option>
                    ))}
                </select>
              </div>

              <div className="col-12">
                <label>Keterangan</label>
                <textarea
                  rows={4}
                  placeholder="Masukkan keterangan penjualan aset..."
                  value={form.KET_PENGHAPUSAN_INV}
                  onChange={e => setForm(p => ({ ...p, KET_PENGHAPUSAN_INV: e.target.value }))}
                  required
                  className="form-control"
                />
              </div>

              <div className="col-md-6">
                <label>Harga Jual (Rp)</label>
                <input
                  type="number"
                  min={1}
                  placeholder="Contoh: 2500000"
                  value={form.NOMINAL_PENJUALAN}
                  onChange={e => setForm(p => ({ ...p, NOMINAL_PENJUALAN: e.target.value }))}
                  required
                  className="form-control"
                />
              </div>
            </div>

            <div className="d-flex justify-content-end gap-2 mt-3">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setShowModal(false)}
              >
                Batal
              </button>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? "Menyimpan..." : (editItem ? "Perbarui" : "Simpan")}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {showDeleteModal && (
        <Modal title="Konfirmasi Hapus" onClose={() => setShowDeleteModal(false)}>
          <p>Yakin ingin menghapus data penjualan ini?</p>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => {
                setShowDeleteModal(false);
                setSelectedDeleteId(null);
              }}
            >
              Batal
            </button>

            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={confirmDelete}
            >
              Hapus
            </button>
          </div>
        </Modal>
      )}
      {showNipErrorModal && (
        <Modal
          title="NIP Validator Salah"
          onClose={() => setShowNipErrorModal(false)}
        >
          <p>NIP validator salah atau tidak ditemukan.</p>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 10,
              marginTop: 20,
            }}
          >
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowNipErrorModal(false)}
            >
              OK
            </button>
          </div>
        </Modal>
      )}
      {showKonfirmasiModal && (
        <Modal
          title={konfirmasiAction === "DIKONFIRMASI" ? "Konfirmasi Penjualan" : "Tolak Penjualan"}
          onClose={() => {
            setShowKonfirmasiModal(false);
            setSelectedKonfirmasiItem(null);
            setKonfirmasiAction("DIKONFIRMASI");
          }}
        >
          <p>
            Yakin ingin{" "}
            <strong>
              {konfirmasiAction === "DIKONFIRMASI" ? "mengonfirmasi" : "menolak"}
            </strong>{" "}
            penjualan inventaris{" "}
            <strong>
              {inventarisMap[selectedKonfirmasiItem?.ID_INVENTARIS]?.KODE_INVENTARIS}
              {" — "}
              {inventarisMap[selectedKonfirmasiItem?.ID_INVENTARIS]?.NAMA_INVENTARIS}
            </strong>
            ?
          </p>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 10,
              marginTop: 20,
            }}
          >
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => {
                setShowKonfirmasiModal(false);
                setSelectedKonfirmasiItem(null);
                setKonfirmasiAction("DIKONFIRMASI");
              }}
            >
              Batal
            </button>

            <button
              type="button"
              className={
                konfirmasiAction === "DIKONFIRMASI"
                  ? "btn btn-primary btn-sm"
                  : "btn btn-danger btn-sm"
              }
              onClick={confirmKonfirmasi}
            >
              {konfirmasiAction === "DIKONFIRMASI" ? "Konfirmasi" : "Tolak"}
            </button>
          </div>
        </Modal>
      )}

      {showTerjualModal && (
        <Modal
          title="Konfirmasi Barang Terjual"
          onClose={() => {
            setShowTerjualModal(false);
            setSelectedTerjualItem(null);
            setHargaJualFinal("");
            setFotoNotaFile(null);
          }}
        >
          <p>
            Masukkan harga jual final dan upload foto nota untuk inventaris{" "}
            <strong>
              {inventarisMap[selectedTerjualItem?.ID_INVENTARIS]?.KODE_INVENTARIS}
              {" — "}
              {inventarisMap[selectedTerjualItem?.ID_INVENTARIS]?.NAMA_INVENTARIS}
            </strong>
          </p>

          <div style={{ marginTop: 16 }}>
            <label style={{ display: "block", marginBottom: 8, fontWeight: 600 }}>
              Harga Jual Final <span style={{ color: "#dc2626" }}>*</span>
            </label>
            <input
              type="number"
              min={1}
              value={hargaJualFinal}
              onChange={(e) => setHargaJualFinal(e.target.value)}
              placeholder="Masukkan harga jual final"
              style={{
                width: "100%",
                padding: "12px 14px",
                borderRadius: 10,
                border: "1px solid #d6dbe4",
                outline: "none",
              }}
            />
          </div>

          <div style={{ marginTop: 16 }}>
            <label style={{ display: "block", marginBottom: 8, fontWeight: 600 }}>
              Bukti Foto Nota
            </label>
            <input
              type="file"
              accept=".jpg,.jpeg,.png"
              ref={fotoNotaRef}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) { setFotoNotaFile(null); return; }
                if (file.size > 2 * 1024 * 1024) {
                  showMsg("Ukuran foto nota maksimal 2MB.", "error");
                  e.target.value = "";
                  setFotoNotaFile(null);
                  return;
                }
                setFotoNotaFile(file);
              }}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: 10,
                border: "1px solid #d6dbe4",
                outline: "none",
              }}
            />
            {fotoNotaFile && (
              <div style={{ marginTop: 8, fontSize: 12, color: "#64748b" }}>
                File dipilih: {fotoNotaFile.name}
              </div>
            )}
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 10,
              marginTop: 20,
            }}
          >
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => {
                setShowTerjualModal(false);
                setSelectedTerjualItem(null);
                setHargaJualFinal("");
                setFotoNotaFile(null);
              }}
            >
              Batal
            </button>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={submitting}
              onClick={confirmTerjual}
            >
              {submitting ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </Modal>
      )}

      {pdfHtml && (
        <div className="position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-flex align-items-center justify-content-center p-3" style={{ zIndex: 2000 }} onClick={() => setPdfHtml(null)}>
          <div className="bg-white rounded shadow-lg p-4 w-100" style={{ maxWidth: 720 }} onClick={e => e.stopPropagation()}>
            <div className="d-flex align-items-center justify-content-between gap-3 mb-3">
              <div>
                <h2>Preview Laporan</h2>
                <p>Rincian Barang Belum Dikonfirmasi / Ditolak</p>
              </div>
              <div className="d-flex align-items-center gap-2">
                <button className="btn btn-primary btn-sm" onClick={handlePrintPdf}>
                  Cetak / Simpan PDF
                </button>
                <button className="btn btn-sm btn-outline-secondary" onClick={() => setPdfHtml(null)}>x</button>
              </div>
            </div>
            <div className="p-3 flex-grow-1 overflow-auto">
              <iframe
                ref={iframeRef}
                src={(() => {
                  const blob = new Blob([pdfHtml], { type: "text/html;charset=utf-8" });
                  const url = URL.createObjectURL(blob);
                  setTimeout(() => URL.revokeObjectURL(url), 5000);
                  return url;
                })()}
                title="PDF Preview"
                className="w-100 border rounded bg-white"
              />
            </div>
            <div className="border-top p-3 text-muted small">
              <span>Klik "Cetak / Simpan PDF" lalu pilih "Save as PDF" pada dialog printer untuk mengekspor sebagai file PDF</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
