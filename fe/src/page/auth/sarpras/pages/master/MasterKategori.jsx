import { useEffect, useState, useMemo } from "react";
import api from "../../../../../api/sarpras/axiosInstance";
import { useAuth } from "../../../../../hooks/sarpras/useAuth";
import Button from "../../../../../components/ui/Button.jsx";
import DataTable from "../../../../../components/ui/DataTable.jsx";
import SearchInput from "../../../../../components/ui/SearchInput.jsx";
import FormInput from "../../../../../components/ui/FormInput.jsx";
import FormSelect from "../../../../../components/ui/FormSelect.jsx";
import ActionMenu from "../../../../../components/ActionMenu.jsx";
import { ButtonAdd } from "../../../../../components/ui/Buttons.jsx";

export default function MasterKategori() {
  const { roleCode } = useAuth();
  const isGuru = roleCode === "g";
  const [data, setData] = useState([]);
  const [inventaris, setInventaris] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchField, setSearchField] = useState("ALL");
  const [form, setForm] = useState({ NAMA_KAT_BARANG: "" });
  const [editId, setEditId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState({ text: "", type: "" });
  const [showForm, setShowForm] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const searchFieldOptions = [
    { value: "ALL", label: "Semua Kolom" },
    { value: "NAMA_KAT_BARANG", label: "Nama Kategori" },
    { value: "ID_KAT_BARANG", label: "ID Kategori" },
  ];

  const fetch = async () => {
    try {
      setLoading(true);
      const [catRes, invRes] = await Promise.all([api.get("/ref-kategori-barang"), api.get("/mst-inventaris")]);
      setData(Array.isArray(catRes.data) ? catRes.data : []);
      setInventaris(Array.isArray(invRes.data) ? invRes.data : []);
    } catch { showMsg("Gagal memuat data.", "error"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const showMsg = (text, type = "success") => {
    setMsg({ text, type });
    setTimeout(() => setMsg({ text: "", type: "" }), 3000);
  };

  const openCreate = () => { setEditId(null); setForm({ NAMA_KAT_BARANG: "" }); setShowForm(true); };
  const openEdit = item => { setEditId(item.ID_KAT_BARANG); setForm({ NAMA_KAT_BARANG: item.NAMA_KAT_BARANG }); setShowForm(true); };

  const handleSubmit = async e => {
    e.preventDefault();
    if (!form.NAMA_KAT_BARANG.trim()) { showMsg("Nama kategori wajib diisi.", "error"); return; }
    const isDuplicate = data.some(d => d.NAMA_KAT_BARANG.toLowerCase() === form.NAMA_KAT_BARANG.trim().toLowerCase() && d.ID_KAT_BARANG !== editId);
    if (isDuplicate) { showMsg("Nama kategori sudah ada.", "error"); return; }
    try {
      setSubmitting(true);
      if (editId) await api.post(`/ref-kategori-barang/update/${editId}`, form);
      else await api.post("/ref-kategori-barang/create", form);
      showMsg(editId ? "Kategori berhasil diperbarui." : "Kategori berhasil ditambahkan.");
      setShowForm(false); fetch();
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
    // cek ulang apakah kategori sedang digunakan
    const used = inventaris.some(i => !i.IS_DELETE && String(i.ID_KAT_BARANG) === String(deleteTargetId));
    if (used) {
      showMsg("Data yang digunakan tidak bisa di hapus.", "error");
      setShowDeleteModal(false);
      setDeleteTargetId(null);
      return;
    }
    try {
      setDeleting(true);
      await api.delete(`/ref-kategori-barang/delete/${deleteTargetId}`);
      showMsg("Dihapus.");
      setShowDeleteModal(false);
      setDeleteTargetId(null);
      fetch();
    } catch (err) { showMsg(err.response?.data?.message || "Gagal menghapus. Kategori mungkin sedang digunakan.", "error"); }
    finally { setDeleting(false); }
  };

  const filtered = useMemo(() => {
    const kw = search.toLowerCase();

    return data.filter(d => {
      if (!kw) return true;

      const values = {
        NAMA_KAT_BARANG: String(d.NAMA_KAT_BARANG || "").toLowerCase(),
        ID_KAT_BARANG: String(d.ID_KAT_BARANG || "").toLowerCase(),
      };

      if (searchField === "ALL") {
        return Object.values(values).some(value => value.includes(kw));
      }

      return (values[searchField] || "").includes(kw);
    });
  }, [data, search, searchField]);

  const columns = [
    { key: "ID_KAT_BARANG", label: "ID", align: "center", render: (value) => <code className="adminlte-code">{value}</code> },
    { key: "NAMA_KAT_BARANG", label: "Nama Kategori", render: (value) => <span className="fw-semibold">{value}</span> },
    ...(!isGuru ? [{
      key: "actions",
      label: "Aksi",
      sortable: false,
      align: "center",
      render: (_, item) => (
        <ActionMenu actions={[
          { label: "Edit", onClick: () => openEdit(item), color: "var(--brand-secondary-500)" },
          { label: "Hapus", onClick: () => openDeleteModal(item.ID_KAT_BARANG), color: "var(--error)" },
        ]} />
      ),
    }] : []),
  ];

  const deleteTargetUsed = inventaris.some(i => !i.IS_DELETE && String(i.ID_KAT_BARANG) === String(deleteTargetId));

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
            <h3 className="card-title mb-0 fw-bold">{editId ? "Edit Kategori" : "Tambah Kategori"}</h3>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="card-body">
              <FormInput
                label="Nama Kategori"
                value={form.NAMA_KAT_BARANG}
                onChange={e => setForm({ NAMA_KAT_BARANG: e.target.value })}
                placeholder="Contoh: Elektronik, Meubel..."
                required
                wrapperClassName="mb-0"
              />
            </div>
            <div className="card-footer bg-white d-flex justify-content-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>Batal</Button>
              <Button type="submit" disabled={submitting}>{submitting ? "Menyimpan..." : "Simpan"}</Button>
            </div>
          </form>
        </div>
      )}

      <DataTable
        columns={columns}
        data={filtered}
        loading={loading}
        emptyText="Tidak ada data kategori."
        title="Kelola Kategori Barang"
        searchActions={
          <div className="d-flex flex-wrap align-items-center gap-2">
            <FormSelect
              value={searchField}
              onChange={e => setSearchField(e.target.value)}
              options={searchFieldOptions}
              wrapperClassName="mb-0"
              className="form-select-sm"
              style={{ width: 170 }}
            />
            <SearchInput
              placeholder={searchField === "ALL" ? "Cari kategori..." : `Cari ${searchFieldOptions.find(item => item.value === searchField)?.label || "data"}...`}
              value={search}
              onChange={setSearch}
              onSearch={setSearch}
            />
            <span className="badge text-bg-secondary">{filtered.length} kategori</span>
          </div>
        }
        headerActions={!isGuru && <ButtonAdd label="Tambah Kategori" onClick={openCreate} />}
      />

      {showDeleteModal && (
        <>
          <div className="modal-backdrop fade show" onClick={closeDeleteModal}></div>
          <div className="modal fade show d-block" tabIndex="-1" role="dialog" aria-modal="true">
            <div className="modal-dialog modal-dialog-centered modal-sm" role="document">
              <div className="modal-content">
                <div className="d-flex align-items-center justify-content-between gap-3 p-3 bg-primary text-white">
                  <h5 className="modal-title text-white mb-0">Konfirmasi Hapus Kategori</h5>
                  <button type="button" className="btn-close btn-close-white" onClick={closeDeleteModal} aria-label="Tutup"></button>
                </div>
                <div className="modal-body">
                  <p className="mb-0">
                    {deleteTargetUsed
                      ? "Yakin ingin menghapus data kategori ini? Data yang digunakan tidak bisa dihapus."
                      : "Yakin ingin menghapus data kategori ini? Data akan dihapus dari daftar dan tidak bisa dipulihkan."}
                  </p>
                </div>
                <div className="modal-footer">
                  {deleteTargetUsed ? (
                    <Button variant="secondary" onClick={closeDeleteModal}>Tutup</Button>
                  ) : (
                    <>
                      <Button variant="secondary" onClick={closeDeleteModal} disabled={deleting}>Batal</Button>
                      <Button variant="danger" onClick={handleDeleteConfirm} disabled={deleting}>{deleting ? "Menghapus..." : "Ya, Hapus"}</Button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
