import { useEffect, useMemo, useState, useCallback } from "react";
import { Download, Plus, Trash2 } from "lucide-react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useAlert } from "../../../hooks/useAlert.js";
import Button from "../../../components/ui/Button.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import FormTextarea from "../../../components/ui/FormTextarea.jsx";
import ActionMenu from "../../../components/ActionMenu.jsx";
import Select from "../../../components/ui/Select.jsx";
import {
  createModulAjar,
  deleteModulAjar,
  fetchModulAjar,
  searchModulAjar,
  updateModulAjar,
} from "../../../api/kurikulum/apiModulAjar.js";
import { fetchKkt } from "../../../api/kurikulum/apiKriteriaKetuntasan.js";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

const initialForm = {
  ID_KKTP: [""],
  JUDUL_MODUL: "",
  KEGIATAN_AWAL: "",
  KEGIATAN_INTI: "",
  KEGIATAN_PENUTUP: "",
  LAMPIRAN_MODUL: "",
};

const getRowKktpList = (row) => {
  if (Array.isArray(row?.kktps)) return row.kktps;
  if (row?.kktp) return [row.kktp];
  return [];
};

function getKktpIds(form) {
  return (Array.isArray(form.ID_KKTP) ? form.ID_KKTP : [form.ID_KKTP])
    .map((v) => String(v || ""))
    .filter(Boolean);
}

