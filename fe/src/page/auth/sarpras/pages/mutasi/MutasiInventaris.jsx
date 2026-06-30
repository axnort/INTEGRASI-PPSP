import { useEffect, useState, useMemo, useRef } from "react";
import { useLocation, useNavigate } from "react-router";
import api from "../../../../../api/sarpras/axiosInstance";
import { useAuth } from "../../../../../hooks/sarpras/useAuth";

const emptyForm = { ID_INVENTARIS: "", ID_RUANG: "", TGL_MULAI_PENEMPATAN: "", KONDISI_ASET: "" };

const getPenempatanId = d => d.ID_TR_PENEMPATAN ?? d.ID_PENEMPATAN;
const getTanggalPenempatan = d => d.TGL_PENEMPATAN ?? d.TGL_MULAI_PENEMPATAN ?? d.tgl_penempatan ?? d.tgl_mulai_penempatan ?? "";
const parseDatetime = value => {
  if (!value) return null;
  const dt = new Date(String(value).replace(" ", "T"));
  return Number.isNaN(dt.getTime()) ? null : dt;
};
const toDatetimeInputValue = value => {
  if (!value) return "";
  const normalized = String(value).replace(" ", "T");
  return normalized.slice(0, 16);
};
const toApiDatetimeValue = value => {
  if (!value) return "";
  return value.includes("T") ? `${value.replace("T", " ")}:00` : value;
};
const getTodayMinDatetimeValue = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const hour = String(now.getHours()).padStart(2, "0");
  const minute = String(now.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hour}:${minute}`;
};
const formatDatetimeDisplay = value => {
  if (!value) return "-";
  return String(value).replace("T", " ").slice(0, 19);
};

const getKondisiAset = d => {
  return d?.KONDISI_ASET || d?.inventaris?.KONDISI_TERAKHIR_INV || "Rusak";
};

const kondisiBadgeClass = s => ({ "Baik": "text-bg-success", "Rusak": "text-bg-warning" }[s] || "text-bg-secondary");

const getAssetDetailUrl = kode => {
  const baseUrl = (import.meta.env.VITE_PUBLIC_APP_URL || import.meta.env.VITE_APP_URL || window.location.origin).replace(/\/$/, "");
  return `${baseUrl}/sarpras/qr/inventaris/${encodeURIComponent(kode)}`;
};

const KONDISI_ASET_OPTIONS = ["Baik", "Rusak"];
// Status yang tidak boleh di-mutasi karena sedang dalam proses penjualan
const STATUS_PENJUALAN = ["Menunggu Konfirmasi", "Dikonfirmasi", "Dijual", "Terjual"];

function Modal({ title, onClose, children }) {
  return (
    <div className="position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-flex align-items-center justify-content-center p-3" style={{ zIndex: 2000 }} onClick={onClose}>
      <div className="bg-white rounded shadow-lg p-4 w-100" style={{ maxWidth: 960, maxHeight: "90vh", overflowY: "auto" }} onClick={e => e.stopPropagation()}>
        <div className="d-flex align-items-center justify-content-between gap-3 mb-3">
          <h2>{title}</h2>
          <button className="btn btn-sm btn-outline-secondary" onClick={onClose}>x</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

function SearchableSelect({ options, value, onChange, placeholder, required, getLabel, error }) {
  const [searchText, setSearchText] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef(null);

  const filtered = options.filter(o => getLabel(o).toLowerCase().includes(searchText.toLowerCase()));
  const selected = options.find(o => String(o.id) === String(value));

  const handleSelect = (opt) => {
    onChange(String(opt.id));
    setSearchText("");
    setIsOpen(false);
  };

  return (
    <div style={{ position: "relative" }}>
      <input
        ref={inputRef}
        type="text"
        placeholder={placeholder}
        value={isOpen ? searchText : (selected ? getLabel(selected) : "")}
        onChange={e => { setSearchText(e.target.value); setIsOpen(true); }}
        onFocus={() => setIsOpen(true)}
        onBlur={() => setTimeout(() => setIsOpen(false), 150)}
        required={required && !value}
        className={error ? "is-invalid" : ""}
        style={{
          width: "100%",
          padding: "8px 12px",
          border: error ? "1px solid #dc3545" : "1px solid #cbd5e1",
          borderRadius: "6px",
          fontSize: "14px",
          fontFamily: "inherit",
          boxSizing: "border-box"
        }}
      />
      {error && <div className="invalid-feedback d-block">{error}</div>}
      {isOpen && (
        <div style={{
          position: "absolute",
          top: "100%",
          left: 0,
          right: 0,
          marginTop: "4px",
          background: "#fff",
          border: "1px solid #cbd5e1",
          borderRadius: "6px",
          maxHeight: "200px",
          overflowY: "auto",
          zIndex: 10,
          boxShadow: "0 4px 6px rgba(0,0,0,0.1)"
        }}>
          {filtered.length === 0 ? (
            <div style={{ padding: "12px", color: "#94a3b8", textAlign: "center", fontSize: "13px" }}>Tidak ada opsi</div>
          ) : (
            filtered.map(opt => (
              <div
                key={opt.id}
                onMouseDown={e => { e.preventDefault(); handleSelect(opt); }}
                style={{
                  padding: "10px 12px",
                  cursor: "pointer",
                  background: String(opt.id) === String(value) ? "#f0f9ff" : "transparent",
                  borderLeft: String(opt.id) === String(value) ? "3px solid #0d6efd" : "3px solid transparent",
                  color: String(opt.id) === String(value) ? "#0d6efd" : "#334155",
                  fontSize: "13px",
                  fontWeight: String(opt.id) === String(value) ? 600 : 400,
                  transition: "background 0.15s"
                }}
                onMouseEnter={e => e.currentTarget.style.background = "#f1f5f9"}
                onMouseLeave={e => e.currentTarget.style.background = String(opt.id) === String(value) ? "#f0f9ff" : "transparent"}
              >
                {getLabel(opt)}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function QRModal({ item, onClose }) {
  const kode = item.KODE_INVENTARIS || item.ID_INVENTARIS || "inventaris";
  const detailUrl = getAssetDetailUrl(kode);
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(detailUrl)}`;
  const downloadUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(detailUrl)}`;
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }} onClick={onClose}>
      <div className="card shadow-sm border-0 mb-3" onClick={e => e.stopPropagation()} style={{ width: "min(320px, 90vw)", margin: 0, overflow: "hidden" }}>
        <div className="card-header bg-white d-flex flex-wrap align-items-center justify-content-between gap-2" style={{ justifyContent: "center", background: "#0d6efd", borderRadius: "10px 10px 0 0", padding: "12px 16px" }}>
          <h3 style={{ margin: 0, color: "#fff", fontSize: 16, fontFamily: "inherit", fontWeight: 600 }}>QR Code Penempatan</h3>
        </div>
        <div style={{ padding: 24, textAlign: "center" }}>
          <img src={qrUrl} alt="QR Code" style={{ width: 200, height: 200, borderRadius: 8, border: "1px solid #e2e8f0", marginBottom: 12 }} />
          <div style={{ fontWeight: 700, fontSize: 15, color: "#1a2947" }}>{kode}</div>
          <div style={{ fontSize: 13, color: "#64748b", marginBottom: 16 }}>{item.NAMA_INVENTARIS}</div>
          <div style={{ textAlign: "left", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 10, fontSize: 12, color: "#334155", overflowWrap: "anywhere", marginBottom: 14 }}>{detailUrl}</div>
          <a href={downloadUrl} download={`qr-${kode}.png`} target="_blank" rel="noreferrer" className="btn btn-sm btn-primary" style={{ display: "inline-block", textDecoration: "none", padding: "9px 20px", borderRadius: 10, fontSize: 13 }}>Unduh QR Code</a>
        </div>
      </div>
    </div>
  );
}

export default function MutasiInventaris() {
  const { roleCode } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isGuru = roleCode === "g";
  const canWrite = !isGuru;
  const [data, setData] = useState([]);
  const [inventaris, setInventaris] = useState([]);
  const [ruangan, setRuangan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchField, setSearchField] = useState("ALL");
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState({ text: "", type: "" });
  const [formErrors, setFormErrors] = useState({});
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [qrItem, setQrItem] = useState(null);
  const todayMinDatetime = getTodayMinDatetimeValue();
  const formRef = useRef(null);
  const searchFieldOptions = [
    { value: "ALL", label: "Semua Kolom" },
    { value: "INVENTARIS", label: "Inventaris" },
    { value: "RUANGAN", label: "Ruangan" },
    { value: "KONDISI_ASET", label: "Kondisi" },
    { value: "TANGGAL", label: "Tanggal Penempatan" },
  ];

  useEffect(() => {
    if (location.state?.filterNoRoom && !loading && inventaris.length > 0) {
      openCreate();
      // Clear state to avoid reopening on refresh
      navigate(location.pathname, { replace: true, state: {} });
      showMsg("Menampilkan barang yang belum memiliki penempatan ruangan.", "info");
    }
  }, [location.state, loading, inventaris]);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [pen, inv, rua] = await Promise.all([
        api.get("/tr-penempatan-inventaris"),
        api.get("/mst-inventaris"),
        api.get("/mst-ruang"),
      ]);
      setData(Array.isArray(pen.data) ? pen.data : []);
      setInventaris((Array.isArray(inv.data) ? inv.data : []).filter(i => !i.IS_DELETE));
      setRuangan((Array.isArray(rua.data) ? rua.data : []).filter(r => !r.IS_DELETE));
    } catch { showMsg("Gagal memuat data.", "error"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);
  const showMsg = (t, type = "success") => { setMsg({ text: t, type }); setTimeout(() => setMsg({ text: "", type: "" }), 3000); };

  const usedInventarisIds = useMemo(
    () => new Set(data.map(d => Number(d.ID_INVENTARIS)).filter(v => !Number.isNaN(v))),
    [data]
  );

  const openCreate = () => {
    if (invTersedia.length === 0) {
      showMsg("Semua inventaris sudah ada di mutasi. Jika ingin ubah lokasi, silakan gunakan tombol Edit.", "error");
      return;
    }
    setEditId(null);
    setForm({ ...emptyForm, TGL_MULAI_PENEMPATAN: todayMinDatetime });
    setFormErrors({});
    setShowForm(true);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
  };
  const openEdit = d => {
    setEditId(getPenempatanId(d));
    setForm({
      ID_INVENTARIS: String(d.ID_INVENTARIS),
      ID_RUANG: String(d.ID_RUANG),
      TGL_MULAI_PENEMPATAN: todayMinDatetime,
      KONDISI_ASET: d.KONDISI_ASET || d.inventaris?.KONDISI_TERAKHIR_INV || "Rusak",
    });
    setFormErrors({});
    setShowForm(true);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
  };

  const validateForm = () => {
    const errors = {};
    if (!form.ID_INVENTARIS) {
      errors.ID_INVENTARIS = "Inventaris wajib dipilih.";
    }
    if (!form.ID_RUANG) {
      errors.ID_RUANG = "Ruangan mutasi wajib dipilih.";
    }
    if (!form.KONDISI_ASET) {
      errors.KONDISI_ASET = "Kondisi aset wajib dipilih.";
    }
    if (!form.TGL_MULAI_PENEMPATAN) {
      errors.TGL_MULAI_PENEMPATAN = "Tanggal penempatan wajib diisi.";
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
    const inv = inventaris.find(i => i.ID_INVENTARIS == form.ID_INVENTARIS);
    if (!editId && inv && !["Tersedia", "Aktif"].includes(inv.STATUS_INV)) { showMsg("Hanya inventaris berstatus Tersedia yang bisa dipindahkan.", "error"); return; }
    if (!editId) {
      const sudahAda = data.some(d => Number(d.ID_INVENTARIS) === Number(form.ID_INVENTARIS));
      if (sudahAda) {
        showMsg("Kode inventaris sudah ada di mutasi. Silakan edit data yang sudah ada.", "error");
        return;
      }
    }

    try {
      setSubmitting(true);
      const payload = {
        ID_INVENTARIS: Number(form.ID_INVENTARIS),
        ID_RUANG: Number(form.ID_RUANG),
        TGL_PENEMPATAN: toApiDatetimeValue(form.TGL_MULAI_PENEMPATAN),
      };
      if (editId) {
        await api.post(`/tr-penempatan-inventaris/update/${editId}`, payload);
        // update kondisi aset pada inventaris agar data aset mengikuti mutasi
        try { await api.post(`/mst-inventaris/update/${form.ID_INVENTARIS}`, { ID_RUANG: Number(form.ID_RUANG), KONDISI_TERAKHIR_INV: form.KONDISI_ASET }); } catch (_) { }
      } else {
        await api.post("/tr-penempatan-inventaris/create", payload);
        // update kondisi aset pada inventaris agar data aset mengikuti mutasi
        try { await api.post(`/mst-inventaris/update/${form.ID_INVENTARIS}`, { ID_RUANG: Number(form.ID_RUANG), KONDISI_TERAKHIR_INV: form.KONDISI_ASET }); } catch (_) { }
      }
      showMsg(editId ? "Penempatan diperbarui." : "Penempatan berhasil dicatat.");
      setShowForm(false); fetchAll();
    } catch (err) { showMsg(err.response?.data?.message || "Gagal.", "error"); }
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
      await api.delete(`/tr-penempatan-inventaris/delete/${deleteTargetId}`);
      showMsg("Dihapus.");
      setShowDeleteModal(false);
      setDeleteTargetId(null);
      fetchAll();
    } catch {
      showMsg("Gagal.", "error");
    } finally {
      setDeleting(false);
    }
  };



  const filtered = useMemo(() => {
    const kw = search.toLowerCase();
    return [...data].sort((a, b) => {
      const aEditTime = parseDatetime(a.LAST_EDIT_AT) || parseDatetime(a.TGL_MULAI_PENEMPATAN);
      const bEditTime = parseDatetime(b.LAST_EDIT_AT) || parseDatetime(b.TGL_MULAI_PENEMPATAN);
      return (bEditTime?.getTime() || 0) - (aEditTime?.getTime() || 0);
    }).filter(d => {
      const inv = inventaris.find(i => i.ID_INVENTARIS === d.ID_INVENTARIS);
      // Sembunyikan aset yang sedang dalam proses penjualan
      if (inv && STATUS_PENJUALAN.includes(inv.STATUS_INV)) return false;
      const rua = ruangan.find(r => r.ID_RUANG === d.ID_RUANG);
      if (!kw) return true;

      const values = {
        INVENTARIS: `${inv?.NAMA_INVENTARIS || ""} ${inv?.KODE_INVENTARIS || ""}`.toLowerCase(),
        RUANGAN: `${rua?.NAMA_RUANG || ""}`.toLowerCase(),
        KONDISI_ASET: `${getKondisiAset(d) || ""}`.toLowerCase(),
        TANGGAL: `${formatDatetimeDisplay(getTanggalPenempatan(d))}`.toLowerCase(),
      };

      if (searchField === "ALL") {
        return Object.values(values).some(value => value.includes(kw));
      }

      return (values[searchField] || "").includes(kw);
    });
  }, [data, inventaris, ruangan, search, searchField]);

  const invTersedia = inventaris.filter(
    i => ["Tersedia", "Aktif"].includes(i.STATUS_INV) && !usedInventarisIds.has(Number(i.ID_INVENTARIS))
  );

  return (
    <div className="">
      {qrItem && (
        <QRModal
          item={qrItem.item}
          onClose={() => setQrItem(null)}
        />
      )}

      {isGuru && (
        <div className="alert alert-success py-2">
          Guru hanya dapat melihat data mutasi dan penempatan inventaris.
        </div>
      )}

      {msg.text && <div className={`alert ${msg.type === "error" ? "alert-danger" : "alert-success"} py-2`}>{msg.text}</div>}

      {canWrite && (
        <div className="alert alert-info py-2">
          Kode inventaris pada mutasi tidak boleh dobel. Jika inventaris sudah terdaftar, ubah datanya lewat tombol <strong>Edit</strong>.
        </div>
      )}

      {showForm && canWrite && (
        <div ref={formRef} className="card shadow-sm border-0 mb-3 p-3" style={{ scrollMarginTop: '20px' }}>
          <h2>{editId ? "Edit Mutasi" : "Catat Mutasi"}</h2>
          <form onSubmit={handleSubmit} className="row g-3" noValidate>
            <div className="col-md-6"><label>Inventaris Barang *</label>
              <SearchableSelect
                options={(editId ? inventaris : invTersedia).map(i => ({ id: i.ID_INVENTARIS, label: `${i.KODE_INVENTARIS} — ${i.NAMA_INVENTARIS}` }))}
                value={form.ID_INVENTARIS}
                onChange={v => {
                  setForm(p => ({ ...p, ID_INVENTARIS: v }));
                  if (formErrors.ID_INVENTARIS) {
                    setFormErrors(prev => ({ ...prev, ID_INVENTARIS: undefined }));
                  }
                }}
                placeholder="Cari kode atau nama inventaris..."
                getLabel={o => o.label}
                required
                error={formErrors.ID_INVENTARIS}
              />
            </div>
            <div className="col-md-6"><label>Ruangan Mutasi *</label>
              <SearchableSelect
                options={ruangan.map(r => ({ id: r.ID_RUANG, label: `${r.NAMA_RUANG} (${r.KONDISI_RUANGAN || "-"})` }))}
                value={form.ID_RUANG}
                onChange={v => {
                  setForm(p => ({ ...p, ID_RUANG: v }));
                  if (formErrors.ID_RUANG) {
                    setFormErrors(prev => ({ ...prev, ID_RUANG: undefined }));
                  }
                }}
                placeholder="Cari nama ruangan..."
                getLabel={o => o.label}
                required
                error={formErrors.ID_RUANG}
              />
            </div>
            <div className="col-md-6"><label>Kondisi Aset *</label>
              <select 
                className={`form-select ${formErrors.KONDISI_ASET ? "is-invalid" : ""}`} 
                value={form.KONDISI_ASET} 
                onChange={e => {
                  setForm(p => ({ ...p, KONDISI_ASET: e.target.value }));
                  if (formErrors.KONDISI_ASET) {
                    setFormErrors(prev => ({ ...prev, KONDISI_ASET: undefined }));
                  }
                }} 
                required
              >
                <option value="">Pilih kondisi</option>
                {KONDISI_ASET_OPTIONS.map(k => <option key={k} value={k}>{k}</option>)}
              </select>
              {formErrors.KONDISI_ASET && <div className="invalid-feedback d-block">{formErrors.KONDISI_ASET}</div>}
            </div>
            <div className="col-md-6">
              <label>Tanggal Penempatan *</label>
              <input 
                type="datetime-local" 
                className={`form-control ${formErrors.TGL_MULAI_PENEMPATAN ? "is-invalid" : ""}`} 
                value={form.TGL_MULAI_PENEMPATAN} 
                onChange={e => {
                  setForm(p => ({ ...p, TGL_MULAI_PENEMPATAN: e.target.value }));
                  if (formErrors.TGL_MULAI_PENEMPATAN) {
                    setFormErrors(prev => ({ ...prev, TGL_MULAI_PENEMPATAN: undefined }));
                  }
                }} 
                required 
              />
              {formErrors.TGL_MULAI_PENEMPATAN && <div className="invalid-feedback d-block">{formErrors.TGL_MULAI_PENEMPATAN}</div>}
            </div>
            <div className="col-12 d-flex justify-content-end gap-2">
              <button type="submit" className="btn btn-sm btn-primary" disabled={submitting}>{submitting ? "Menyimpan..." : "Simpan"}</button>
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => setShowForm(false)}>Batal</button>
            </div>
          </form>
        </div>
      )}

      <div className="card shadow-sm border-0 mb-3">
        <div className="card-header bg-white d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex flex-wrap align-items-center gap-2">
            {canWrite && <button className="btn btn-sm btn-primary" onClick={openCreate}>+ Tambah Mutasi</button>}
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            <select className="form-select form-select-sm" value={searchField} onChange={e => setSearchField(e.target.value)}>
              {searchFieldOptions.map(option => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>

            <div className="input-group input-group-sm">
              <span className="input-group-text"><i className="bi bi-search"></i></span>
              <input
                className="form-control"
                placeholder={
                  searchField === "ALL"
                    ? "Cari inventaris, ruangan, kondisi, atau tanggal..."
                    : `Cari ${searchFieldOptions.find(item => item.value === searchField)?.label || "data"}...`
                }
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <span className="badge text-bg-secondary">{filtered.length} data</span>
          </div>
        </div>
        <div className="table-responsive">
          <table className="table table-striped-even table-hover align-middle mb-0">
            <thead><tr><th>ID</th><th>Inventaris Barang</th><th>Kondisi Aset</th><th>Ruangan</th><th>Tanggal Penempatan</th>{canWrite && <th>Aksi</th>}</tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={canWrite ? 10 : 9} className="text-center text-muted py-4">Memuat...</td></tr>
                : filtered.length === 0 ? <tr><td colSpan={canWrite ? 10 : 9} className="text-center text-muted py-4">Tidak ada data</td></tr>
                  : filtered.map(d => {
                    const inv = inventaris.find(i => i.ID_INVENTARIS === d.ID_INVENTARIS);
                    const ruaTujuan = ruangan.find(r => r.ID_RUANG === d.ID_RUANG);
                    const kondisi = getKondisiAset(d);
                    return (
                      <tr key={getPenempatanId(d)}>
                        <td className="font-monospace text-secondary">{getPenempatanId(d)}</td>
                        <td style={{ fontWeight: 600 }}>{inv?.NAMA_INVENTARIS || `#${d.ID_INVENTARIS}`}<div style={{ fontSize: 11, color: "#94a3b8" }}>{inv?.KODE_INVENTARIS}</div></td>
                        <td><span className={`badge ${kondisiBadgeClass(kondisi)}`}>{kondisi}</span></td>
                        <td>{ruaTujuan?.NAMA_RUANG || `#${d.ID_RUANG}`}</td>
                        <td>{formatDatetimeDisplay(getTanggalPenempatan(d))}</td>
                        {canWrite && (
                          <td>
                            <div className="d-inline-flex flex-wrap justify-content-center gap-2">
                              <button className="btn btn-sm btn-info text-white" onClick={() => setQrItem({ item: inv || d.inventaris || {} })} title="QR Code">QR</button>
                              <button className="btn-edit btn-edit-priority" onClick={() => openEdit(d)} title="Ubah lokasi/kondisi inventaris ini">Edit</button>
                              <button className="btn btn-sm btn-danger" onClick={() => openDeleteModal(getPenempatanId(d))}>Hapus</button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
            </tbody>
          </table>
        </div>
      </div>

      {showDeleteModal && (
        <Modal title="Konfirmasi Hapus Mutasi" onClose={closeDeleteModal}>
          <p>Yakin ingin menghapus data mutasi ini? Data akan dihapus dari daftar dan tidak bisa dipulihkan.</p>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={closeDeleteModal}
              disabled={deleting}
            >
              Batal
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={handleDeleteConfirm}
              disabled={deleting}
            >
              {deleting ? "Menghapus..." : "Ya, Hapus"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
