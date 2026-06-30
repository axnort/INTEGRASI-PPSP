import { useEffect, useMemo, useState, useCallback } from "react";
import { useAlert } from "../../../hooks/useAlert.js";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useSiswaAuth } from "../../../context/SiswaAuthContext.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import Button from "../../../components/ui/Button.jsx";
import ActionMenu from "../../../components/ActionMenu.jsx";
import { ButtonAdd } from "../../../components/ui/Buttons.jsx";
import {
  fetchStatusPengajuanMitra,
  submitPengajuan,
  updatePengajuanMitra,
  deletePengajuanMitra
} from "../../../api/kurikulum/apiMitraPKL.js";

const initialForm = {
  NAMA_MITRA_PKL: "",
  ALAMAT_MITRA_PKL: "",
  NO_TELP_MITRA_PKL: ""
};

export default function PengajuanSiswa({ onTotalChange, title }) {
  const alert = useAlert();
  const { user } = useAuth();
  const { siswa } = useSiswaAuth();

  const isSiswa = useMemo(() => !!siswa && window.location.pathname.startsWith("/siswa"), [siswa]);
  
  const userMenus = useMemo(
    () => (user && Array.isArray(user.menus) ? user.menus.map((menu) => menu?.nama_menu).filter(Boolean) : []),
    [user],
  );

  const canView = isSiswa || userMenus.includes("mitra_pkl_read");

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const [filterInput, setFilterInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  const [selectedRow, setSelectedRow] = useState(null);
  const [formData, setFormData] = useState(initialForm);
  const [formErrors, setFormErrors] = useState({});

  const loadData = useCallback(async () => {
    if (!canView) {
      alert.error("Akses ditolak untuk memuat data pengajuan.");
      return;
    }

    setLoading(true);
    try {
      const params = {
        page,
        per_page: perPage,
      };

      if (statusFilter) params.STATUS_MITRA_PKL = statusFilter;

      // Note: fetchStatusPengajuanMitra returns student-only submissions on the backend if authenticated as a student
      const response = await fetchStatusPengajuanMitra(params);
      
      const payload = response?.data ?? response;
      let list = Array.isArray(payload) ? payload : (Array.isArray(payload?.data) ? payload.data : []);
      let responseMeta = response?.meta || null;

      // Client-side search filtering (if needed)
      if (searchQuery.trim()) {
        const kw = searchQuery.trim().toLowerCase();
        list = list.filter((row) =>
          (row.NAMA_MITRA_PKL || "").toLowerCase().includes(kw) ||
          (row.ALAMAT_MITRA_PKL || "").toLowerCase().includes(kw) ||
          (row.NO_TELP_MITRA_PKL || "").toLowerCase().includes(kw)
        );
      }

      setItems(list);
      setMeta(responseMeta);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal mengambil data pengajuan.");
    } finally {
      setLoading(false);
    }
  }, [canView, page, perPage, searchQuery, statusFilter, alert]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (!active) return;
      await loadData();
    };
    run();
    return () => {
      active = false;
    };
  }, [loadData]);

  useEffect(() => {
    if (onTotalChange) {
      onTotalChange(meta?.total ?? items.length);
    }
  }, [items.length, meta?.total, onTotalChange]);

  const validate = (form) => {
    const errors = {};
    if (!form.NAMA_MITRA_PKL?.trim()) {
      errors.NAMA_MITRA_PKL = "Nama Perusahaan wajib diisi";
    }
    if (!form.ALAMAT_MITRA_PKL?.trim()) {
      errors.ALAMAT_MITRA_PKL = "Alamat Perusahaan wajib diisi";
    }
    if (!form.NO_TELP_MITRA_PKL?.trim()) {
      errors.NO_TELP_MITRA_PKL = "Nomor Telepon Perusahaan wajib diisi";
    } else if (!/^\d+$/.test(form.NO_TELP_MITRA_PKL)) {
      errors.NO_TELP_MITRA_PKL = "Nomor Telepon harus berupa angka";
    }
    return errors;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const openCreate = () => {
    setFormData(initialForm);
    setFormErrors({});
    setShowCreate(true);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    const errors = validate(formData);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setActionLoading(true);
    try {
      await submitPengajuan(formData);
      alert.success("Pengajuan mitra berhasil dikirim.");
      setShowCreate(false);
      loadData();
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal mengirim pengajuan.");
    } finally {
      setActionLoading(false);
    }
  };

  const openEdit = (row) => {
    setSelectedRow(row);
    setFormData({
      NAMA_MITRA_PKL: row.NAMA_MITRA_PKL || "",
      ALAMAT_MITRA_PKL: row.ALAMAT_MITRA_PKL || "",
      NO_TELP_MITRA_PKL: row.NO_TELP_MITRA_PKL || ""
    });
    setFormErrors({});
    setShowEdit(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    const errors = validate(formData);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setActionLoading(true);
    try {
      await updatePengajuanMitra(selectedRow.ID_MITRA_PKL, formData);
      alert.success("Pengajuan mitra berhasil diperbarui.");
      setShowEdit(false);
      loadData();
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal memperbarui pengajuan.");
    } finally {
      setActionLoading(false);
    }
  };

  const openDelete = (row) => {
    setSelectedRow(row);
    setShowDelete(true);
  };

  const handleDeleteConfirm = async () => {
    setActionLoading(true);
    try {
      await deletePengajuanMitra(selectedRow.ID_MITRA_PKL);
      alert.success("Pengajuan mitra berhasil dibatalkan.");
      setShowDelete(false);
      loadData();
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal membatalkan pengajuan.");
    } finally {
      setActionLoading(false);
    }
  };

  const openDetail = (row) => {
    setSelectedRow(row);
    setShowDetail(true);
  };

  const handleSort = (key, direction) => {
    setSortConfig({ key, direction });
  };

  const getSortValue = useCallback((item, key) => {
    const valueMap = {
      namaMitra: item.namaMitra,
      alamatMitra: item.alamatMitra,
      noTelpMitra: item.noTelpMitra,
      statusMitra: item.statusMitra,
    };
    return valueMap[key] ?? "";
  }, []);

  const tableRows = useMemo(() => {
    return items.map((row, index) => ({
      row_number: (page - 1) * perPage + index + 1,
      id: row.ID_MITRA_PKL,
      namaMitra: row.NAMA_MITRA_PKL || "-",
      alamatMitra: row.ALAMAT_MITRA_PKL || "-",
      noTelpMitra: row.NO_TELP_MITRA_PKL || "-",
      statusMitra: row.STATUS_MITRA_PKL || "-",
      kuotaPkl: row.KUOTA_PKL != null ? row.KUOTA_PKL : "-",
      raw: row,
    }));
  }, [items, page, perPage]);

  const sortedTableRows = useMemo(() => {
    if (!sortConfig.key) return tableRows;

    return [...tableRows].sort((a, b) => {
      let aValue = getSortValue(a, sortConfig.key);
      let bValue = getSortValue(b, sortConfig.key);

      if (aValue === null || aValue === undefined) aValue = "";
      if (bValue === null || bValue === undefined) bValue = "";

      if (typeof aValue === "string") aValue = aValue.toLowerCase();
      if (typeof bValue === "string") bValue = bValue.toLowerCase();

      if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [tableRows, sortConfig, getSortValue]);

  const tableColumns = [
    { key: "row_number", label: "#", align: "center", sortable: true },
    { key: "namaMitra", label: "Nama Perusahaan", sortable: true },
    { key: "alamatMitra", label: "Alamat Perusahaan", sortable: true },
    { key: "noTelpMitra", label: "Nomor Telepon", sortable: true },
    { key: "kuotaPkl", label: "Kuota PKL", align: "center", sortable: true },
    {
      key: "statusMitra",
      label: "Status",
      align: "center",
      sortable: true,
      render: (val) => {
        let badgeClass = "bg-secondary";
        if (val === "Aktif") badgeClass = "bg-success";
        else if (val === "Pengajuan") badgeClass = "bg-warning text-dark";
        else if (val === "Tidak Relevan") badgeClass = "bg-danger";
        return <span className={`badge ${badgeClass}`}>{val}</span>;
      }
    },
    {
      key: "aksi",
      label: "Aksi",
      align: "center",
      render: (_, row) => {
        const isLocked = row.statusMitra !== "Pengajuan";
        const actions = [
          { label: "Detail", onClick: () => openDetail(row.raw), color: "var(--brand-primary-500)" }
        ];

        if (isSiswa && !isLocked) {
          actions.push({
            label: "Edit",
            onClick: () => openEdit(row.raw),
            color: "var(--brand-warning-500)"
          });
          actions.push({
            label: "Batalkan",
            onClick: () => openDelete(row.raw),
            color: "var(--brand-danger-500)"
          });
        }

        return (
          <div onClick={(e) => e.stopPropagation()}>
            <ActionMenu actions={actions} />
          </div>
        );
      }
    }
  ];

  return (
    <div className="p-0">
      <DataTable
        title={title || (isSiswa ? "Pengajuan Saya" : "Pengajuan Siswa")}
        columns={tableColumns}
        data={sortedTableRows}
        loading={loading}
        emptyText="Belum ada data pengajuan."
        searchActions={
          <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end">
            <SearchInput
              placeholder="Cari Pengajuan..."
              value={filterInput}
              onChange={(val) => {
                setFilterInput(val);
                if (val === "") {
                  setPage(1);
                  setSearchQuery("");
                }
              }}
              onSearch={() => {
                setPage(1);
                setSearchQuery(filterInput);
              }}
              className="w-auto"
            />
          </div>
        }
        headerActions={
          <div className="d-flex flex-wrap align-items-center gap-2 w-100">
            <div className="d-flex flex-wrap align-items-center gap-2">
              {isSiswa && (
                <ButtonAdd onClick={openCreate}>
                  Pengajuan Perusahaan
                </ButtonAdd>
              )}
            </div>
            <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
              <FormSelect
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                placeholder="Status Pengajuan"
                options={[
                  { value: "Pengajuan", label: "Pengajuan" },
                  { value: "Aktif", label: "Aktif" },
                  { value: "Tidak Relevan", label: "Tidak Relevan" },
                ]}
                wrapperClassName="mb-0"
                className="form-select-sm"
                style={{ minWidth: "180px" }}
              />
            </div>
          </div>
        }
        meta={meta}
        onPageChange={(nextPage) => setPage(nextPage)}
        onPageSizeChange={(nextPerPage) => {
          setPerPage(nextPerPage);
          setPage(1);
        }}
        onSort={handleSort}
        sort={{ key: sortConfig.key, dir: sortConfig.direction }}
      />

      {/* Modal Detail */}
      {showDetail && selectedRow && (
        <Modal isOpen={showDetail} onClose={() => setShowDetail(false)} title="Detail Pengajuan">
          <div className="table-responsive">
            <table className="table table-striped table-sm">
              <tbody>
                <tr>
                  <th style={{ width: "40%" }} className="text-start">Nama Perusahaan</th>
                  <td className="text-start">{selectedRow.NAMA_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Alamat Perusahaan</th>
                  <td className="text-start">{selectedRow.ALAMAT_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">No. Telepon</th>
                  <td className="text-start">{selectedRow.NO_TELP_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Kuota PKL</th>
                  <td className="text-start">{selectedRow.KUOTA_PKL ?? "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Status</th>
                  <td className="text-start">
                    <span className={`badge ${selectedRow.STATUS_MITRA_PKL === 'Aktif' ? 'bg-success' : selectedRow.STATUS_MITRA_PKL === 'Pengajuan' ? 'bg-warning text-dark' : 'bg-danger'}`}>
                      {selectedRow.STATUS_MITRA_PKL || "-"}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-3">
            <Button variant="secondary" onClick={() => setShowDetail(false)}>
              Tutup
            </Button>
          </div>
        </Modal>
      )}

      {/* Modal Create */}
      {showCreate && (
        <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Form Pengajuan Perusahaan Baru">
          <form onSubmit={handleCreateSubmit}>
            <FormInput
              label="Nama Perusahaan"
              name="NAMA_MITRA_PKL"
              value={formData.NAMA_MITRA_PKL}
              onChange={handleInputChange}
              error={formErrors.NAMA_MITRA_PKL}
              required
              placeholder="Masukkan nama perusahaan..."
            />
            <FormInput
              label="Alamat Perusahaan"
              name="ALAMAT_MITRA_PKL"
              value={formData.ALAMAT_MITRA_PKL}
              onChange={handleInputChange}
              error={formErrors.ALAMAT_MITRA_PKL}
              required
              placeholder="Masukkan alamat lengkap perusahaan..."
            />
            <FormInput
              label="Nomor Telepon Perusahaan"
              name="NO_TELP_MITRA_PKL"
              value={formData.NO_TELP_MITRA_PKL}
              onChange={handleInputChange}
              error={formErrors.NO_TELP_MITRA_PKL}
              required
              placeholder="Contoh: 021XXXXXX atau 08XXXXXXXXXX"
            />
            <div className="d-flex justify-content-end gap-2 mt-4">
              <Button type="button" variant="secondary" onClick={() => setShowCreate(false)} disabled={actionLoading}>
                Batal
              </Button>
              <Button type="submit" variant="primary" disabled={actionLoading}>
                {actionLoading ? "Mengirim..." : "Ajukan Perusahaan"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal Edit */}
      {showEdit && selectedRow && (
        <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Edit Pengajuan Perusahaan">
          <form onSubmit={handleEditSubmit}>
            <FormInput
              label="Nama Perusahaan"
              name="NAMA_MITRA_PKL"
              value={formData.NAMA_MITRA_PKL}
              onChange={handleInputChange}
              error={formErrors.NAMA_MITRA_PKL}
              required
              placeholder="Masukkan nama perusahaan..."
            />
            <FormInput
              label="Alamat Perusahaan"
              name="ALAMAT_MITRA_PKL"
              value={formData.ALAMAT_MITRA_PKL}
              onChange={handleInputChange}
              error={formErrors.ALAMAT_MITRA_PKL}
              required
              placeholder="Masukkan alamat lengkap perusahaan..."
            />
            <FormInput
              label="Nomor Telepon Perusahaan"
              name="NO_TELP_MITRA_PKL"
              value={formData.NO_TELP_MITRA_PKL}
              onChange={handleInputChange}
              error={formErrors.NO_TELP_MITRA_PKL}
              required
              placeholder="Contoh: 021XXXXXX atau 08XXXXXXXXXX"
            />
            <div className="d-flex justify-content-end gap-2 mt-4">
              <Button type="button" variant="secondary" onClick={() => setShowEdit(false)} disabled={actionLoading}>
                Batal
              </Button>
              <Button type="submit" variant="primary" disabled={actionLoading}>
                {actionLoading ? "Menyimpan..." : "Simpan Perubahan"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal Delete/Cancel */}
      {showDelete && selectedRow && (
        <Modal isOpen={showDelete} onClose={() => setShowDelete(false)} title="Konfirmasi Batalkan Pengajuan">
          <div className="py-2 text-start">
            <p>Apakah Anda yakin ingin membatalkan pengajuan perusahaan <strong>{selectedRow.NAMA_MITRA_PKL}</strong>?</p>
            <p className="text-danger small"><i className="bi bi-info-circle me-1"></i>Tindakan ini tidak dapat diurungkan.</p>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-3">
            <Button variant="secondary" onClick={() => setShowDelete(false)} disabled={actionLoading}>
              Batal
            </Button>
            <Button variant="danger" onClick={handleDeleteConfirm} disabled={actionLoading}>
              {actionLoading ? "Memproses..." : "Ya, Batalkan"}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