function ModulAjarPage({
  selectedGuruMapelId = "",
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

  const canView = userMenus.includes("modul_ajar_read");
  const canCreate = userMenus.includes("modul_ajar_create");
  const canEdit = userMenus.includes("modul_ajar_update");
  const canDelete = userMenus.includes("modul_ajar_delete");
  const canDownload = userMenus.includes("modul_ajar_export");

  const [kktpOptions, setKktpOptions] = useState([]);
  const [filterNilai, setFilterNilai] = useState("");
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
      ...(selectedMapelKodeList ? { KODE_MAPEL_LIST: selectedMapelKodeList } : {}),
      ...(selectedMapelNama ? { NAMA_MAPEL: selectedMapelNama } : {}),
      ...(selectedTa ? { TA: selectedTa } : {}),
      ...(selectedSemester ? { SEMESTER: selectedSemester } : {}),
    }),
    [selectedGuruMapelId, selectedMapelKodeList, selectedMapelNama, selectedTa, selectedSemester]
  );

  const loadData = useCallback(async (targetPage = 1, targetPerPage = 10, searchKeyword = "") => {
    if (!canView) return;
    setLoading(true);
    try {
      const params = {
        page: targetPage,
        per_page: targetPerPage,
        ...guruMapelScope,
        ...(filterNilai ? { INTERVAL_NILAI: filterNilai } : {}),
      };
      const response = searchKeyword.trim()
        ? await searchModulAjar(searchKeyword.trim(), params)
        : await fetchModulAjar(params);

      setRows(Array.isArray(response?.data) ? response.data : []);
      setMeta(response?.meta || null);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal mengambil data Modul Ajar.");
      setRows([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  }, [canView, guruMapelScope, filterNilai, alert]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadData(page, perPage, appliedKeyword);
    });
  }, [page, perPage, appliedKeyword, filterNilai, loadData]);

  useEffect(() => {
    const loadKktpOptions = async () => {
      try {
        const response = await fetchKkt({
          per_page: 100,
          ...guruMapelScope,
          STATUS_KKTP: "Terverifikasi",
        });
        const kktpRows = Array.isArray(response?.data) ? response.data : [];
        setKktpOptions(
          kktpRows.map((item) => ({
            value: String(item.ID_KKTP),
            label: `${item.JUDUL_KKTP || `KKTP #${item.ID_KKTP}`} | ${item.INTERVAL_NILAI || "-"}`,
            interval: item.INTERVAL_NILAI,
          }))
        );
      } catch {
        setKktpOptions([]);
      }
    };
    loadKktpOptions();
  }, [selectedGuruMapelId, selectedMapelKodeList, selectedMapelNama, selectedTa, selectedSemester, guruMapelScope]);

  const handleSearch = () => {
    setPage(1);
    setAppliedKeyword(keyword);
  };

  const validate = (values) => {
    const errors = {};
    if (!String(values.JUDUL_MODUL || "").trim()) {
      errors.JUDUL_MODUL = "Judul Modul wajib diisi.";
    }
    if (!String(values.KEGIATAN_AWAL || "").trim()) {
      errors.KEGIATAN_AWAL = "Kegiatan Awal wajib diisi.";
    }
    if (!String(values.KEGIATAN_INTI || "").trim()) {
      errors.KEGIATAN_INTI = "Kegiatan Inti wajib diisi.";
    }
    if (!String(values.KEGIATAN_PENUTUP || "").trim()) {
      errors.KEGIATAN_PENUTUP = "Kegiatan Penutup wajib diisi.";
    }
    return errors;
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    const errors = validate(createForm);
    const selectedKktpIds = getKktpIds(createForm);

    if (selectedKktpIds.length === 0) {
      errors.ID_KKTP = "Pilih minimal satu KKTP.";
    } else if (new Set(selectedKktpIds).size !== selectedKktpIds.length) {
      errors.ID_KKTP = "Pilihan KKTP tidak boleh sama.";
    }

    if (Object.keys(errors).length > 0) {
      setCreateErrors(errors);
      return;
    }

    const confirmed = await alert.confirm({
      title: "Konfirmasi Simpan",
      message: "Apakah Anda yakin ingin menyimpan data Modul Ajar ini?",
      confirmText: "Ya, Simpan",
    });

    if (!confirmed) return;

    setActionLoading(true);
    try {
      await createModulAjar({
        ID_KKTP: selectedKktpIds.map(Number),
        JUDUL_MODUL: createForm.JUDUL_MODUL?.trim(),
        KEGIATAN_AWAL: createForm.KEGIATAN_AWAL?.trim(),
        KEGIATAN_INTI: createForm.KEGIATAN_INTI?.trim(),
        KEGIATAN_PENUTUP: createForm.KEGIATAN_PENUTUP?.trim(),
        LAMPIRAN_MODUL: createForm.LAMPIRAN_MODUL?.trim() || null,
      });
      alert.success("Data Modul Ajar berhasil ditambahkan.");
      setShowCreate(false);
      setCreateForm(initialForm);
      setCreateErrors({});
      loadData(page, perPage, appliedKeyword);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal menyimpan data Modul Ajar.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdate = async (event) => {
    event.preventDefault();
    const errors = validate(editForm);
    const selectedKktpIds = getKktpIds(editForm);

    if (selectedKktpIds.length === 0) {
      errors.ID_KKTP = "Pilih minimal satu KKTP.";
    } else if (new Set(selectedKktpIds).size !== selectedKktpIds.length) {
      errors.ID_KKTP = "Pilihan KKTP tidak boleh sama.";
    }

    if (Object.keys(errors).length > 0) {
      setEditErrors(errors);
      return;
    }

    const confirmed = await alert.confirm({
      title: "Konfirmasi Simpan",
      message: "Apakah Anda yakin ingin menyimpan perubahan data Modul Ajar ini?",
      confirmText: "Ya, Simpan",
    });

    if (!confirmed) return;

    setActionLoading(true);
    try {
      await updateModulAjar(selectedRow.ID_MODUL_AJAR, {
        ID_KKTP: selectedKktpIds.map(Number),
        JUDUL_MODUL: editForm.JUDUL_MODUL?.trim(),
        KEGIATAN_AWAL: editForm.KEGIATAN_AWAL?.trim(),
        KEGIATAN_INTI: editForm.KEGIATAN_INTI?.trim(),
        KEGIATAN_PENUTUP: editForm.KEGIATAN_PENUTUP?.trim(),
        LAMPIRAN_MODUL: editForm.LAMPIRAN_MODUL?.trim() || null,
      });
      alert.success("Data Modul Ajar berhasil diperbarui.");
      setShowEdit(false);
      setEditForm(initialForm);
      setEditErrors({});
      setSelectedRow(null);
      loadData(page, perPage, appliedKeyword);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal memperbarui data Modul Ajar.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (row) => {
    const confirmed = await alert.confirm({
      title: "Konfirmasi Hapus",
      message: "Apakah Anda yakin ingin menghapus data Modul Ajar ini?",
      confirmText: "Ya, Hapus!",
      confirmClassName: "btn-danger",
    });

    if (!confirmed) return;

    setActionLoading(true);
    try {
      await deleteModulAjar(row.ID_MODUL_AJAR);
      alert.success("Data Modul Ajar berhasil dihapus.");
      loadData(page, perPage, appliedKeyword);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal menghapus data Modul Ajar.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!canDownload) {
      alert.warning("Anda tidak memiliki akses untuk export Modul Ajar.");
      return;
    }

    if (rows.length === 0) {
      alert.warning("Tidak ada data Modul Ajar untuk diunduh.");
      return;
    }

    setActionLoading(true);
    try {
      const queryString = new URLSearchParams({
        ...guruMapelScope,
        ...(filterNilai ? { INTERVAL_NILAI: filterNilai } : {}),
      }).toString();
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/modul-ajar/export?${queryString}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/pdf",
        },
      });

      if (!response.ok) {
        throw new Error("Gagal mengunduh file PDF Modul Ajar.");
      }

      const contentDisposition = response.headers.get("content-disposition") || "";
      const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
      const plainMatch = contentDisposition.match(/filename="?([^"]+)"?/i);
      const serverFilename = utf8Match?.[1] || plainMatch?.[1];
      const decodedFilename = serverFilename ? decodeURIComponent(serverFilename) : null;
      const filename = decodedFilename || `MODUL_AJAR_${selectedMapelNama.replace(/\s+/g, "_")}.pdf`;

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      alert.success("File Modul Ajar berhasil diunduh.");
    } catch (err) {
      alert.error(err?.message || "Gagal mengunduh file Modul Ajar.");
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
    const kktpIds = getRowKktpList(row).map((item) => String(item.ID_KKTP)).filter(Boolean);
    setEditForm({
      ID_KKTP: kktpIds.length ? kktpIds : [""],
      JUDUL_MODUL: row.JUDUL_MODUL || "",
      KEGIATAN_AWAL: row.KEGIATAN_AWAL || "",
      KEGIATAN_INTI: row.KEGIATAN_INTI || "",
      KEGIATAN_PENUTUP: row.KEGIATAN_PENUTUP || "",
      LAMPIRAN_MODUL: row.LAMPIRAN_MODUL || "",
    });
    setEditErrors({});
    setShowEdit(true);
  };

  const updateKktpSelection = (setter, errorsSetter, index, value) => {
    setter((prev) => {
      const nextKktp = [...prev.ID_KKTP];
      nextKktp[index] = value;
      return { ...prev, ID_KKTP: nextKktp };
    });
    errorsSetter((prev) => ({ ...prev, ID_KKTP: null }));
  };

  const addKktpSelection = (setter) => {
    setter((prev) => ({ ...prev, ID_KKTP: [...prev.ID_KKTP, ""] }));
  };

  const removeKktpSelection = (setter, errorsSetter, index) => {
    setter((prev) => {
      const nextKktp = prev.ID_KKTP.filter((_, i) => i !== index);
      return { ...prev, ID_KKTP: nextKktp.length ? nextKktp : [""] };
    });
    errorsSetter((prev) => ({ ...prev, ID_KKTP: null }));
  };

  const tableRows = useMemo(
    () =>
      rows.map((row, index) => ({
        no: (page - 1) * perPage + index + 1,
        id: row.ID_MODUL_AJAR,
        judulModul: row.JUDUL_MODUL || "-",
        kktp: getRowKktpList(row)
          .map((item) => item.JUDUL_KKTP || `KKTP #${item.ID_KKTP}`)
          .join(", ") || "-",
        kegiatanAwal: row.KEGIATAN_AWAL || "-",
        raw: row,
      })),
    [rows, page, perPage]
  );

  const tableColumns = [
    { key: "no", label: "No", align: "center", sortable: false },
    { key: "judulModul", label: "Judul Modul", sortable: true },
    { key: "kktp", label: "KKTP", sortable: true },
    { key: "kegiatanAwal", label: "Kegiatan Awal", sortable: true },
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
        emptyText="Data modul ajar tidak tersedia."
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
              placeholder="Cari judul atau kegiatan awal..."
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
              value={filterNilai}
              onChange={(e) => {
                setFilterNilai(e.target.value);
                setPage(1);
              }}
              className="w-auto me-2"
              style={{ height: "38px" }}
            >
              <option value="">Semua Rentang Nilai</option>
              {Array.from(new Set(kktpOptions.map((opt) => opt.interval).filter(Boolean))).map((interval) => (
                <option key={interval} value={interval}>
                  {interval}
                </option>
              ))}
            </Select>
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
        title="Tambah Modul Ajar"
        footer={
          <div className="d-flex gap-2 justify-content-end">
            <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>Batal</Button>
            <Button type="button" variant="primary" onClick={handleCreate} disabled={actionLoading}>Simpan</Button>
          </div>
        }
      >
        <div className="mb-3">
          <label className="form-label fw-bold">Pilih KKTP <span className="text-danger">*</span></label>
          {createForm.ID_KKTP.map((id, index) => (
            <div key={index} className="d-flex gap-2 mb-2 align-items-center">
              <div className="flex-grow-1">
                <FormSelect
                  placeholder="-- Pilih KKTP --"
                  value={id}
                  onChange={(e) => updateKktpSelection(setCreateForm, setCreateErrors, index, e.target.value)}
                  options={kktpOptions}
                  wrapperClassName="m-0"
                />
              </div>
              <button
                type="button"
                className="btn btn-outline-danger d-flex align-items-center justify-content-center"
                style={{ width: "38px", height: "38px" }}
                onClick={() => removeKktpSelection(setCreateForm, setCreateErrors, index)}
                disabled={createForm.ID_KKTP.length <= 1}
              >
                -
              </button>
            </div>
          ))}
          <div className="mt-1">
            <button
              type="button"
              className="btn btn-outline-primary btn-sm"
              onClick={() => addKktpSelection(setCreateForm)}
            >
              + Tambah KKTP
            </button>
          </div>
          {createErrors.ID_KKTP && (
            <div className="text-danger small mt-1">{createErrors.ID_KKTP}</div>
          )}
        </div>

        <FormInput
          label="Judul Modul"
          value={createForm.JUDUL_MODUL}
          onChange={(e) => {
            setCreateForm((prev) => ({ ...prev, JUDUL_MODUL: e.target.value }));
            setCreateErrors((prev) => ({ ...prev, JUDUL_MODUL: null }));
          }}
          error={createErrors.JUDUL_MODUL}
          required
        />
        <FormTextarea
          label="Kegiatan Awal"
          value={createForm.KEGIATAN_AWAL}
          onChange={(e) => {
            setCreateForm((prev) => ({ ...prev, KEGIATAN_AWAL: e.target.value }));
            setCreateErrors((prev) => ({ ...prev, KEGIATAN_AWAL: null }));
          }}
          error={createErrors.KEGIATAN_AWAL}
          required
        />
        <FormTextarea
          label="Kegiatan Inti"
          value={createForm.KEGIATAN_INTI}
          onChange={(e) => {
            setCreateForm((prev) => ({ ...prev, KEGIATAN_INTI: e.target.value }));
            setCreateErrors((prev) => ({ ...prev, KEGIATAN_INTI: null }));
          }}
          error={createErrors.KEGIATAN_INTI}
          required
        />
        <FormTextarea
          label="Kegiatan Penutup"
          value={createForm.KEGIATAN_PENUTUP}
          onChange={(e) => {
            setCreateForm((prev) => ({ ...prev, KEGIATAN_PENUTUP: e.target.value }));
            setCreateErrors((prev) => ({ ...prev, KEGIATAN_PENUTUP: null }));
          }}
          error={createErrors.KEGIATAN_PENUTUP}
          required
        />
        <FormTextarea
          label="Lampiran Modul"
          value={createForm.LAMPIRAN_MODUL}
          onChange={(e) => {
            setCreateForm((prev) => ({ ...prev, LAMPIRAN_MODUL: e.target.value }));
          }}
        />
      </Modal>

      {/* Form Edit Modal */}
      <Modal
        show={showEdit}
        onClose={() => setShowEdit(false)}
        title="Edit Modul Ajar"
        footer={
          <div className="d-flex gap-2 justify-content-end">
            <Button type="button" variant="outline" onClick={() => setShowEdit(false)}>Batal</Button>
            <Button type="button" variant="primary" onClick={handleUpdate} disabled={actionLoading}>Simpan</Button>
          </div>
        }
      >
        <div className="mb-3">
          <label className="form-label fw-bold">Pilih KKTP <span className="text-danger">*</span></label>
          {editForm.ID_KKTP.map((id, index) => (
            <div key={index} className="d-flex gap-2 mb-2 align-items-center">
              <div className="flex-grow-1">
                <FormSelect
                  placeholder="-- Pilih KKTP --"
                  value={id}
                  onChange={(e) => updateKktpSelection(setEditForm, setEditErrors, index, e.target.value)}
                  options={kktpOptions}
                  wrapperClassName="m-0"
                />
              </div>
              <button
                type="button"
                className="btn btn-outline-danger d-flex align-items-center justify-content-center"
                style={{ width: "38px", height: "38px" }}
                onClick={() => removeKktpSelection(setEditForm, setEditErrors, index)}
                disabled={editForm.ID_KKTP.length <= 1}
              >
                -
              </button>
            </div>
          ))}
          <div className="mt-1">
            <button
              type="button"
              className="btn btn-outline-primary btn-sm"
              onClick={() => addKktpSelection(setEditForm)}
            >
              + Tambah KKTP
            </button>
          </div>
          {editErrors.ID_KKTP && (
            <div className="text-danger small mt-1">{editErrors.ID_KKTP}</div>
          )}
        </div>

        <FormInput
          label="Judul Modul"
          value={editForm.JUDUL_MODUL}
          onChange={(e) => {
            setEditForm((prev) => ({ ...prev, JUDUL_MODUL: e.target.value }));
            setEditErrors((prev) => ({ ...prev, JUDUL_MODUL: null }));
          }}
          error={editErrors.JUDUL_MODUL}
          required
        />
        <FormTextarea
          label="Kegiatan Awal"
          value={editForm.KEGIATAN_AWAL}
          onChange={(e) => {
            setEditForm((prev) => ({ ...prev, KEGIATAN_AWAL: e.target.value }));
            setEditErrors((prev) => ({ ...prev, KEGIATAN_AWAL: null }));
          }}
          error={editErrors.KEGIATAN_AWAL}
          required
        />
        <FormTextarea
          label="Kegiatan Inti"
          value={editForm.KEGIATAN_INTI}
          onChange={(e) => {
            setEditForm((prev) => ({ ...prev, KEGIATAN_INTI: e.target.value }));
            setEditErrors((prev) => ({ ...prev, KEGIATAN_INTI: null }));
          }}
          error={editErrors.KEGIATAN_INTI}
          required
        />
        <FormTextarea
          label="Kegiatan Penutup"
          value={editForm.KEGIATAN_PENUTUP}
          onChange={(e) => {
            setEditForm((prev) => ({ ...prev, KEGIATAN_PENUTUP: e.target.value }));
            setEditErrors((prev) => ({ ...prev, KEGIATAN_PENUTUP: null }));
          }}
          error={editErrors.KEGIATAN_PENUTUP}
          required
        />
        <FormTextarea
          label="Lampiran Modul"
          value={editForm.LAMPIRAN_MODUL}
          onChange={(e) => {
            setEditForm((prev) => ({ ...prev, LAMPIRAN_MODUL: e.target.value }));
          }}
        />
      </Modal>

      {/* Detail Modal */}
      <Modal
        show={showDetail}
        onClose={() => setShowDetail(false)}
        title="Detail Modul Ajar"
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
          <label className="fw-bold d-block text-muted small">KKTP</label>
          <div className="p-2 border rounded bg-light" style={{ whiteSpace: "pre-wrap" }}>
            {getRowKktpList(selectedRow)
              .map((item) => `${item.JUDUL_KKTP || `KKTP #${item.ID_KKTP}`} | ${item.INTERVAL_NILAI || "-"}`)
              .join("\n") || "-"}
          </div>
        </div>
        <div className="mb-3">
          <label className="fw-bold d-block text-muted small">Judul Modul</label>
          <div className="p-2 border rounded bg-light">{selectedRow?.JUDUL_MODUL || "-"}</div>
        </div>
        <div className="mb-3">
          <label className="fw-bold d-block text-muted small">Kegiatan Awal</label>
          <div className="p-2 border rounded bg-light" style={{ whiteSpace: "pre-wrap" }}>{selectedRow?.KEGIATAN_AWAL || "-"}</div>
        </div>
        <div className="mb-3">
          <label className="fw-bold d-block text-muted small">Kegiatan Inti</label>
          <div className="p-2 border rounded bg-light" style={{ whiteSpace: "pre-wrap" }}>{selectedRow?.KEGIATAN_INTI || "-"}</div>
        </div>
        <div className="mb-3">
          <label className="fw-bold d-block text-muted small">Kegiatan Penutup</label>
          <div className="p-2 border rounded bg-light" style={{ whiteSpace: "pre-wrap" }}>{selectedRow?.KEGIATAN_PENUTUP || "-"}</div>
        </div>
        <div className="mb-3">
          <label className="fw-bold d-block text-muted small">Lampiran Modul</label>
          <div className="p-2 border rounded bg-light" style={{ whiteSpace: "pre-wrap" }}>{selectedRow?.LAMPIRAN_MODUL || "-"}</div>
        </div>
      </Modal>
    </div>
  );
}

export default ModulAjarPage;
