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
import FormTextarea from "../../../components/ui/FormTextarea.jsx";
import ActionMenu from "../../../components/ActionMenu.jsx";
import Select from "../../../components/ui/Select.jsx";
import Badge from "../../../components/ui/Badge.jsx";
import {
  createKkt,
  deleteKkt,
  fetchKkt,
  searchKkt,
  updateKkt,
} from "../../../api/kurikulum/apiKriteriaKetuntasan.js";
import { fetchAtp } from "../../../api/kurikulum/apiArahTujuanPembelajaran.js";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

const initialForm = {
  ID_ATP: "",
  BATAS_ATAS: "",
  BATAS_BAWAH: "",
  DESKRIPSI_INTERVAL: "",
  JUDUL_KKTP: "",
  STATUS_KKTP: "Menunggu Verifikasi",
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

function KriteriaKetuntasanPage({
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

  const canView = userMenus.includes("kktp_read");
  const canCreate = userMenus.includes("kktp_create");
  const canEdit = userMenus.includes("kktp_update");
  const canDelete = userMenus.includes("kktp_delete");
  const canDownload = userMenus.includes("kktp_export");

  const [atpOptions, setAtpOptions] = useState([]);
  const [intervalOptions, setIntervalOptions] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [appliedKeyword, setAppliedKeyword] = useState("");
  const [filterNilai, setFilterNilai] = useState("");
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
        ? await searchKkt(searchKeyword.trim(), params)
        : await fetchKkt(params);

      setRows(Array.isArray(response?.data) ? response.data : []);
      setMeta(response?.meta || null);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal mengambil data KKTP.");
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
    const loadOptions = async () => {
      try {
        const [atpResponse, kktpResponse] = await Promise.all([
          fetchAtp({ per_page: 100, ...guruMapelScope }),
          fetchKkt({ per_page: 100, ...guruMapelScope }),
        ]);

        const atpRows = Array.isArray(atpResponse?.data) ? atpResponse.data : [];
        setAtpOptions(
          atpRows.map((item) => ({
            value: String(item.ID_ATP),
            label: formatAtpLabel(item) || `ATP #${item.ID_ATP}`,
          }))
        );

        const kktpRows = Array.isArray(kktpResponse?.data) ? kktpResponse.data : [];
        const uniqueIntervals = Array.from(
          new Set(
            kktpRows
              .map((row) =>
                row.INTERVAL_NILAI ||
                (row.BATAS_BAWAH != null && row.BATAS_ATAS != null
                  ? `${row.BATAS_BAWAH} - ${row.BATAS_ATAS}`
                  : null)
              )
              .filter(Boolean)
          )
        );

        setIntervalOptions(
          uniqueIntervals.map((interval) => ({
            value: interval,
            label: interval,
          }))
        );
      } catch {
        setAtpOptions([]);
        setIntervalOptions([]);
      }
    };
    loadOptions();
  }, [selectedGuruMapelId, guruMapelScope]);

  const handleSearch = () => {
    setPage(1);
    setAppliedKeyword(keyword);
  };

  const isSubmissionLocked = (row) => {
    return String(row.STATUS_KKTP || "").trim() === "Terverifikasi";
  };

  const validate = (values) => {
    const errors = {};
    if (!values.ID_ATP) {
      errors.ID_ATP = "ATP wajib dipilih.";
    }
    if (!String(values.JUDUL_KKTP || "").trim()) {
      errors.JUDUL_KKTP = "Judul KKTP wajib diisi.";
    }
    if (!values.BATAS_BAWAH || isNaN(Number(values.BATAS_BAWAH)) || Number(values.BATAS_BAWAH) < 0) {
      errors.BATAS_BAWAH = "Batas Bawah harus bernilai 0 - 100.";
    }
    if (!values.BATAS_ATAS || isNaN(Number(values.BATAS_ATAS)) || Number(values.BATAS_ATAS) < 0 || Number(values.BATAS_ATAS) < Number(values.BATAS_BAWAH)) {
      errors.BATAS_ATAS = "Batas Atas harus bernilai positif dan lebih besar dari Batas Bawah.";
    }
    if (!String(values.DESKRIPSI_INTERVAL || "").trim()) {
      errors.DESKRIPSI_INTERVAL = "Deskripsi Interval wajib diisi.";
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
      message: "Apakah Anda yakin ingin menyimpan data KKTP ini?",
      confirmText: "Ya, Simpan",
    });

    if (!confirmed) return;

    setActionLoading(true);
    try {
      await createKkt({
        ID_ATP: Number(createForm.ID_ATP),
        BATAS_ATAS: Number(createForm.BATAS_ATAS),
        BATAS_BAWAH: Number(createForm.BATAS_BAWAH),
        DESKRIPSI_INTERVAL: createForm.DESKRIPSI_INTERVAL?.trim(),
        JUDUL_KKTP: createForm.JUDUL_KKTP?.trim(),
        STATUS_KKTP: createForm.STATUS_KKTP,
      });
      alert.success("Data KKTP berhasil ditambahkan.");
      setShowCreate(false);
      setCreateForm(initialForm);
      setCreateErrors({});
      loadData(page, perPage, appliedKeyword);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal menyimpan data KKTP.");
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
      message: "Apakah Anda yakin ingin menyimpan perubahan data KKTP ini?",
      confirmText: "Ya, Simpan",
    });

    if (!confirmed) return;

    setActionLoading(true);
    try {
      await updateKkt(selectedRow.ID_KKTP, {
        ID_ATP: Number(editForm.ID_ATP),
        BATAS_ATAS: Number(editForm.BATAS_ATAS),
        BATAS_BAWAH: Number(editForm.BATAS_BAWAH),
        DESKRIPSI_INTERVAL: editForm.DESKRIPSI_INTERVAL?.trim(),
        JUDUL_KKTP: editForm.JUDUL_KKTP?.trim(),
        STATUS_KKTP: editForm.STATUS_KKTP,
      });
      alert.success("Data KKTP berhasil diperbarui.");
      setShowEdit(false);
      setEditForm(initialForm);
      setEditErrors({});
      setSelectedRow(null);
      loadData(page, perPage, appliedKeyword);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal memperbarui data KKTP.");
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
      message: "Apakah Anda yakin ingin menghapus data KKTP ini?",
      confirmText: "Ya, Hapus!",
      confirmClassName: "btn-danger",
    });

    if (!confirmed) return;

    setActionLoading(true);
    try {
      await deleteKkt(row.ID_KKTP);
      alert.success("Data KKTP berhasil dihapus.");
      loadData(page, perPage, appliedKeyword);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal menghapus data KKTP.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!canDownload) {
      alert.warning("Anda tidak memiliki akses untuk export KKTP.");
      return;
    }

    if (rows.length === 0) {
      alert.warning("Tidak ada data KKTP untuk diunduh.");
      return;
    }

    const isAllVerified = rows.every((row) => row.STATUS_KKTP === "Terverifikasi");
    if (!isAllVerified) {
      alert.warning("Semua data KKTP harus berstatus Terverifikasi untuk diunduh.");
      return;
    }

    setActionLoading(true);
    try {
      const queryString = new URLSearchParams({
        ...guruMapelScope,
        ...(filterNilai ? { INTERVAL_NILAI: filterNilai } : {}),
      }).toString();
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/kriteria-ketuntasan/export?${queryString}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        },
      });

      if (!response.ok) {
        throw new Error("Gagal mengunduh file KKTP.");
      }

      const contentDisposition = response.headers.get("content-disposition") || "";
      const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
      const plainMatch = contentDisposition.match(/filename="?([^"]+)"?/i);
      const serverFilename = utf8Match?.[1] || plainMatch?.[1];
      const decodedFilename = serverFilename ? decodeURIComponent(serverFilename) : null;
      const filename = decodedFilename || "Kriteria_Ketuntasan_Tujuan_Pembelajaran.xlsx";

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      alert.success("File KKTP berhasil diunduh.");
    } catch (err) {
      alert.error(err?.message || "Gagal mengunduh file KKTP.");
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
      BATAS_ATAS: row.BATAS_ATAS || "",
      BATAS_BAWAH: row.BATAS_BAWAH || "",
      DESKRIPSI_INTERVAL: row.DESKRIPSI_INTERVAL || "",
      JUDUL_KKTP: row.JUDUL_KKTP || "",
      STATUS_KKTP: row.STATUS_KKTP || "Menunggu Verifikasi",
    });
    setEditErrors({});
    setShowEdit(true);
  };

  const tableRows = useMemo(
    () =>
      rows.map((row, index) => ({
        no: (page - 1) * perPage + index + 1,
        id: row.ID_KKTP,
        atp: row.atp?.DESKRIPSI_ATP || `ATP #${row.ID_ATP}`,
        judulKKTP: row.JUDUL_KKTP || "-",
        intervalNilai: row.INTERVAL_NILAI || "-",
        deskripsiInterval: row.DESKRIPSI_INTERVAL || "-",
        statusPengajuan: row.STATUS_KKTP || "-",
        raw: row,
      })),
    [rows, page, perPage]
  );

  const getStatusColor = (status) => {
    if (status === "Terverifikasi") return "success";
    if (status === "Revisi") return "danger";
    return "warning";
  };

  const tableColumns = [
    { key: "no", label: "No", align: "center", sortable: false },
    { key: "atp", label: "ATP", sortable: true },
    { key: "judulKKTP", label: "Judul KKTP", sortable: true },
    { key: "intervalNilai", label: "Interval Nilai", align: "center", sortable: true },
    { key: "deskripsiInterval", label: "Deskripsi Interval", sortable: true },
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
        emptyText="Data KKTP tidak tersedia."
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
              placeholder="Cari ATP atau mata pelajaran..."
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
              {intervalOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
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
        title="Tambah KKTP"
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
          label="Judul KKTP"
          value={createForm.JUDUL_KKTP}
          onChange={(e) => {
            setCreateForm((prev) => ({ ...prev, JUDUL_KKTP: e.target.value }));
            setCreateErrors((prev) => ({ ...prev, JUDUL_KKTP: null }));
          }}
          error={createErrors.JUDUL_KKTP}
          required
        />
        <div className="row">
          <div className="col-md-6">
            <FormInput
              label="Batas Bawah Nilai"
              type="number"
              value={createForm.BATAS_BAWAH}
              onChange={(e) => {
                setCreateForm((prev) => ({ ...prev, BATAS_BAWAH: e.target.value }));
                setCreateErrors((prev) => ({ ...prev, BATAS_BAWAH: null }));
              }}
              error={createErrors.BATAS_BAWAH}
              required
            />
          </div>
          <div className="col-md-6">
            <FormInput
              label="Batas Atas Nilai"
              type="number"
              value={createForm.BATAS_ATAS}
              onChange={(e) => {
                setCreateForm((prev) => ({ ...prev, BATAS_ATAS: e.target.value }));
                setCreateErrors((prev) => ({ ...prev, BATAS_ATAS: null }));
              }}
              error={createErrors.BATAS_ATAS}
              required
            />
          </div>
        </div>
        <FormTextarea
          label="Deskripsi Interval"
          value={createForm.DESKRIPSI_INTERVAL}
          onChange={(e) => {
            setCreateForm((prev) => ({ ...prev, DESKRIPSI_INTERVAL: e.target.value }));
            setCreateErrors((prev) => ({ ...prev, DESKRIPSI_INTERVAL: null }));
          }}
          error={createErrors.DESKRIPSI_INTERVAL}
          required
        />
      </Modal>

      {/* Form Edit Modal */}
      <Modal
        show={showEdit}
        onClose={() => setShowEdit(false)}
        title="Edit KKTP"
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
          label="Judul KKTP"
          value={editForm.JUDUL_KKTP}
          onChange={(e) => {
            setEditForm((prev) => ({ ...prev, JUDUL_KKTP: e.target.value }));
            setEditErrors((prev) => ({ ...prev, JUDUL_KKTP: null }));
          }}
          error={editErrors.JUDUL_KKTP}
          required
        />
        <div className="row">
          <div className="col-md-6">
            <FormInput
              label="Batas Bawah Nilai"
              type="number"
              value={editForm.BATAS_BAWAH}
              onChange={(e) => {
                setEditForm((prev) => ({ ...prev, BATAS_BAWAH: e.target.value }));
                setEditErrors((prev) => ({ ...prev, BATAS_BAWAH: null }));
              }}
              error={editErrors.BATAS_BAWAH}
              required
            />
          </div>
          <div className="col-md-6">
            <FormInput
              label="Batas Atas Nilai"
              type="number"
              value={editForm.BATAS_ATAS}
              onChange={(e) => {
                setEditForm((prev) => ({ ...prev, BATAS_ATAS: e.target.value }));
                setEditErrors((prev) => ({ ...prev, BATAS_ATAS: null }));
              }}
              error={editErrors.BATAS_ATAS}
              required
            />
          </div>
        </div>
        <FormTextarea
          label="Deskripsi Interval"
          value={editForm.DESKRIPSI_INTERVAL}
          onChange={(e) => {
            setEditForm((prev) => ({ ...prev, DESKRIPSI_INTERVAL: e.target.value }));
            setEditErrors((prev) => ({ ...prev, DESKRIPSI_INTERVAL: null }));
          }}
          error={editErrors.DESKRIPSI_INTERVAL}
          required
        />
      </Modal>

      {/* Detail Modal */}
      <Modal
        show={showDetail}
        onClose={() => setShowDetail(false)}
        title="Detail KKTP"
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
          <div className="p-2 border rounded bg-light">{selectedRow?.atp?.DESKRIPSI_ATP || selectedRow?.ID_ATP}</div>
        </div>
        <div className="mb-3">
          <label className="fw-bold d-block text-muted small">Judul KKTP</label>
          <div className="p-2 border rounded bg-light">{selectedRow?.JUDUL_KKTP || "-"}</div>
        </div>
        <div className="row mb-3">
          <div className="col-md-6">
            <label className="fw-bold d-block text-muted small">Batas Bawah Nilai</label>
            <div className="p-2 border rounded bg-light">{selectedRow?.BATAS_BAWAH || "0"}</div>
          </div>
          <div className="col-md-6">
            <label className="fw-bold d-block text-muted small">Batas Atas Nilai</label>
            <div className="p-2 border rounded bg-light">{selectedRow?.BATAS_ATAS || "0"}</div>
          </div>
        </div>
        <div className="mb-3">
          <label className="fw-bold d-block text-muted small">Deskripsi Interval</label>
          <div className="p-2 border rounded bg-light" style={{ whiteSpace: "pre-wrap" }}>{selectedRow?.DESKRIPSI_INTERVAL || "-"}</div>
        </div>
        <div className="mb-3">
          <label className="fw-bold d-block text-muted small">Status Pengajuan</label>
          <div>
            <Badge variant={getStatusColor(selectedRow?.STATUS_KKTP)}>{selectedRow?.STATUS_KKTP}</Badge>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default KriteriaKetuntasanPage;
