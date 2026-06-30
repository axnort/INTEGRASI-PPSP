import { useEffect, useState, useMemo } from "react";
import api from "../../../../../api/sarpras/axiosInstance";
import { useAuth } from "../../../../../hooks/sarpras/useAuth";

const emptyForm = { NIP_KARYAWAN: "", TGL_LAPORAN_KERUSAKAN: new Date().toISOString().slice(0, 10), KETERANGAN_LAPORAN: "", ID_INVENTARIS: "", KONDISI_ASET: "Rusak", STATUS_LAPORAN: "Menunggu" };
const KONDISI_ASET_OPTIONS = ["Baik", "Rusak"];
const STATUS_LAPORAN_OPTIONS = ["Menunggu", "Tersedia", "Dalam Perbaikan"];

function toDateInputValue(value) {
  if (!value) return "";
  return String(value).slice(0, 10);
}

function formatDateOnly(value) {
  return toDateInputValue(value) || "-";
}

// PERBAIKAN: KONDISI_ASET dari laporan didahulukan, baru fallback ke inventaris
function getKondisiAset(data) {
  const nilai = data?.KONDISI_ASET || data?.inventaris?.KONDISI_TERAKHIR_INV || data?.KONDISI_TERAKHIR_INV;
  if (KONDISI_ASET_OPTIONS.includes(nilai)) return nilai;
  return "Rusak";
}

function getLinkedInventarisId(data) {
  return data?.inventaris?.ID_INVENTARIS || data?.ID_INVENTARIS || "";
}

function Modal({ title, onClose, children }) {
  return (
    <div className="modal fade show d-block" style={{ zIndex: 2000, background: "rgba(0,0,0,.45)", overflowY: "auto" }} onClick={onClose}>
      <div className="modal-dialog modal-dialog-centered modal-lg" onClick={e => e.stopPropagation()}>
        <div className="modal-content border-0 shadow">
          <div className="modal-header bg-primary text-white">
            <h5 className="modal-title">{title}</h5>
            <button type="button" className="btn-close btn-close-white" onClick={onClose} aria-label="Tutup"></button>
          </div>
          <div className="modal-body">{children}</div>
        </div>
      </div>
    </div>
  );
}

