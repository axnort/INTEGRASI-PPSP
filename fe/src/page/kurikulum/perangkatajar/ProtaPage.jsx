import { useEffect, useMemo, useState, useCallback } from "react";
import { Download, Plus } from "lucide-react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useAlert } from "../../../hooks/useAlert.js";
import Button from "../../../components/ui/Button.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import ActionMenu from "../../../components/ActionMenu.jsx";
import Select from "../../../components/ui/Select.jsx";
import Badge from "../../../components/ui/Badge.jsx";
import {
  createProta,
  deleteProta,
  fetchProta,
  searchProta,
  updateProta,
} from "../../../api/kurikulum/apiProta.js";
import { fetchAtp } from "../../../api/kurikulum/apiArahTujuanPembelajaran.js";
import { fetchTahunAjaranAktif } from "../../../api/kurikulum/apiTahunAjaran.js";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

const initialForm = {
  ID_ATP: "",
  POKOK_MATERI: "",
  ALOKASI_JP: "",
  ALOKASI_TA: "",
  STATUS_PROTA: "Menunggu Verifikasi",
};

const formatAtpLabel = (item) => {
  const deskripsi = item?.DESKRIPSI_ATP ?? item?.deskripsi_atp ?? item?.deskripsi ?? "";
  const mapel = item?.guru?.mapel ?? item?.mapel ?? {};
  const tahunAjaran = mapel?.tahunAjaran ?? mapel?.tahun_ajaran ?? {};
  const ta = tahunAjaran?.TA ?? mapel?.KODE_TA ?? item?.KODE_TA ?? "";
  const semester = tahunAjaran?.SEMESTER ?? mapel?.SEMESTER_MAPEL ?? item?.SEMESTER ?? item?.semester ?? "";
  const period = [ta, semester].filter(Boolean).join("-");
  return period ? `${deskripsi} (${period})` : (deskripsi || "ATP");
};

