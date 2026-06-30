import { useEffect, useMemo, useState, useCallback } from "react";
import { Download, Plus } from "lucide-react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useAlert } from "../../../hooks/useAlert.js";
import Button from "../../../components/ui/Button.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";
import FormTextarea from "../../../components/ui/FormTextarea.jsx";
import ActionMenu from "../../../components/ActionMenu.jsx";
import Select from "../../../components/ui/Select.jsx";
import {
  createAtp,
  deleteAtp,
  fetchAtp,
  fetchAtpTujuanPembelajaranOptions,
  searchAtp,
  updateAtp,
} from "../../../api/kurikulum/apiArahTujuanPembelajaran.js";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

const initialForm = {
  ID_TUJUAN_PEMB: "",
  DESKRIPSI_ATP: "",
};

function ArahTujuanPembelajaranPage({
  selectedGuruMapelId = "",
  selectedMapelKode = "",
  selectedMapelKodeList = "",
  selectedMapelNama = "",
  selectedTa = "",
  selectedSemester = "",
  taOptions = [],
  onTaChange,
}) {
  const { user } = useAuth();
  const alert = useAlert();

  const userMenus = useMemo(
    () => (user && Array.isArray(user.menus) ? user.menus.map((m) => m?.nama_menu).filter(Boolean) : []),
    [user]
  );

  const canView = userMenus.includes("atp_read");
  const canCreate = userMenus.includes("atp_create");
  const canEdit = userMenus.includes("atp_update");
  const canDelete = userMenus.includes("atp_delete");
  const canDownload = userMenus.includes("atp_export");

  const [tpOptions, setTpOptions] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [appliedKeyword, setAppliedKeyword] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);
  const [createForm, setCreateForm] = useState(initialForm);
  const [editForm, setEditForm] = useState(initialForm);
  const [createErrors, setCreateErrors] = useState({});
  const [editErrors, setEditErrors] = useState({});
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const guruMapelScope = useMemo(
    () => ({
      ...(selectedGuruMapelId ? { ID_GURU_MAPEL: selectedGuruMapelId } : {}),
      ...(selectedMapelKode ? { KODE_MAPEL: selectedMapelKode } : {}),
      ...(selectedMapelKodeList ? { KODE_MAPEL_LIST: selectedMapelKodeList } : {}),
      ...(selectedMapelNama ? { NAMA_MAPEL: selectedMapelNama } : {}),
      ...(selectedTa ? { TA: selectedTa } : {}),
      ...(selectedSemester ? { SEMESTER: selectedSemester } : {}),
    }),
    [selectedGuruMapelId, selectedMapelKode, selectedMapelKodeList, selectedMapelNama, selectedTa, selectedSemester]
  );

  const loadData = useCallback(async (targetPage = 1, targetPerPage = 10, searchKeyword = "") => {
    if (!canView) return;
    setLoading(true);
    try {
      const params = { page: targetPage, per_page: targetPerPage, ...guruMapelScope };
      const response = searchKeyword.trim()
        ? await searchAtp(searchKeyword.trim(), params)
        : await fetchAtp(params);

      setRows(Array.isArray(response?.data) ? response.data : []);
      setMeta(response?.meta || null);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal mengambil data ATP.");
      setRows([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  }, [canView, guruMapelScope, alert]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadData(page, perPage, appliedKeyword);
    });
  }, [page, perPage, appliedKeyword, loadData]);

  useEffect(() => {
    const loadTp = async () => {
      try {
        const response = await fetchAtpTujuanPembelajaranOptions({ per_page: 100 });
        const tpRows = Array.isArray(response?.data) ? response.data : [];
        setTpOptions(
          tpRows.map((item) => ({
            value: String(item.ID_TUJUAN_PEMB),
            label: item.DESKRIPSI_TUJUAN_PEMB,
          }))
        );
      } catch {
        setTpOptions([]);
      }
    };
    loadTp();
  }, []);

  const handleSearch = () => {
    setPage(1);
    setAppliedKeyword(keyword);
  };

  const validate = (values) => {
    const errors = {};
    if (!values.ID_TUJUAN_PEMB) {
      errors.ID_TUJUAN_PEMB = "Tujuan Pembelajaran wajib dipilih.";
    }
    if (!String(values.DESKRIPSI_ATP || "").trim()) {
      errors.DESKRIPSI_ATP = "Deskripsi ATP wajib diisi.";
    }
    return errors;
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    const errors = validate(createForm);
    if (Object.keys(errors).length > 0) {
      setCreateErrors(errors);
      return;
    }

    const confirmed = await alert.confirm({
      title: "Konfirmasi Simpan",
      message: "Apakah Anda yakin ingin menyimpan data ATP ini?",
      confirmText: "Ya, Simpan",
    });

    if (!confirmed) return;

    setActionLoading(true);
    try {
      await createAtp({
        ID_TUJUAN_PEMB: Number(createForm.ID_TUJUAN_PEMB),
        DESKRIPSI_ATP: createForm.DESKRIPSI_ATP?.trim(),
        ID_GURU_MAPEL: selectedGuruMapelId ? Number(selectedGuruMapelId) : undefined,
        KODE_MAPEL: selectedMapelKode || undefined,
        NAMA_MAPEL: selectedMapelNama || undefined,
      });
      alert.success("Data ATP berhasil ditambahkan.");
      setShowCreate(false);
      setCreateForm(initialForm);
      setCreateErrors({});
      loadData(page, perPage, appliedKeyword);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal menyimpan data ATP.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdate = async (event) => {
    event.preventDefault();
    const errors = validate(editForm);
    if (Object.keys(errors).length > 0) {
      setEditErrors(errors);
      return;
    }

    const confirmed = await alert.confirm({
      title: "Konfirmasi Simpan",
      message: "Apakah Anda yakin ingin menyimpan perubahan data ATP ini?",
      confirmText: "Ya, Simpan",
    });

    if (!confirmed) return;

    setActionLoading(true);
    try {
      await updateAtp(selectedRow.ID_ATP, {
        ID_TUJUAN_PEMB: Number(editForm.ID_TUJUAN_PEMB),
        DESKRIPSI_ATP: editForm.DESKRIPSI_ATP?.trim(),
      });
      alert.success("Data ATP berhasil diperbarui.");
      setShowEdit(false);
      setEditForm(initialForm);
      setEditErrors({});
      setSelectedRow(null);
      loadData(page, perPage, appliedKeyword);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal memperbarui data ATP.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (row) => {
    const confirmed = await alert.confirm({
      title: "Konfirmasi Hapus",
      message: "Apakah Anda yakin ingin menghapus data ATP ini?",
      confirmText: "Ya, Hapus!",
      confirmClassName: "btn-danger",
    });

    if (!confirmed) return;

    setActionLoading(true);
    try {
      await deleteAtp(row.ID_ATP);
      alert.success("Data ATP berhasil dihapus.");
      loadData(page, perPage, appliedKeyword);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal menghapus data ATP.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!canDownload) {
      alert.warning("Anda tidak memiliki akses untuk export ATP.");
      return;
    }

    if (rows.length === 0) {
      alert.warning("Tidak ada data ATP untuk diunduh.");
      return;
    }

    setActionLoading(true);
    try {
      const queryString = new URLSearchParams(guruMapelScope).toString();
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/atp/export?${queryString}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        },
      });

      if (!response.ok) {
        const contentType = response.headers.get("content-type") || "";
        let message = "Gagal mengunduh file ATP.";

        if (contentType.includes("application/json")) {
          const payload = await response.json().catch(() => null);
          message = payload?.errors || payload?.message || message;
        } else {
          const text = await response.text().catch(() => "");
          message = text || message;
        }

        throw new Error(message);
      }

      const contentDisposition = response.headers.get("content-disposition") || "";
      const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
      const plainMatch = contentDisposition.match(/filename="?([^"]+)"?/i);
      const serverFilename = utf8Match?.[1] || plainMatch?.[1];
      const decodedFilename = serverFilename ? decodeURIComponent(serverFilename) : null;
      const filename = decodedFilename || "Alur_Tujuan_Pembelajaran.xlsx";

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      alert.success("File ATP berhasil diunduh.");
    } catch (err) {
      alert.error(err?.message || "Gagal mengunduh file ATP.");
    } finally {
      setActionLoading(false);
    }
  };

  const openDetail = (row) => {
    setSelectedRow(row);
    setShowDetail(true);
  };

  const openEdit = (row) => {
    setSelectedRow(row);
    setEditForm({
      ID_TUJUAN_PEMB: row.ID_TUJUAN_PEMB ? String(row.ID_TUJUAN_PEMB) : "",
      DESKRIPSI_ATP: row.DESKRIPSI_ATP || "",
    });
    setEditErrors({});
    setShowEdit(true);
  };

  const tableRows = useMemo(
    () =>
      rows.map((row, index) => ({
        no: (page - 1) * perPage + index + 1,
        id: row.ID_ATP,
        tujuanPembelajaran: row.tujuan_pembelajaran?.DESKRIPSI_TUJUAN_PEMB || "-",
        deskripsiAtp: row.DESKRIPSI_ATP || "-",
        raw: row,
      })),
    [rows, page, perPage]
  );

  const tableColumns = [
    { key: "no", label: "No", align: "center", sortable: false },
    { key: "tujuanPembelajaran", label: "Tujuan Pembelajaran", sortable: true },
    { key: "deskripsiAtp", label: "Deskripsi ATP", sortable: true },
    {
      key: "actions",
      label: "Aksi",
      align: "center",
      sortable: false,
      render: (_, row) => {
        const actions = [
          { label: "Detail", onClick: () => openDetail(row.raw) },
          ...(canEdit ? [{ label: "Ubah", onClick: () => openEdit(row.raw), color: "var(--brand-secondary-500)" }] : []),
          ...(canDelete ? [{ label: "Hapus", onClick: () => handleDelete(row.raw), color: "var(--text-alert)" }] : []),
        ];
        return (
          <div onClick={(e) => e.stopPropagation()}>
            <ActionMenu actions={actions} />
          </div>
        );
      },
    },
  ];

  return (
    <div className="p-0">
      <DataTable
        columns={tableColumns}
        data={tableRows}
        loading={loading || actionLoading}
        emptyText="Data ATP tidak tersedia."
        meta={meta}
        onPageChange={setPage}
        onPageSizeChange={(sz) => {
          setPerPage(sz);
          setPage(1);
        }}
        searchActions={
          <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end">
            <SearchInput
              value={keyword}
              onChange={setKeyword}
              onSearch={handleSearch}
              placeholder="Cari ATP..."
              className="w-auto me-2"
            />
          </div>
        }
        headerActions={
          <div className="d-flex flex-wrap align-items-center gap-2 w-100">
            <div className="d-flex flex-wrap align-items-center gap-2">
              {canDownload && (
                <Button
                  onClick={handleDownload}
                  variant="outline"
                  className="d-flex align-items-center gap-2"
                  style={{ height: "38px" }}
                >
                  <Download size={16} />
                  <span>Unduh</span>
                </Button>
              )}
              {canCreate && (
                <Button
                  onClick={() => {
                    setCreateForm(initialForm);
                    setCreateErrors({});
                    setShowCreate(true);
                  }}
                  className="btn btn-primary d-flex align-items-center gap-2"
                  style={{ height: "38px" }}
                >
                  <Plus size={16} />
                  <span>Tambah</span>
                </Button>
              )}
            </div>
            <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
            <Select
              value={selectedTa}
              onChange={(e) => onTaChange?.(e.target.value)}
              className="w-auto me-2"
              style={{ height: "38px" }}
            >
              <option value="">Tahun Ajaran</option>
              {taOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
          </div>
        }
      />

      {/* Form Tambah Modal */}
      <Modal
        show={showCreate}
        onClose={() => setShowCreate(false)}
        title="Tambah ATP"
        footer={
          <div className="d-flex gap-2 justify-content-end">
            <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>Batal</Button>
            <Button type="button" variant="primary" onClick={handleCreate} disabled={actionLoading}>Simpan</Button>
          </div>
        }
      >
        <FormSelect
          label="Tujuan Pembelajaran"
          value={createForm.ID_TUJUAN_PEMB}
          onChange={(e) => {
            setCreateForm((prev) => ({ ...prev, ID_TUJUAN_PEMB: e.target.value }));
            setCreateErrors((prev) => ({ ...prev, ID_TUJUAN_PEMB: null }));
          }}
          options={tpOptions}
          error={createErrors.ID_TUJUAN_PEMB}
          required
        />
        <FormTextarea
          label="Deskripsi ATP"
          value={createForm.DESKRIPSI_ATP}
          onChange={(e) => {
            setCreateForm((prev) => ({ ...prev, DESKRIPSI_ATP: e.target.value }));
            setCreateErrors((prev) => ({ ...prev, DESKRIPSI_ATP: null }));
          }}
          error={createErrors.DESKRIPSI_ATP}
          required
        />
      </Modal>

      {/* Form Edit Modal */}
      <Modal
        show={showEdit}
        onClose={() => setShowEdit(false)}
        title="Edit ATP"
        footer={
          <div className="d-flex gap-2 justify-content-end">
            <Button type="button" variant="outline" onClick={() => setShowEdit(false)}>Batal</Button>
            <Button type="button" variant="primary" onClick={handleUpdate} disabled={actionLoading}>Simpan</Button>
          </div>
        }
      >
        <FormSelect
          label="Tujuan Pembelajaran"
          value={editForm.ID_TUJUAN_PEMB}
          onChange={(e) => {
            setEditForm((prev) => ({ ...prev, ID_TUJUAN_PEMB: e.target.value }));
            setEditErrors((prev) => ({ ...prev, ID_TUJUAN_PEMB: null }));
          }}
          options={tpOptions}
          error={editErrors.ID_TUJUAN_PEMB}
          required
        />
        <FormTextarea
          label="Deskripsi ATP"
          value={editForm.DESKRIPSI_ATP}
          onChange={(e) => {
            setEditForm((prev) => ({ ...prev, DESKRIPSI_ATP: e.target.value }));
            setEditErrors((prev) => ({ ...prev, DESKRIPSI_ATP: null }));
          }}
          error={editErrors.DESKRIPSI_ATP}
          required
        />
      </Modal>

      {/* Detail Modal */}
      <Modal
        show={showDetail}
        onClose={() => setShowDetail(false)}
        title="Detail ATP"
        footer={
          <div className="d-flex gap-2 justify-content-end">
            {canDelete && (
              <Button type="button" variant="danger" onClick={() => handleDelete(selectedRow)}>Hapus</Button>
            )}
            {canEdit && (
              <Button
                type="button"
                variant="primary"
                onClick={() => {
                    setShowDetail(false);
                    openEdit(selectedRow);
                }}>Ubah
              </Button>
            )}
            <Button type="button" variant="outline" onClick={() => setShowDetail(false)}>Tutup</Button>
          </div>
        }
      >
        <div className="mb-3">
          <label className="fw-bold d-block text-muted small">Tujuan Pembelajaran</label>
          <div className="p-2 border rounded bg-light">{selectedRow?.tujuan_pembelajaran?.DESKRIPSI_TUJUAN_PEMB || "-"}</div>
        </div>
        <div className="mb-3">
          <label className="fw-bold d-block text-muted small">Deskripsi ATP</label>
          <div className="p-2 border rounded bg-light" style={{ whiteSpace: "pre-wrap" }}>{selectedRow?.DESKRIPSI_ATP || "-"}</div>
        </div>
      </Modal>
    </div>
  );
}

export default ArahTujuanPembelajaranPage;