export default function LaporanKerusakan() {
  const { roleCode, user } = useAuth();
  const isGuru = roleCode === "g" || roleCode === "b";
  const isKoorSarpras = roleCode === "s";
  const isKepsek = roleCode === "ks";
  const isAdmin = roleCode === "a" || roleCode === "sys";
  const canCreate = isGuru || isKoorSarpras || isAdmin || isKepsek;
  const canUpdate = isGuru || isKoorSarpras || isAdmin || isKepsek;
  const canDelete = isKoorSarpras || isAdmin;
  const showAksiColumn = canUpdate || canDelete;
  const kondisiOptionsForRole = KONDISI_ASET_OPTIONS;
  const [data, setData] = useState([]);
  const [inventaris, setInventaris] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchField, setSearchField] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("Semua");
  const [searchAset, setSearchAset] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState({ text: "", type: "" });
  const [formErrors, setFormErrors] = useState({});
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [detailTarget, setDetailTarget] = useState(null);
  const nipLogin = user?.NIP_KARYAWAN || user?.nip || user?.npp || localStorage.getItem("npp") || "";
  const showAsetListInForm = !editId || isGuru;
  const canEditOwnReport = d => isAdmin || isKoorSarpras || isKepsek || (isGuru && String(d?.NIP_KARYAWAN || "") === nipLogin);
  const searchFieldOptions = [
    { value: "ALL", label: "Semua Kolom" },
    { value: "NIP_KARYAWAN", label: "NIP Pelapor" },
    { value: "TGL_LAPORAN_KERUSAKAN", label: "Tanggal" },
    { value: "ASET", label: "Data Aset" },
    { value: "KETERANGAN_LAPORAN", label: "Keterangan" },
    { value: "KONDISI_ASET", label: "Kondisi" },
    { value: "STATUS_LAPORAN", label: "Status" },
  ];

  useEffect(() => {
    if (!isGuru || editId) return;
    if (!nipLogin) return;
    setForm(prev => (prev.NIP_KARYAWAN === nipLogin ? prev : { ...prev, NIP_KARYAWAN: nipLogin }));
  }, [isGuru, editId, nipLogin]);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [lapRes, invRes] = await Promise.all([api.get("/tr-laporan-kerusakan"), api.get("/mst-inventaris")]);
      setData(Array.isArray(lapRes.data) ? lapRes.data : []);
      setInventaris((Array.isArray(invRes.data) ? invRes.data : []).filter(i => !i.IS_DELETE));
    } catch { showMsg("Gagal memuat data.", "error"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);
  const showMsg = (t, type = "success") => { setMsg({ text: t, type }); setTimeout(() => setMsg({ text: "", type: "" }), 3500); };

  const openCreate = () => {
    setEditId(null);
    setSearchAset("");
    setForm({ ...emptyForm, NIP_KARYAWAN: nipLogin });
    setFormErrors({});
    setShowForm(true);
  };

  const openEdit = d => {
    const kondisiAwal = getKondisiAset(d);
    const kondisiRole = kondisiOptionsForRole.includes(kondisiAwal) ? kondisiAwal : "Rusak";
    const statusLaporan = d.STATUS_LAPORAN_KERUSAKAN || "Menunggu";
    setSearchAset("");
    setEditId(d.ID_TR_LAPORAN);
    setForm({ NIP_KARYAWAN: d.NIP_KARYAWAN || nipLogin, TGL_LAPORAN_KERUSAKAN: toDateInputValue(d.TGL_LAPORAN_KERUSAKAN), KETERANGAN_LAPORAN: d.KETERANGAN_LAPORAN || "", ID_INVENTARIS: getLinkedInventarisId(d), KONDISI_ASET: kondisiRole, STATUS_LAPORAN: statusLaporan });
    setFormErrors({});
    setShowForm(true);
  };

  const daftarAsetReferensi = useMemo(() => {
    const kw = searchAset.toLowerCase().trim();
    const sumber = inventaris.filter(i => !i.IS_DELETE);
    if (!kw) return sumber;
    return sumber.filter(i =>
      i.KODE_INVENTARIS?.toLowerCase().includes(kw) || i.NAMA_INVENTARIS?.toLowerCase().includes(kw)
    );
  }, [inventaris, searchAset]);

  const pilihAsetKeKeterangan = aset => {
    setForm(prev => ({
      ...prev,
      ID_INVENTARIS: aset.ID_INVENTARIS,
    }));
    setFormErrors(prev => ({
      ...prev,
      ID_INVENTARIS: undefined,
    }));
  };

  const asetTerpilih = useMemo(
    () => inventaris.find(item => String(item.ID_INVENTARIS) === String(form.ID_INVENTARIS)) || null,
    [inventaris, form.ID_INVENTARIS]
  );

  const validateForm = () => {
    const errors = {};
    if (!form.NIP_KARYAWAN || !form.NIP_KARYAWAN.trim()) {
      errors.NIP_KARYAWAN = "NIP Pelapor wajib diisi.";
    }
    if (showAsetListInForm && !form.ID_INVENTARIS) {
      errors.ID_INVENTARIS = "Aset wajib dipilih.";
    }
    if (!form.KETERANGAN_LAPORAN || !form.KETERANGAN_LAPORAN.trim()) {
      errors.KETERANGAN_LAPORAN = "Keterangan wajib diisi.";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async e => {
    e.preventDefault();
    if (editId && !canUpdate) { showMsg("Anda tidak memiliki akses untuk mengubah laporan.", "error"); return; }
    if (!editId && !canCreate) { showMsg("Anda tidak memiliki akses untuk membuat laporan.", "error"); return; }
    if (!validateForm()) {
      showMsg("Harap lengkapi field yang wajib di isi.", "error");
      return;
    }
    try {
      setSubmitting(true);
      const safeKondisi = KONDISI_ASET_OPTIONS.includes(form.KONDISI_ASET) ? form.KONDISI_ASET : "Rusak";
      const uiStatus = STATUS_LAPORAN_OPTIONS.includes(form.STATUS_LAPORAN) ? form.STATUS_LAPORAN : "Menunggu";
      const payload = editId
        ? { STATUS_LAPORAN_KERUSAKAN: uiStatus, KONDISI_ASET: safeKondisi, KETERANGAN_LAPORAN: form.KETERANGAN_LAPORAN, ID_INVENTARIS: form.ID_INVENTARIS }
        : { NIP_KARYAWAN: form.NIP_KARYAWAN, TGL_LAPORAN_KERUSAKAN: form.TGL_LAPORAN_KERUSAKAN, KETERANGAN_LAPORAN: form.KETERANGAN_LAPORAN, STATUS_LAPORAN_KERUSAKAN: uiStatus, KONDISI_ASET: safeKondisi, ID_INVENTARIS: form.ID_INVENTARIS };
      if (editId) await api.post(`/tr-laporan-kerusakan/update/${editId}`, payload);
      else await api.post("/tr-laporan-kerusakan/create", payload);
      showMsg(editId ? (isGuru ? "Perubahan data berhasil." : "Validasi laporan berhasil disimpan.") : "Laporan kerusakan berhasil dibuat.");
      setShowForm(false); fetchAll();
    } catch (err) { showMsg(err.response?.data?.message || "Gagal.", "error"); }
    finally { setSubmitting(false); }
  };

  const openDeleteModal = id => {
    if (!canDelete) { showMsg("Anda tidak memiliki akses untuk menghapus laporan.", "error"); return; }
    setDeleteTargetId(id);
    setShowDeleteModal(true);
  };

  const openDetailModal = d => { setDetailTarget(d); setShowDetailModal(true); };
  const closeDetailModal = () => { setShowDetailModal(false); setDetailTarget(null); };
  const closeDeleteModal = () => { if (deleting) return; setShowDeleteModal(false); setDeleteTargetId(null); };

  const handleDeleteConfirm = async () => {
    if (!deleteTargetId) return;
    try {
      setDeleting(true);
      await api.delete(`/tr-laporan-kerusakan/delete/${deleteTargetId}`);
      showMsg("Laporan dihapus.");
      setShowDeleteModal(false);
      setDeleteTargetId(null);
      fetchAll();
    } catch { showMsg("Gagal.", "error"); }
    finally { setDeleting(false); }
  };

  const filtered = useMemo(() => {
    const kw = search.toLowerCase();
    const getDateValue = d => {
      const dt = new Date(String(d.TGL_LAPORAN_KERUSAKAN || "").replace(" ", "T"));
      return Number.isNaN(dt.getTime()) ? 0 : dt.getTime();
    };
    const matchesSearch = d => {
      if (!kw) return true;

      const values = {
        NIP_KARYAWAN: String(d.NIP_KARYAWAN || "").toLowerCase(),
        TGL_LAPORAN_KERUSAKAN: String(d.TGL_LAPORAN_KERUSAKAN || "").toLowerCase(),
        ASET: `${d.inventaris ? `${d.inventaris.KODE_INVENTARIS || ""} ${d.inventaris.NAMA_INVENTARIS || ""}` : d.ID_INVENTARIS || ""}`.toLowerCase(),
        KETERANGAN_LAPORAN: String(d.KETERANGAN_LAPORAN || "").toLowerCase(),
        KONDISI_ASET: String(getKondisiAset(d) || "").toLowerCase(),
        STATUS_LAPORAN: String(d.STATUS_LAPORAN_KERUSAKAN || "Menunggu").toLowerCase(),
      };

      if (searchField === "ALL") {
        return Object.values(values).some(value => value.includes(kw));
      }

      return (values[searchField] || "").includes(kw);
    };

    return data
      .filter(d => {
        const matchSearch = matchesSearch(d);
        const kondisiAset = getKondisiAset(d);
        const matchStatus = filterStatus === "Semua" || kondisiAset === filterStatus;
        return matchSearch && matchStatus;
      })
      .sort((a, b) => {
        const kondisiA = getKondisiAset(a) === "Baik";
        const kondisiB = getKondisiAset(b) === "Baik";
        if (kondisiA !== kondisiB) return kondisiA ? 1 : -1;
        return getDateValue(b) - getDateValue(a);
      });
  }, [data, search, searchField, filterStatus]);

  const statusColorMap = s => ({ "Baik": "text-bg-success", "Rusak": "text-bg-warning" }[s] || "text-bg-secondary");

  return (
    <div className="">
      {isGuru && (
        <div className="alert alert-success py-2">
          Guru hanya dapat membuat laporan kerusakan untuk aset. Koor Sarpras akan memvalidasi laporan.
        </div>
      )}

      {msg.text && <div className={`alert ${msg.type === "error" ? "alert-danger" : "alert-success"} py-2`}>{msg.text}</div>}

      {showForm && (
        <div className="card shadow-sm border-0 mb-3 p-3">
          <h2>{editId ? "Edit Laporan Kerusakan" : "Buat Laporan Kerusakan"}</h2>
          <form onSubmit={handleSubmit} className="row g-3" noValidate>
            <div className="col-md-6">
              <label>NIP Pelapor <span className="text-danger">*</span></label>
              <input 
                className={`form-control ${formErrors.NIP_KARYAWAN ? "is-invalid" : ""}`} 
                value={form.NIP_KARYAWAN} 
                onChange={e => {
                  setForm(p => ({ ...p, NIP_KARYAWAN: e.target.value }));
                  if (formErrors.NIP_KARYAWAN) {
                    setFormErrors(prev => ({ ...prev, NIP_KARYAWAN: undefined }));
                  }
                }} 
                placeholder="NIP Karyawan" 
                required 
                readOnly={isGuru || !!editId} 
              />
              {formErrors.NIP_KARYAWAN && (
                <div className="invalid-feedback d-block">{formErrors.NIP_KARYAWAN}</div>
              )}
            </div>
            <div className="col-md-6"><label>Tanggal Laporan</label><input className="form-control" type="date" value={form.TGL_LAPORAN_KERUSAKAN} max={new Date().toISOString().slice(0, 10)} onChange={e => setForm(p => ({ ...p, TGL_LAPORAN_KERUSAKAN: e.target.value }))} required readOnly disabled={!!editId} /></div>
            {showAsetListInForm && (
              <div className="col-12">
                <label>List Data Aset (Pencarian Cepat) <span className="text-danger">*</span></label>
                <input className={`form-control ${formErrors.ID_INVENTARIS ? "is-invalid" : ""}`} value={searchAset} onChange={e => setSearchAset(e.target.value)} placeholder="Cari kode atau nama aset..." />
                {formErrors.ID_INVENTARIS && (
                  <div className="invalid-feedback d-block">{formErrors.ID_INVENTARIS}</div>
                )}
                <div style={{ 
                  marginTop: 8, 
                  border: formErrors.ID_INVENTARIS ? "1px solid #dc3545" : "1px solid #e2e8f0", 
                  borderRadius: 8, 
                  overflow: "hidden", 
                  background: "#fff" 
                }}>
                  <div style={{ 
                    padding: 10, 
                    borderBottom: "1px solid #e2e8f0", 
                    background: formErrors.ID_INVENTARIS ? "#f8d7da" : "#f8fafc", 
                    color: formErrors.ID_INVENTARIS ? "#842029" : "#475569", 
                    fontSize: 13 
                  }}>
                    {asetTerpilih ? (
                      <>
                        <strong>Aset terpilih:</strong> {asetTerpilih.KODE_INVENTARIS} - {asetTerpilih.NAMA_INVENTARIS}
                      </>
                    ) : (
                      <span className={formErrors.ID_INVENTARIS ? "text-danger fw-semibold" : ""}>
                        {formErrors.ID_INVENTARIS || "Belum ada aset yang dipilih."}
                      </span>
                    )}
                  </div>
                  <div style={{ maxHeight: 220, overflowY: "auto" }}>
                    {daftarAsetReferensi.length === 0 ? (
                      <div style={{ padding: "16px 14px", color: "#64748b", fontSize: 13 }}>Data aset tidak ditemukan.</div>
                    ) : (
                      daftarAsetReferensi.map(aset => (
                        <button
                          key={aset.ID_INVENTARIS}
                          type="button"
                          className={`btn btn-light w-100 d-flex rounded-0 border-0 border-bottom ${String(form.ID_INVENTARIS) === String(aset.ID_INVENTARIS) ? "active" : ""}`}
                          style={{
                            alignItems: "center",
                            borderRadius: 0,
                            borderLeft: "none",
                            borderRight: "none",
                            textAlign: "left",
                          }}
                          onClick={() => pilihAsetKeKeterangan(aset)}
                        >
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div className="fw-semibold text-truncate">
                              [Aset] {aset.KODE_INVENTARIS} - {aset.NAMA_INVENTARIS}
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
            {(isKoorSarpras || isAdmin) ? (
              <>
                <div className="col-md-6"><label>Kondisi Aset</label>
                  <select value={form.KONDISI_ASET || "Rusak"} onChange={e => {
                    const nextKondisi = e.target.value;
                    setForm(p => ({
                      ...p,
                      KONDISI_ASET: nextKondisi,
                      STATUS_LAPORAN: nextKondisi === "Baik" ? "Tersedia" : "Dalam Perbaikan",
                    }));
                  }} className="form-select">
                    {KONDISI_ASET_OPTIONS.map(k => <option key={k} value={k}>{k}</option>)}
                  </select>
                </div>
                <div className="col-md-6"><label>Status Laporan</label>
                  <select value={form.STATUS_LAPORAN || "Menunggu"} onChange={e => {
                    const nextStatus = e.target.value;
                    setForm(p => ({ ...p, STATUS_LAPORAN: nextStatus, KONDISI_ASET: nextStatus === "Tersedia" ? "Baik" : nextStatus === "Dalam Perbaikan" ? "Rusak" : p.KONDISI_ASET }));
                  }} className="form-select">
                    {STATUS_LAPORAN_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </>
            ) : (
              <>
                <div className="col-md-6"><label>Kondisi Aset</label><input className="form-control" type="text" value={form.KONDISI_ASET || getKondisiAset(form) || "Rusak"} readOnly /></div>
                <div className="col-md-6"><label>Status Laporan</label><input className="form-control" type="text" value={form.STATUS_LAPORAN || "Menunggu"} readOnly /></div>
              </>
            )}
            <div className="col-12">
              <label>Keterangan Kerusakan + Ruangan <span className="text-danger">*</span></label>
              <textarea 
                className={`form-control ${formErrors.KETERANGAN_LAPORAN ? "is-invalid" : ""}`} 
                rows={3} 
                value={form.KETERANGAN_LAPORAN} 
                onChange={e => {
                  setForm(p => ({ ...p, KETERANGAN_LAPORAN: e.target.value }));
                  if (formErrors.KETERANGAN_LAPORAN) {
                    setFormErrors(prev => ({ ...prev, KETERANGAN_LAPORAN: undefined }));
                  }
                }} 
                placeholder="Jelaskan kerusakan secara detail serta ruangannya..." 
                required 
              />
              {formErrors.KETERANGAN_LAPORAN && (
                <div className="invalid-feedback d-block">{formErrors.KETERANGAN_LAPORAN}</div>
              )}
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
            {canCreate && <button className="btn btn-sm btn-primary" onClick={openCreate}>+ Buat Laporan</button>}
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            <select
              className="form-select form-select-sm"
              value={searchField}
              onChange={e => setSearchField(e.target.value)}
            >
              {searchFieldOptions.map(option => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>

            <div className="input-group input-group-sm">
              <i className="bi bi-search" aria-hidden="true"></i>
              <input
                placeholder={
                  searchField === "ALL"
                    ? "Cari data laporan..."
                    : `Cari ${searchFieldOptions.find(item => item.value === searchField)?.label || "data"}...`
                }
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="form-control"
              />
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            {["Semua", ...KONDISI_ASET_OPTIONS].map(f => (
              <button key={f} type="button" className={`btn btn-sm ${filterStatus === f ? "btn-primary" : "btn-outline-primary"}`} onClick={() => setFilterStatus(f)}>{f}</button>
            ))}
          </div>
        </div>
        <div className="table-responsive">
          <table className="table table-striped-even table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>ID</th><th>NIP Pelapor</th><th>Tanggal</th><th>Data Aset Barang</th><th>Kondisi Aset</th><th>Status</th>
                {showAksiColumn && <th>Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan={showAksiColumn ? 7 : 6} className="text-center text-muted py-4">Memuat...</td></tr>
                : filtered.length === 0 ? <tr><td colSpan={showAksiColumn ? 7 : 6} className="text-center text-muted py-4">Tidak ada data</td></tr>
                  : filtered.map(d => {
                    const status = getKondisiAset(d);
                    const lapStatus = d.STATUS_LAPORAN_KERUSAKAN || "Menunggu";
                    const lapStatusBadgeColor = lapStatus === "Tersedia" ? "text-bg-success" : lapStatus === "Dalam Perbaikan" ? "text-bg-warning" : "text-bg-secondary";
                    const rowCanEdit = canEditOwnReport(d);
                    return (
                      <tr key={d.ID_TR_LAPORAN}>
                        <td className="font-monospace text-secondary">{d.ID_TR_LAPORAN}</td>
                        <td>{d.NIP_KARYAWAN}</td>
                        <td>{formatDateOnly(d.TGL_LAPORAN_KERUSAKAN)}</td>
                        <td style={{ maxWidth: 280 }}>
                          <button
                            type="button"
                            className="btn btn-sm btn-warning text-white"
                            onClick={() => openDetailModal(d)}
                            style={{
                              width: "100%",
                              textAlign: "left",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {d.inventaris
                              ? `${d.inventaris.KODE_INVENTARIS} - ${d.inventaris.NAMA_INVENTARIS}`
                              : "Lihat"}
                          </button>
                        </td>
                        <td><span className={`badge ${statusColorMap(status)}`}>{status}</span></td>
                        <td><span className={`badge ${lapStatusBadgeColor}`}>{lapStatus}</span></td>
                        {showAksiColumn && (
                          <td>
                            <div className="d-inline-flex flex-wrap justify-content-center gap-2">
                              {rowCanEdit && (roleCode !== 'b' || d.STATUS_LAPORAN_KERUSAKAN === "Menunggu") && <button type="button" className="btn btn-sm btn-warning text-white" onClick={() => openEdit(d)}>{isKoorSarpras || isKepsek || isAdmin ? "Validasi" : "Edit"}</button>}
                              {canDelete && <button type="button" className="btn btn-sm btn-danger" onClick={() => openDeleteModal(d.ID_TR_LAPORAN)}>Hapus</button>}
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

      {/* Modal Hapus */}
      {showDeleteModal && (
        <Modal title="Konfirmasi Hapus Laporan" onClose={closeDeleteModal}>
          <p>Yakin ingin menghapus laporan ini? Data akan dihapus dan tidak bisa dipulihkan.</p>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-outline-secondary" onClick={closeDeleteModal} disabled={deleting}>Batal</button>
            <button type="button" className="btn btn-danger btn-sm" onClick={handleDeleteConfirm} disabled={deleting}>
              {deleting ? "Menghapus..." : "Ya, Hapus"}
            </button>
          </div>
        </Modal>
      )}

      {/* Modal Detail */}
      {showDetailModal && detailTarget && (
        <div className="modal fade show d-block" style={{ zIndex: 2000, background: "rgba(0,0,0,.45)", overflowY: "auto" }} onClick={closeDetailModal}>
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content border-0 shadow">
              <div className="modal-header bg-primary text-white">
                <h5 className="modal-title">Detail Keterangan Laporan</h5>
                <button type="button" className="btn-close btn-close-white" onClick={closeDetailModal} aria-label="Tutup"></button>
              </div>
              <div className="modal-body">
                <div style={{ display: "grid", gap: 8, marginBottom: 12, fontSize: 14 }}>
                  <div><strong>ID Laporan:</strong> {detailTarget.ID_TR_LAPORAN}</div>
                  <div><strong>NIP Pelapor:</strong> {detailTarget.NIP_KARYAWAN}</div>
                  <div><strong>Tanggal:</strong> {formatDateOnly(detailTarget.TGL_LAPORAN_KERUSAKAN)}</div>
                  <div><strong>Nama Data Aset:</strong> {(() => {
                    const inv = detailTarget.inventaris || inventaris.find(i => String(i.ID_TR_LAPORAN) === String(detailTarget.ID_TR_LAPORAN));
                    return inv ? `${inv.KODE_INVENTARIS} - ${inv.NAMA_INVENTARIS}` : "-";
                  })()}</div>
                  <div><strong>Kondisi Aset:</strong> {getKondisiAset(detailTarget)}</div>
                </div>
                <div style={{ padding: 12, background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, whiteSpace: "pre-wrap", lineHeight: 1.6, fontSize: 14 }}>
                  <div style={{ marginBottom: 6 }}><strong>Keterangan Laporan:</strong></div>
                  <div>{detailTarget.KETERANGAN_LAPORAN || "-"}</div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-sm btn-secondary" onClick={closeDetailModal}>Tutup</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