function ProtaPage({
  selectedGuruMapelId = "",
  selectedMapelKode = "",
  selectedMapelKodeList = "",
  selectedMapelNama = "",
  selectedTa = "",
  taOptions: filterTaOptions = [],
  onTaChange,
}) {
  const { user } = useAuth();
  const alert = useAlert();

  const userMenus = useMemo(
    () => (user && Array.isArray(user.menus) ? user.menus.map((m) => m?.nama_menu).filter(Boolean) : []),
    [user]
  );

  const canView = userMenus.includes("prota_read");
  const canCreate = userMenus.includes("prota_create");
  const canEdit = userMenus.includes("prota_update");
  const canDelete = userMenus.includes("prota_delete");
  const canDownload = userMenus.includes("prota_export");

  const [atpOptions, setAtpOptions] = useState([]);
  const [taOptions, setTaOptions] = useState([]);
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
    }),
    [selectedGuruMapelId, selectedMapelKode, selectedMapelKodeList, selectedMapelNama]
  );

  const loadData = useCallback(async (targetPage = 1, targetPerPage = 10, searchKeyword = "") => {
    if (!canView) return;
    setLoading(true);
    try {
      const params = {
        page: targetPage,
        per_page: targetPerPage,
        ...guruMapelScope,
        ...(selectedTa ? { ALOKASI_TA: selectedTa } : {}),
      };
      const response = searchKeyword.trim()
        ? await searchProta(searchKeyword.trim(), params)
        : await fetchProta(params);

      setRows(Array.isArray(response?.data) ? response.data : []);
      setMeta(response?.meta || null);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal mengambil data Prota.");
      setRows([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  }, [canView, guruMapelScope, selectedTa, alert]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadData(page, perPage, appliedKeyword);
    });
  }, [page, perPage, appliedKeyword, selectedTa, loadData]);

  useEffect(() => {
    const loadOptions = async () => {
      try {
        const atpResponse = await fetchAtp({ per_page: 100, ...guruMapelScope });
        const atpRows = Array.isArray(atpResponse?.data) ? atpResponse.data : [];
        setAtpOptions(
          atpRows.map((item) => ({
            value: String(item.ID_ATP),
            label: formatAtpLabel(item) || "-",
          }))
        );
      } catch {
        setAtpOptions([]);
      }

      try {
        const taResponse = await fetchTahunAjaranAktif();
        // const taRows = Array.isArray(taResponse?.data) ? taResponse.data : [];
        // const mappedTa = taRows.map((item) => ({
        //   value: item.TA,
        //   label: item.TA,
        // }));


        // Sort descending
        // mappedTa.sort((a, b) => {
        //   const [aStart] = a.value.split("/").map(Number);
        //   const [bStart] = b.value.split("/").map(Number);
        //   return bStart - aStart;
        // });
        // setTaOptions(mappedTa);
        // if (mappedTa.length > 0) {
        //   setCreateForm((prev) => ({ ...prev, ALOKASI_TA: mappedTa[0].value }));
        //   setEditForm((prev) => ({ ...prev, ALOKASI_TA: mappedTa[0].value }));
        // }

        const activeTa = taResponse?.data?.TA;

        if (activeTa) {
          const [start, end] = activeTa.split("/").map(Number);

          const mappedTa = [
            {
              value: `${start + 1}/${end + 1}`,
              label: `${start + 1}/${end + 1}`,
            },
            {
              value: `${start}/${end}`,
              label: `${start}/${end}`,
            },
          ];

          setTaOptions(mappedTa);

          setCreateForm((prev) => ({
            ...prev,
            ALOKASI_TA: mappedTa[0].value,
          }));

          setEditForm((prev) => ({
            ...prev,
            ALOKASI_TA: mappedTa[0].value,
          }));
        }
      } catch {
        setTaOptions([]);
      }
    };
    loadOptions();
  }, [selectedGuruMapelId, guruMapelScope]);

  const handleSearch = () => {
    setPage(1);
    setAppliedKeyword(keyword);
  };

  const validate = (values) => {
    const errors = {};
    if (!values.ID_ATP) {
      errors.ID_ATP = "ATP wajib dipilih.";
    }
    if (!String(values.POKOK_MATERI || "").trim()) {
      errors.POKOK_MATERI = "Pokok Materi wajib diisi.";
    }
    if (!values.ALOKASI_JP || isNaN(Number(values.ALOKASI_JP)) || Number(values.ALOKASI_JP) <= 0) {
      errors.ALOKASI_JP = "Alokasi JP harus berupa angka positif.";
    }
    if (!values.ALOKASI_TA) {
      errors.ALOKASI_TA = "Tahun Ajaran wajib dipilih.";
    }
    return errors;
  };

  const isSubmissionLocked = (row) => {
    return String(row.STATUS_PROTA || "").trim() === "Terverifikasi";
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
      message: "Apakah Anda yakin ingin menyimpan data Prota ini?",
      confirmText: "Ya, Simpan",
    });

    if (!confirmed) return;

    setActionLoading(true);
    try {
      await createProta({
        ID_ATP: Number(createForm.ID_ATP),
        POKOK_MATERI: createForm.POKOK_MATERI?.trim(),
        ALOKASI_JP: Number(createForm.ALOKASI_JP),
        ALOKASI_TA: createForm.ALOKASI_TA?.trim(),
        STATUS_PROTA: createForm.STATUS_PROTA,
      });
      alert.success("Data Prota berhasil ditambahkan.");
      setShowCreate(false);
      setCreateForm({
        ...initialForm,
        ALOKASI_TA: taOptions[0]?.value || "",
      });
      setCreateErrors({});
      loadData(page, perPage, appliedKeyword);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal menyimpan data Prota.");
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
      message: "Apakah Anda yakin ingin menyimpan perubahan data Prota ini?",
      confirmText: "Ya, Simpan",
    });

    if (!confirmed) return;

    setActionLoading(true);
    try {
      await updateProta(selectedRow.ID_PROTA, {
        ID_ATP: Number(editForm.ID_ATP),
        POKOK_MATERI: editForm.POKOK_MATERI?.trim(),
        ALOKASI_JP: Number(editForm.ALOKASI_JP),
        ALOKASI_TA: editForm.ALOKASI_TA?.trim(),
        STATUS_PROTA: editForm.STATUS_PROTA,
      });
      alert.success("Data Prota berhasil diperbarui.");
      setShowEdit(false);
      setEditForm(initialForm);
      setEditErrors({});
      setSelectedRow(null);
      loadData(page, perPage, appliedKeyword);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal memperbarui data Prota.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (row) => {
    if (isSubmissionLocked(row)) {
      alert.error("Pengajuan dengan status Terverifikasi tidak dapat diubah atau dihapus.");
      return;
    }

    const confirmed = await alert.confirm({
      title: "Konfirmasi Hapus",
      message: "Apakah Anda yakin ingin menghapus data Prota ini?",
      confirmText: "Ya, Hapus!",
      confirmClassName: "btn-danger",
    });

    if (!confirmed) return;

    setActionLoading(true);
    try {
      await deleteProta(row.ID_PROTA);
      alert.success("Data Prota berhasil dihapus.");
      loadData(page, perPage, appliedKeyword);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal menghapus data Prota.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!canDownload) {
      alert.warning("Anda tidak memiliki akses untuk export Prota.");
      return;
    }

    if (rows.length === 0) {
      alert.warning("Tidak ada data Prota untuk diunduh.");
      return;
    }

    const isAllVerified = rows.every((row) => row.STATUS_PROTA === "Terverifikasi");
    if (!isAllVerified) {
      alert.warning("Semua data Prota harus berstatus Terverifikasi untuk diunduh.");
      return;
    }

    setActionLoading(true);
    try {
      const queryString = new URLSearchParams({
        ...guruMapelScope,
        ...(selectedTa ? { ALOKASI_TA: selectedTa } : {}),
      }).toString();
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/prota/export?${queryString}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/pdf",
        },
      });

      if (!response.ok) {
        throw new Error("Gagal mengunduh file PDF Prota.");
      }

      const contentDisposition = response.headers.get("content-disposition") || "";
      const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
      const plainMatch = contentDisposition.match(/filename="?([^"]+)"?/i);
      const serverFilename = utf8Match?.[1] || plainMatch?.[1];
      const decodedFilename = serverFilename ? decodeURIComponent(serverFilename) : null;
      const filename = decodedFilename || "Program_Tahunan.pdf";

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      alert.success("File Prota berhasil diunduh.");
    } catch (err) {
      alert.error(err?.message || "Gagal mengunduh file Prota.");
    } finally {
      setActionLoading(false);
    }
  };

  const openDetail = (row) => {
    setSelectedRow(row);
    setShowDetail(true);
  };

  const openEdit = (row) => {
    if (isSubmissionLocked(row)) {
      alert.error("Pengajuan dengan status Terverifikasi tidak dapat diubah.");
      return;
    }
    setSelectedRow(row);
    setEditForm({
      ID_ATP: row.ID_ATP ? String(row.ID_ATP) : "",
      POKOK_MATERI: row.POKOK_MATERI || "",
      ALOKASI_JP: row.ALOKASI_JP != null ? String(row.ALOKASI_JP) : "",
      ALOKASI_TA: row.ALOKASI_TA || "",
      STATUS_PROTA: row.STATUS_PROTA || "Menunggu Verifikasi",
    });
    setEditErrors({});
    setShowEdit(true);
  };

  const tableRows = useMemo(
    () =>
      rows.map((row, index) => ({
        no: (page - 1) * perPage + index + 1,
        id: row.ID_PROTA,
        atp: row.atp?.DESKRIPSI_ATP || "-",
        pokokMateri: row.POKOK_MATERI || "-",
        alokasiJp: row.ALOKASI_JP ?? "-",
        tahunAjaran: row.ALOKASI_TA || "-",
        statusPengajuan: row.STATUS_PROTA || "-",
        raw: row,
      })),
    [rows, page, perPage]
  );

  const getStatusColor = (status) => {
    if (status === "Terverifikasi") return "success";
    if (status === "Revisi") return "danger";
    if (status === "Menunggu Verifikasi") return "danger";
    return "warning";
  };

  const tableColumns = [
    { key: "no", label: "No", align: "center", sortable: false },
    { key: "atp", label: "ATP", sortable: true },
    { key: "pokokMateri", label: "Pokok Materi", sortable: true },
    { key: "alokasiJp", label: "Alokasi JP", align: "center", sortable: true },
    { key: "tahunAjaran", label: "Tahun Ajaran", align: "center", sortable: true },
    {
      key: "statusPengajuan",
      label: "Status Pengajuan",
      align: "center",
      sortable: true,
      render: (val) => (
        <Badge variant={getStatusColor(val)}>{val}</Badge>
      ),
    },
    {
      key: "actions",
      label: "Aksi",
      align: "center",
      sortable: false,
      render: (_, row) => {
        const locked = isSubmissionLocked(row.raw);
        const actions = [
          { label: "Detail", onClick: () => openDetail(row.raw) },
          ...(!locked && canEdit ? [{ label: "Ubah", onClick: () => openEdit(row.raw), color: "var(--brand-secondary-500)" }] : []),
          ...(!locked && canDelete ? [{ label: "Hapus", onClick: () => handleDelete(row.raw), color: "var(--text-alert)" }] : []),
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
        emptyText="Data Program Tahunan tidak tersedia."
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
              placeholder="Cari pokok materi..."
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
                    setCreateForm({
                      ...initialForm,
                      ALOKASI_TA: taOptions[0]?.value || "",
                    });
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
              {filterTaOptions.map((o) => (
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
        title="Tambah Prota"
        footer={
          <div className="d-flex gap-2 justify-content-end">
            <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>Batal</Button>
            <Button type="button" variant="primary" onClick={handleCreate} disabled={actionLoading}>Simpan</Button>
          </div>
        }
      >
        <FormSelect
          label="ATP"
          value={createForm.ID_ATP}
          onChange={(e) => {
            setCreateForm((prev) => ({ ...prev, ID_ATP: e.target.value }));
            setCreateErrors((prev) => ({ ...prev, ID_ATP: null }));
          }}
          options={atpOptions}
          error={createErrors.ID_ATP}
          required
        />
        <FormInput
          label="Pokok Materi"
          value={createForm.POKOK_MATERI}
          onChange={(e) => {
            setCreateForm((prev) => ({ ...prev, POKOK_MATERI: e.target.value }));
            setCreateErrors((prev) => ({ ...prev, POKOK_MATERI: null }));
          }}
          error={createErrors.POKOK_MATERI}
          required
        />
        <FormInput
          label="Alokasi JP"
          type="number"
          value={createForm.ALOKASI_JP}
          onChange={(e) => {
            setCreateForm((prev) => ({ ...prev, ALOKASI_JP: e.target.value }));
            setCreateErrors((prev) => ({ ...prev, ALOKASI_JP: null }));
          }}
          error={createErrors.ALOKASI_JP}
          required
        />
        <FormSelect
          label="Tahun Ajaran"
          value={createForm.ALOKASI_TA}
          onChange={(e) => {
            setCreateForm((prev) => ({ ...prev, ALOKASI_TA: e.target.value }));
            setCreateErrors((prev) => ({ ...prev, ALOKASI_TA: null }));
          }}
          options={taOptions}
          error={createErrors.ALOKASI_TA}
          required
        />
      </Modal>

      {/* Form Edit Modal */}
      <Modal
        show={showEdit}
        onClose={() => setShowEdit(false)}
        title="Edit Prota"
        footer={
          <div className="d-flex gap-2 justify-content-end">
            <Button type="button" variant="outline" onClick={() => setShowEdit(false)}>Batal</Button>
            <Button type="button" variant="primary" onClick={handleUpdate} disabled={actionLoading}>Simpan</Button>
          </div>
        }
      >
        <FormSelect
          label="ATP"
          value={editForm.ID_ATP}
          onChange={(e) => {
            setEditForm((prev) => ({ ...prev, ID_ATP: e.target.value }));
            setEditErrors((prev) => ({ ...prev, ID_ATP: null }));
          }}
          options={atpOptions}
          error={editErrors.ID_ATP}
          required
        />
        <FormInput
          label="Pokok Materi"
          value={editForm.POKOK_MATERI}
          onChange={(e) => {
            setEditForm((prev) => ({ ...prev, POKOK_MATERI: e.target.value }));
            setEditErrors((prev) => ({ ...prev, POKOK_MATERI: null }));
          }}
          error={editErrors.POKOK_MATERI}
          required
        />
        <FormInput
          label="Alokasi JP"
          type="number"
          value={editForm.ALOKASI_JP}
          onChange={(e) => {
            setEditForm((prev) => ({ ...prev, ALOKASI_JP: e.target.value }));
            setEditErrors((prev) => ({ ...prev, ALOKASI_JP: null }));
          }}
          error={editErrors.ALOKASI_JP}
          required
        />
        <FormSelect
          label="Tahun Ajaran"
          value={editForm.ALOKASI_TA}
          onChange={(e) => {
            setEditForm((prev) => ({ ...prev, ALOKASI_TA: e.target.value }));
            setEditErrors((prev) => ({ ...prev, ALOKASI_TA: null }));
          }}
          options={taOptions}
          error={editErrors.ALOKASI_TA}
          required
        />
      </Modal>

      {/* Detail Modal */}
      <Modal
        show={showDetail}
        onClose={() => setShowDetail(false)}
        title="Detail Prota"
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
          <label className="fw-bold d-block text-muted small">ATP</label>
          <div className="p-2 border rounded bg-light">{selectedRow?.atp?.DESKRIPSI_ATP || "-"}</div>
        </div>
        <div className="mb-3">
          <label className="fw-bold d-block text-muted small">Pokok Materi</label>
          <div className="p-2 border rounded bg-light">{selectedRow?.POKOK_MATERI || "-"}</div>
        </div>
        <div className="row mb-3">
          <div className="col-md-6">
            <label className="fw-bold d-block text-muted small">Alokasi JP</label>
            <div className="p-2 border rounded bg-light">{selectedRow?.ALOKASI_JP || "-"} JP</div>
          </div>
          <div className="col-md-6">
            <label className="fw-bold d-block text-muted small">Tahun Ajaran</label>
            <div className="p-2 border rounded bg-light">{selectedRow?.ALOKASI_TA || "-"}</div>
          </div>
        </div>
        <div className="mb-3">
          <label className="fw-bold d-block text-muted small">Status Pengajuan</label>
          <div>
            <Badge variant={getStatusColor(selectedRow?.STATUS_PROTA)}>{selectedRow?.STATUS_PROTA}</Badge>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default ProtaPage;
