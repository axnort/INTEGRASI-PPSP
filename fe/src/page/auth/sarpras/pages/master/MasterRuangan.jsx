import { useEffect, useState, useMemo } from "react";
import api from "../../../../../api/sarpras/axiosInstance";
import { useAuth } from "../../../../../hooks/sarpras/useAuth";
import Button from "../../../../../components/ui/Button";
import DataTable from "../../../../../components/ui/DataTable.jsx";
import SearchInput from "../../../../../components/ui/SearchInput.jsx";
import FormInput from "../../../../../components/ui/FormInput.jsx";
import FormSelect from "../../../../../components/ui/FormSelect.jsx";
import Badge from "../../../../../components/ui/Badge.jsx";
import ActionMenu from "../../../../../components/ActionMenu.jsx";
import { ButtonAdd, ButtonExportPdf } from "../../../../../components/ui/Buttons.jsx";

const KONDISI_OPT = ["Baik", "Rusak"];
const emptyForm = { NAMA_RUANG: "", LUAS: "", KAPASITAS: "", KONDISI_RUANGAN: "Baik" };

const escapeHtml = (value) => String(value ?? "-")
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&#039;");

const openPrintableInventoryReport = ({ ruang, inventaris, hari, tanggal, waktu }) => {
  const rows = inventaris.length > 0
    ? inventaris.map((inv) => `
      <tr>
        <td>${escapeHtml(inv.KODE_INVENTARIS)}</td>
        <td>${escapeHtml(inv.NAMA_INVENTARIS)}</td>
        <td style="text-align:center">1</td>
        <td>${escapeHtml(inv.KONDISI_TERAKHIR_INV)}</td>
      </tr>`).join("")
    : `<tr><td colspan="4" style="text-align:center">Tidak ada inventaris di ruangan ini.</td></tr>`;

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Daftar Inventaris Ruangan</title>
  <style>
    body { font-family: Arial, sans-serif; color: #172033; padding: 28px; }
    .sheet { border: 1px solid #dbe3eb; border-radius: 12px; padding: 24px; }
    h1, h2, p { margin: 0; text-align: center; }
    h1 { font-size: 24px; letter-spacing: .4px; }
    h2 { font-size: 18px; margin-top: 8px; }
    .time { margin-top: 10px; font-size: 13px; color: #566273; }
    .line { border-top: 2px solid #1e3a5f; margin: 18px 0; }
    .meta { margin: 0 0 18px 0; line-height: 1.7; font-size: 14px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { background: #1e3a5f; color: #fff; padding: 10px; border: 1px solid #1e3a5f; }
    td { padding: 9px; border: 1px solid #d7dfe8; }
    tr:nth-child(even) td { background: #f7fafc; }
    .footer { margin-top: 18px; font-size: 11px; font-style: italic; color: #64748b; text-align: left; }
    @media print { body { padding: 0; } .no-print { display: none; } .sheet { border: none; } }
  </style>
</head>
<body>
  <button class="no-print" onclick="window.print()" style="margin-bottom:16px;padding:10px 14px;border:0;border-radius:8px;background:#1e3a5f;color:#fff;cursor:pointer">Cetak / Simpan PDF</button>
  <div class="sheet">
    <h1>DAFTAR INVENTARIS</h1>
    <h2>RUANG ${escapeHtml(String(ruang?.NAMA_RUANG || "-").toUpperCase())}</h2>
    <p class="time">${escapeHtml(hari)}, ${escapeHtml(tanggal)} ${escapeHtml(waktu)}</p>
    <div class="line"></div>
    <div class="meta">
      <strong>Nama Ruangan</strong> : ${escapeHtml(ruang?.NAMA_RUANG)}<br />
      <strong>ID Ruangan</strong> : ${escapeHtml(ruang?.ID_RUANG)}<br />
      <strong>Kondisi</strong> : ${escapeHtml(ruang?.KONDISI_RUANGAN)}
    </div>
    <table>
      <thead>
        <tr>
          <th>KODE INVENTARIS</th>
          <th>NAMA BARANG</th>
          <th>JUMLAH BARANG</th>
          <th>KONDISI BARANG</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="footer">Dokumen ini dicetak secara otomatis dari sistem inventaris sekolah.</div>
  </div>
</body>
</html>`;

  const viewer = window.open("", "_blank");
  if (!viewer) throw new Error("Gagal membuka laporan. Periksa popup blocker.");
  viewer.document.write(html);
  viewer.document.close();
};

function RoomPdfExportModal({ open, rooms = [], selectedRoomId, onSelectRoomId, onClose, onExport, exporting }) {
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    if (!open) setSearchTerm("");
  }, [open]);

  const filteredRooms = useMemo(() => {
    const kw = searchTerm.toLowerCase().trim();
    if (!kw) return rooms;
    return rooms.filter((room) => String(room.ID_RUANG || "").includes(kw) || String(room.NAMA_RUANG || "").toLowerCase().includes(kw));
  }, [rooms, searchTerm]);

  const selectedRoom = rooms.find((room) => String(room.ID_RUANG) === String(selectedRoomId));

  if (!open) return null;

  return (
    <>
      <div className="modal-backdrop fade show" onClick={onClose}></div>
      <div className="modal fade show d-block" tabIndex="-1" role="dialog" aria-modal="true">
        <div className="modal-dialog modal-dialog-centered" role="document" style={{ maxWidth: 560 }}>
          <div className="modal-content">
            <div className="d-flex align-items-center justify-content-between gap-3 p-3 bg-primary text-white">
              <div>
                <h5 className="modal-title text-white mb-0">Export PDF Ruangan</h5>
                <small className="text-white-50">Pilih ruangan untuk membuka laporan inventaris siap cetak.</small>
              </div>
              <button type="button" className="btn-close btn-close-white" onClick={onClose} aria-label="Tutup"></button>
            </div>
            <div className="modal-body">
              <FormInput
                label="Cari ruangan"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Ketik ID atau nama ruangan"
              />
              <div className="list-group">
                {filteredRooms.length === 0 ? (
                  <div className="text-center text-muted py-4">Ruangan tidak ditemukan.</div>
                ) : filteredRooms.map((room) => {
                  const active = String(selectedRoomId) === String(room.ID_RUANG);
                  return (
                    <button
                      key={room.ID_RUANG}
                      type="button"
                      onClick={() => onSelectRoomId(String(room.ID_RUANG))}
                      className={`list-group-item list-group-item-action d-flex justify-content-between align-items-center ${active ? "active" : ""}`}
                    >
                      <span>
                        <span className="fw-semibold d-block">{room.NAMA_RUANG || "-"}</span>
                        <small className={active ? "text-white-50" : "text-muted"}>ID {room.ID_RUANG} - {room.KONDISI_RUANGAN || "-"}</small>
                      </span>
                      {active && <i className="bi bi-check-lg"></i>}
                    </button>
                  );
                })}
              </div>
              {selectedRoom && (
                <div className="alert alert-info mt-3 mb-0">
                  Ruangan terpilih: <strong>{selectedRoom.NAMA_RUANG}</strong> (ID {selectedRoom.ID_RUANG})
                </div>
              )}
            </div>
            <div className="modal-footer">
              <Button variant="secondary" onClick={onClose} disabled={exporting}>Batal</Button>
              <Button variant="primary" onClick={onExport} disabled={exporting || !selectedRoomId}>
                {exporting ? "Menyusun..." : "Buka Laporan"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default function MasterRuangan() {
  const { roleCode } = useAuth();
  const isGuru = roleCode === "g";
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchField, setSearchField] = useState("ALL");
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState({ text: "", type: "" });
  const [showForm, setShowForm] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportRoomId, setExportRoomId] = useState("");
  const [exportingCsv, setExportingCsv] = useState(false);
  const searchFieldOptions = [
    { value: "ALL", label: "Semua Kolom" },
    { value: "NAMA_RUANG", label: "Nama Ruangan" },
    { value: "ID_RUANG", label: "ID Ruangan" },
    { value: "LUAS", label: "Luas" },
    { value: "KAPASITAS", label: "Kapasitas" },
    { value: "KONDISI_RUANGAN", label: "Kondisi" },
  ];

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await api.get("/mst-ruang");
      setData((Array.isArray(res.data) ? res.data : []).filter(d => !d.IS_DELETE));
    } catch { showMsg("Gagal memuat data.", "error"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const showMsg = (text, type = "success") => { setMsg({ text, type }); setTimeout(() => setMsg({ text: "", type: "" }), 3000); };
  const openCreate = () => { setEditId(null); setForm(emptyForm); setFormErrors({}); setShowForm(true); };
  const openEdit = d => { setEditId(d.ID_RUANG); setForm({ NAMA_RUANG: d.NAMA_RUANG || "", LUAS: d.LUAS || "", KAPASITAS: d.KAPASITAS || "", KONDISI_RUANGAN: d.KONDISI_RUANGAN || "Baik" }); setFormErrors({}); setShowForm(true); };

  const validateForm = () => {
    const errors = {};
    if (!form.NAMA_RUANG || !form.NAMA_RUANG.trim()) {
      errors.NAMA_RUANG = "Nama ruangan wajib diisi.";
    }
    if (form.LUAS === "" || Number(form.LUAS) <= 0) {
      errors.LUAS = "Luas ruangan wajib diisi dan harus lebih dari 0.";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async e => {
    e.preventDefault();
    if (!validateForm()) {
      showMsg("Harap lengkapi field yang wajib di isi.", "error");
      return;
    }
    try {
      setSubmitting(true);
      const payload = { ...form, LUAS: Number(form.LUAS), KAPASITAS: Number(form.KAPASITAS), IS_DELETE: 0 };
      if (editId) await api.post(`/mst-ruang/update/${editId}`, payload);
      else await api.post("/mst-ruang/create", payload);
      showMsg(editId ? "Ruangan berhasil diperbarui." : "Ruangan berhasil ditambahkan.");
      setShowForm(false); fetchData();
    } catch (err) { showMsg(err.response?.data?.message || "Gagal menyimpan.", "error"); }
    finally { setSubmitting(false); }
  };

  const openDeleteModal = id => {
    setDeleteTargetId(id);
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    if (deleting) return;
    setShowDeleteModal(false);
    setDeleteTargetId(null);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTargetId) return;
    try {
      setDeleting(true);
      await api.post(`/mst-ruang/update/${deleteTargetId}`, { IS_DELETE: 1 });
      showMsg("Ruangan berhasil dinonaktifkan.");
      setShowDeleteModal(false);
      setDeleteTargetId(null);
      fetchData();
    } catch { showMsg("Gagal menghapus.", "error"); }
    finally { setDeleting(false); }
  };

  const filtered = useMemo(() => {
    const kw = search.toLowerCase();

    return data.filter(d => {
      if (!kw) return true;

      const values = {
        NAMA_RUANG: String(d.NAMA_RUANG || "").toLowerCase(),
        ID_RUANG: String(d.ID_RUANG || "").toLowerCase(),
        LUAS: String(d.LUAS || "").toLowerCase(),
        KAPASITAS: String(d.KAPASITAS || "").toLowerCase(),
        KONDISI_RUANGAN: String(d.KONDISI_RUANGAN || "").toLowerCase(),
      };

      if (searchField === "ALL") {
        return Object.values(values).some(value => value.includes(kw));
      }

      return (values[searchField] || "").includes(kw);
    });
  }, [data, search, searchField]);

  const exportRooms = useMemo(() => [...data].sort((a, b) => Number(a.ID_RUANG || 0) - Number(b.ID_RUANG || 0)), [data]);

  const openExportModal = () => { setExportRoomId(""); setShowExportModal(true); };
  const closeExportModal = () => { if (exportingCsv) return; setShowExportModal(false); setExportRoomId(""); };

  const handleExportPdf = async () => {
    if (!exportRoomId) { showMsg("Pilih ruangan terlebih dahulu.", "error"); return; }
    try {
      setExportingCsv(true);
      const res = await api.get(`/mst-ruang/${exportRoomId}/detail`);
      const ruang = res.data?.ruang || res.data?.data?.ruang || null;
      const inventaris = Array.isArray(res.data?.inventaris) ? res.data.inventaris : [];

      const now = new Date();
      const hari = now.toLocaleDateString("id-ID", { weekday: "long" });
      const tanggal = now.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
      const waktu = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

      openPrintableInventoryReport({ ruang, inventaris, hari, tanggal, waktu });

      setShowExportModal(false); setExportRoomId("");
      showMsg("PDF ruangan berhasil dibuka.");
    } catch (err) { showMsg(err.response?.data?.message || err.message || "Gagal menyiapkan PDF.", "error"); }
    finally { setExportingCsv(false); }
  };

  const kondisiVariant = k => ({ "Baik": "success", "Rusak": "warning" }[k] || "secondary");

  const columns = [
    { key: "ID_RUANG", label: "ID", align: "center", render: (value) => <code className="adminlte-code">{value}</code> },
    { key: "NAMA_RUANG", label: "Nama Ruangan", render: (value) => <span className="fw-semibold">{value}</span> },
    { key: "LUAS", label: "Luas", render: (value) => value ? `${value} m2` : "-" },
    { key: "KAPASITAS", label: "Kapasitas", render: (value) => value ? `${value} orang` : "-" },
    { key: "KONDISI_RUANGAN", label: "Kondisi", render: (value) => <Badge variant={kondisiVariant(value)}>{value || "-"}</Badge> },
    ...(!isGuru ? [{
      key: "actions",
      label: "Aksi",
      sortable: false,
      align: "center",
      render: (_, item) => (
        <ActionMenu actions={[
          { label: "Edit", onClick: () => openEdit(item), color: "var(--brand-secondary-500)" },
          { label: "Hapus", onClick: () => openDeleteModal(item.ID_RUANG), color: "var(--error)" },
        ]} />
      ),
    }] : []),
  ];

  return (
    <div style={{ padding: 0 }}>
      {msg.text && (
        <div className={`alert ${msg.type === "error" ? "alert-danger" : "alert-success"} py-2`} role="alert">
          {msg.text}
        </div>
      )}

      {showForm && !isGuru && (
        <div className="card shadow-sm border-0 mb-3" style={{ borderRadius: 8 }}>
          <div className="card-header bg-white">
            <h3 className="card-title mb-0 fw-bold">{editId ? "Edit Ruangan" : "Tambah Ruangan"}</h3>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="card-body">
              <div className="row g-3">
                <div className="col-md-6">
                  <FormInput label="Nama Ruangan" value={form.NAMA_RUANG} onChange={e => setForm(p => ({ ...p, NAMA_RUANG: e.target.value }))} placeholder="Contoh: Lab Komputer 1" required maxLength={20} error={formErrors.NAMA_RUANG} wrapperClassName="mb-0" />
                </div>
                <div className="col-md-6">
                  <FormInput label="Luas (m2)" type="number" min={1} value={form.LUAS} onChange={e => setForm(p => ({ ...p, LUAS: e.target.value }))} placeholder="50" required error={formErrors.LUAS} wrapperClassName="mb-0" />
                </div>
                <div className="col-md-6">
                  <FormInput label="Kapasitas (orang)" type="number" min={1} value={form.KAPASITAS} onChange={e => setForm(p => ({ ...p, KAPASITAS: e.target.value }))} placeholder="30" wrapperClassName="mb-0" />
                </div>
                <div className="col-md-6">
                  <FormSelect label="Kondisi Ruangan" value={form.KONDISI_RUANGAN} onChange={e => setForm(p => ({ ...p, KONDISI_RUANGAN: e.target.value }))} options={KONDISI_OPT.map(k => ({ value: k, label: k }))} wrapperClassName="mb-0" />
                </div>
              </div>
            </div>
            <div className="card-footer bg-white d-flex justify-content-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>Batal</Button>
              <Button type="submit" disabled={submitting}>{submitting ? "Menyimpan..." : "Simpan"}</Button>
            </div>
          </form>
        </div>
      )}

      <RoomPdfExportModal
        open={showExportModal}
        rooms={exportRooms}
        selectedRoomId={exportRoomId}
        onSelectRoomId={(id) => setExportRoomId(prev => prev === String(id) ? "" : String(id))}
        onClose={closeExportModal}
        onExport={handleExportPdf}
        exporting={exportingCsv}
      />

      <DataTable
        columns={columns}
        data={filtered}
        loading={loading}
        emptyText="Tidak ada data ruangan."
        title="Kelola Ruangan"
        searchActions={
          <div className="d-flex flex-wrap align-items-center gap-2">
            <FormSelect
              value={searchField}
              onChange={e => setSearchField(e.target.value)}
              options={searchFieldOptions}
              wrapperClassName="mb-0"
              className="form-select-sm"
              style={{ width: 160 }}
            />
            <SearchInput
              placeholder={searchField === "ALL" ? "Cari ruangan..." : `Cari ${searchFieldOptions.find(item => item.value === searchField)?.label || "data"}...`}
              value={search}
              onChange={setSearch}
              onSearch={setSearch}
            />
            <span className="badge text-bg-secondary">{filtered.length} ruangan</span>
          </div>
        }
        headerActions={!isGuru && (
          <div className="d-flex flex-wrap align-items-center gap-2">
            <ButtonAdd label="Tambah Ruangan" onClick={openCreate} />
            <ButtonExportPdf label="Export PDF" onClick={openExportModal} />
          </div>
        )}
      />

      {showDeleteModal && (
        <>
          <div className="modal-backdrop fade show" onClick={closeDeleteModal}></div>
          <div className="modal fade show d-block" tabIndex="-1" role="dialog" aria-modal="true">
            <div className="modal-dialog modal-dialog-centered modal-sm" role="document">
              <div className="modal-content">
                <div className="d-flex align-items-center justify-content-between gap-3 p-3 bg-primary text-white">
                  <h5 className="modal-title text-white mb-0">Konfirmasi Hapus Ruangan</h5>
                  <button type="button" className="btn-close btn-close-white" onClick={closeDeleteModal} aria-label="Tutup"></button>
                </div>
                <div className="modal-body">
                  <p className="mb-0">Yakin ingin menghapus ruangan ini? Data akan dinonaktifkan dan tidak tampil lagi di daftar master.</p>
                </div>
                <div className="modal-footer">
                  <Button variant="secondary" onClick={closeDeleteModal} disabled={deleting}>Batal</Button>
                  <Button variant="danger" onClick={handleDeleteConfirm} disabled={deleting}>{deleting ? "Menghapus..." : "Ya, Hapus"}</Button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
