import { useEffect, useMemo, useState, useCallback } from "react";
import { Download, Save, Plus } from "lucide-react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useAlert } from "../../../hooks/useAlert.js";
import Button from "../../../components/ui/Button.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";
import ProsemGrid from "../../../components/kurikulum/perangkatajar/ProsemGrid.jsx";
import Select from "../../../components/ui/Select.jsx";
import {
  createProsem,
  deleteProsem,
  fetchProsem,
  searchProsem,
  updateProsem,
} from "../../../api/kurikulum/apiProsem.js";
import { fetchProta } from "../../../api/kurikulum/apiProta.js";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

const initialForm = {
  ID_PROTA: "",
  SEMESTER: "Ganjil",
  STATUS_PROSEM: "Menunggu Verifikasi",
};

function getJadwalProsem(row = {}) {
  if (Array.isArray(row.jadwal_prosem)) {
    return row.jadwal_prosem
      .map((item) => ({
        ALOKASI_BULAN: item.ALOKASI_BULAN || item.bulan || "",
        ALOKASI_MINGGU: Number(item.ALOKASI_MINGGU || item.minggu || 0),
      }))
      .filter((item) => item.ALOKASI_BULAN && item.ALOKASI_MINGGU);
  }

  if (row.ALOKASI_BULAN && row.ALOKASI_MINGGU) {
    return [{
      ALOKASI_BULAN: row.ALOKASI_BULAN,
      ALOKASI_MINGGU: Number(row.ALOKASI_MINGGU),
    }];
  }

  return [];
}

function buildMingguMap(jadwal = []) {
  return jadwal.reduce((acc, item) => {
    const bulan = item.ALOKASI_BULAN || item.bulan;
    const minggu = Number(item.ALOKASI_MINGGU || item.minggu || 0);

    if (bulan && minggu) {
      acc[`${bulan}-${minggu}`] = true;
    }

    return acc;
  }, {});
}

function ProsemPage({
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

  const canView = userMenus.includes("prosem_read");
  const canCreate = userMenus.includes("prosem_create");
  const canDownload = userMenus.includes("prosem_export");

  const [protaOptions, setProtaOptions] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [appliedKeyword, setAppliedKeyword] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);
  const [createForm, setCreateForm] = useState(initialForm);
  const [createErrors, setCreateErrors] = useState({});
  const [pendingChanges, setPendingChanges] = useState({});
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const activeSemester = selectedSemester
    ? (selectedSemester?.toLowerCase() === "genap" ? "Genap" : "Ganjil")
    : "Ganjil";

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
        ALOKASI_SEMESTER: activeSemester,
      };
      const response = searchKeyword.trim()
        ? await searchProsem(searchKeyword.trim(), params)
        : await fetchProsem(params);

      setRows(Array.isArray(response?.data) ? response.data : []);
      setMeta(response?.meta || null);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal mengambil data Prosem.");
      setRows([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  }, [canView, guruMapelScope, selectedTa, activeSemester, alert]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadData(page, perPage, appliedKeyword);
    });
  }, [page, perPage, appliedKeyword, selectedTa, activeSemester, loadData]);

  useEffect(() => {
    const loadOptions = async () => {
      try {
        const protaResponse = await fetchProta({
          per_page: 100,
          ...guruMapelScope,
          ...(selectedTa ? { ALOKASI_TA: selectedTa } : {}),
        });
        const protaRows = Array.isArray(protaResponse?.data) ? protaResponse.data : [];
        setProtaOptions(
          protaRows.map((item) => ({
            value: String(item.ID_PROTA),
            label: item.POKOK_MATERI || `Prota #${item.ID_PROTA}`,
          }))
        );
      } catch {
        setProtaOptions([]);
      }
    };
    loadOptions();
  }, [selectedGuruMapelId, selectedMapelKode, selectedTa, guruMapelScope]);

  useEffect(() => {
    Promise.resolve().then(() => {
      setCreateForm((prev) => ({ ...prev, SEMESTER: activeSemester }));
    });
  }, [activeSemester]);

  const handleSearch = () => {
    setPage(1);
    setAppliedKeyword(keyword);
  };

  const isSubmissionLocked = (row) => {
    return String(row.STATUS_PROSEM || "").trim() === "Terverifikasi";
  };

  const validate = (values) => {
    const errors = {};
    if (!values.ID_PROTA) {
      errors.ID_PROTA = "Pokok Materi wajib dipilih.";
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
      message: "Apakah Anda yakin ingin menyimpan data Prosem baru ini?",
      confirmText: "Ya, Simpan",
    });

    if (!confirmed) return;

    setActionLoading(true);
    try {
      await createProsem({
        ID_PROTA: Number(createForm.ID_PROTA),
        SEMESTER: createForm.SEMESTER,
        ALOKASI_SEMESTER: createForm.SEMESTER,
        STATUS_PROSEM: createForm.STATUS_PROSEM,
      });
      alert.success("Data Prosem berhasil ditambahkan.");
      setShowCreate(false);
      setCreateForm({
        ...initialForm,
        SEMESTER: activeSemester,
      });
      setCreateErrors({});
      loadData(page, perPage, appliedKeyword);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal menyimpan data Prosem.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleGridChange = (rawRow, bulan, minggu, checked) => {
    if (!rawRow?.ID_PROSEM) return;

    const rowId = String(rawRow.ID_PROSEM);
    const sameCell = (item) =>
      item.ALOKASI_BULAN === bulan && Number(item.ALOKASI_MINGGU) === Number(minggu);

    setPendingChanges((prev) => {
      const currentJadwal = prev[rowId]?.jadwal_prosem || getJadwalProsem(rawRow);
      const withoutCurrentCell = currentJadwal.filter((item) => !sameCell(item));
      const nextJadwal = checked
        ? [...withoutCurrentCell, { ALOKASI_BULAN: bulan, ALOKASI_MINGGU: Number(minggu) }]
        : withoutCurrentCell;

      return {
        ...prev,
        [rowId]: {
          jadwal_prosem: nextJadwal,
        },
      };
    });
  };

  const handleSaveGrid = async () => {
    const ids = Object.keys(pendingChanges);
    if (ids.length === 0) {
      alert.info("Tidak ada perubahan untuk disimpan.");
      return;
    }

    const confirmed = await alert.confirm({
      title: "Konfirmasi Simpan",
      message: "Apakah Anda yakin ingin menyimpan perubahan grid Program Semester?",
      confirmText: "Ya, Simpan",
    });

    if (!confirmed) return;

    setActionLoading(true);
    try {
      await Promise.all(
        ids.map((id) => {
          const rawRow = rows.find((r) => String(r.ID_PROSEM) === String(id));
          const changed = pendingChanges[id];

          if (!rawRow || !changed) return Promise.resolve();

          return updateProsem(Number(id), {
            ID_PROTA: Number(rawRow.ID_PROTA),
            SEMESTER: rawRow.SEMESTER || activeSemester,
            ALOKASI_SEMESTER: rawRow.ALOKASI_SEMESTER || rawRow.SEMESTER || activeSemester,
            jadwal_prosem: changed.jadwal_prosem || [],
          });
        })
      );

      alert.success("Data Program Semester berhasil disimpan.");
      setPendingChanges({});
      loadData(page, perPage, appliedKeyword);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal menyimpan perubahan grid Prosem.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleGuardedAction = (actionFn) => {
    if (Object.keys(pendingChanges).length > 0) {
      alert.confirm({
        title: "Perubahan Belum Disimpan",
        message: "Anda memiliki perubahan yang belum disimpan. Apakah Anda yakin ingin membuang perubahan tersebut?",
        confirmText: "Ya, Buang Perubahan",
        confirmClassName: "btn-danger",
      }).then((confirmed) => {
        if (confirmed) {
          setPendingChanges({});
          actionFn();
        }
      });
    } else {
      actionFn();
    }
  };

  const openDelete = (row) => {
    if (isSubmissionLocked(row)) {
      alert.error("Pengajuan dengan status Terverifikasi tidak dapat dihapus.");
      return;
    }
    setSelectedRow(row);
    setShowDelete(true);
  };

  const handleDelete = async () => {
    if (!selectedRow?.ID_PROSEM) return;
    setActionLoading(true);
    try {
      await deleteProsem(selectedRow.ID_PROSEM);
      alert.success("Data Prosem berhasil dihapus.");
      setShowDelete(false);
      setSelectedRow(null);
      loadData(page, perPage, appliedKeyword);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal menghapus data Prosem.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!canDownload) {
      alert.warning("Anda tidak memiliki akses untuk export Prosem.");
      return;
    }

    if (rows.length === 0) {
      alert.warning("Tidak ada data Prosem untuk diunduh.");
      return;
    }

    const isAllVerified = rows.every((row) => row.STATUS_PROSEM === "Terverifikasi");
    if (!isAllVerified) {
      alert.warning("Semua data Prosem harus berstatus Terverifikasi untuk diunduh.");
      return;
    }

    setActionLoading(true);
    try {
      const queryString = new URLSearchParams({
        ...guruMapelScope,
        ...(selectedTa ? { ALOKASI_TA: selectedTa } : {}),
        ALOKASI_SEMESTER: activeSemester,
      }).toString();
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/prosem/export?${queryString}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/pdf",
        },
      });

      if (!response.ok) {
        throw new Error("Gagal mengunduh file PDF Prosem.");
      }

      const contentDisposition = response.headers.get("content-disposition") || "";
      const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
      const plainMatch = contentDisposition.match(/filename="?([^"]+)"?/i);
      const serverFilename = utf8Match?.[1] || plainMatch?.[1];
      const decodedFilename = serverFilename ? decodeURIComponent(serverFilename) : null;
      const filename = decodedFilename || "Program_Semester.pdf";

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      alert.success("File Prosem berhasil diunduh.");
    } catch (err) {
      alert.error(err?.message || "Gagal mengunduh file Prosem.");
    } finally {
      setActionLoading(false);
    }
  };

  const prosemGridRows = useMemo(
    () =>
      rows.map((row, index) => {
        const pending = pendingChanges[String(row.ID_PROSEM)];
        const jadwal = pending?.jadwal_prosem || getJadwalProsem(row);

        return {
          no: (page - 1) * perPage + index + 1,
          id: row.ID_PROSEM,
          pokokMateri: row.prota?.POKOK_MATERI || "-",
          atp: row.prota?.atp?.DESKRIPSI_ATP || "-",
          status: row.STATUS_PROSEM || "Menunggu Verifikasi",
          raw: row,
          isLocked: isSubmissionLocked(row),
          gridData: {
            minggu: buildMingguMap(jadwal),
          },
        };
      }),
    [rows, page, perPage, pendingChanges]
  );

  const totalPages = meta?.last_page || meta?.pages || 1;

  return (
    <div className="p-0">
      <div className="card shadow-sm border-0 px-0 py-0" style={{ borderRadius: '8px', overflow: 'hidden' }}>
        <div className="card-header bg-white d-flex flex-wrap align-items-center justify-content-between px-3 py-2" style={{ padding: '6px 12px' }}>
          <div className="card-tools ms-auto py-2 d-flex gap-2 align-items-center">
            <SearchInput
              value={keyword}
              onChange={setKeyword}
              onSearch={handleSearch}
              placeholder="Cari pokok materi..."
              className="w-auto me-2"
            />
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

        <div className="card-body p-0">
          <div className="d-flex flex-wrap align-items-center gap-2 px-3 py-3" style={{ borderBottom: '1px solid #f1f5f9' }}>
            {canDownload && (
              <Button
                onClick={() => handleGuardedAction(handleDownload)}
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
                onClick={() => handleGuardedAction(() => {
                  setCreateForm({ ...initialForm, SEMESTER: activeSemester });
                  setCreateErrors({});
                  setShowCreate(true);
                })}
                className="btn btn-primary d-flex align-items-center gap-2"
                style={{ height: "38px" }}
              >
                <Plus size={16} />
                <span>Tambah</span>
              </Button>
            )}
            <Button
              onClick={handleSaveGrid}
              className="btn btn-warning d-flex align-items-center gap-2"
              disabled={actionLoading || Object.keys(pendingChanges).length === 0}
              style={{ height: "38px" }}
            >
              <Save size={16} />
              <span>Simpan Grid</span>
            </Button>
          </div>

          <div className="p-3">
            {loading ? (
              <div className="py-5 text-center text-muted">Memuat data minggu...</div>
            ) : (
              <ProsemGrid
                data={prosemGridRows}
                semester={activeSemester}
                canDelete={true}
                onDelete={(row) => handleGuardedAction(() => openDelete(row))}
                onChange={(rowIndex, bulan, minggu, checked) => {
                  const row = prosemGridRows[rowIndex];
                  if (row) {
                    if (row.isLocked) {
                      alert.warning("Prosem dengan status Terverifikasi tidak dapat diubah lagi.");
                      return;
                    }
                    handleGridChange(row.raw, bulan, minggu, checked);
                  }
                }}
              />
            )}
          </div>
        </div>

        {/* Footer Pagination */}
        {meta && (
          <div className="card-footer bg-white border-top px-3 py-2">
            <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
              <div className="text-muted small fw-medium">
                Menampilkan <span className="text-dark fw-bold">{meta.total > 0 ? (meta.current_page - 1) * meta.per_page + 1 : 0}</span> sampai{" "}
                <span className="text-dark fw-bold">{Math.min(meta.current_page * meta.per_page, meta.total)}</span> dari{" "}
                <span className="text-dark fw-bold">{meta.total}</span> data
              </div>

              <div className="d-flex align-items-center gap-3 ms-auto">
                <div className="d-flex align-items-center gap-2">
                  <span className="text-muted small fw-medium">Per halaman</span>
                  <select
                    value={perPage}
                    onChange={(e) => handleGuardedAction(() => {
                      setPerPage(Number(e.target.value));
                      setPage(1);
                    })}
                    className="form-select form-select-sm"
                    style={{ width: "70px", cursor: "pointer" }}
                  >
                    {[10, 25, 50, 100].map((sz) => (
                      <option key={sz} value={sz}>{sz}</option>
                    ))}
                  </select>
                </div>

                <ul className="pagination pagination-sm m-0">
                  <li className={`page-item ${page === 1 ? "disabled" : ""}`}>
                    <button
                      className="page-link border-0 text-secondary bg-transparent"
                      onClick={() => handleGuardedAction(() => setPage(page - 1))}
                      disabled={page === 1}
                    >
                      <i className="bi bi-chevron-left"></i>
                    </button>
                  </li>
                  {Array.from({ length: totalPages }).map((_, idx) => {
                    const currentPage = idx + 1;
                    return (
                      <li key={currentPage} className={`page-item ${page === currentPage ? "active" : ""}`}>
                        <button
                          className={`page-link border-0 ${page === currentPage ? "bg-primary text-white shadow-sm" : "text-dark bg-transparent"}`}
                          style={{ borderRadius: "8px", margin: "0 2px", fontWeight: page === currentPage ? "bold" : "normal" }}
                          onClick={() => handleGuardedAction(() => setPage(currentPage))}
                        >
                          {currentPage}
                        </button>
                      </li>
                    );
                  })}
                  <li className={`page-item ${page === totalPages ? "disabled" : ""}`}>
                    <button
                      className="page-link border-0 text-secondary bg-transparent"
                      onClick={() => handleGuardedAction(() => setPage(page + 1))}
                      disabled={page === totalPages}
                    >
                      <i className="bi bi-chevron-right"></i>
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Form Tambah Modal */}
      <Modal
        show={showCreate}
        onClose={() => setShowCreate(false)}
        title="Tambah Prosem"
        footer={
          <div className="d-flex gap-2 justify-content-end">
            <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>Batal</Button>
                        <Button type="button" variant="primary" onClick={handleCreate} disabled={actionLoading}>Simpan</Button>
          </div>
        }
      >
        <FormSelect
          label="Pokok Materi (Prota)"
          value={createForm.ID_PROTA}
          onChange={(e) => {
            setCreateForm((prev) => ({ ...prev, ID_PROTA: e.target.value }));
            setCreateErrors((prev) => ({ ...prev, ID_PROTA: null }));
          }}
          options={protaOptions}
          error={createErrors.ID_PROTA}
          required
        />
        <div className="mb-3">
          <label className="form-label fw-bold">Semester</label>
          <div className="p-2 border rounded bg-light">{createForm.SEMESTER}</div>
        </div>
      </Modal>

      {/* Form Delete Modal */}
      <Modal
        show={showDelete}
        onClose={() => setShowDelete(false)}
        title="Konfirmasi Hapus"
        footer={
          <div className="d-flex gap-2 justify-content-end">
            <button className="btn btn-secondary" onClick={() => setShowDelete(false)}>Batal</button>
            <button className="btn btn-danger" onClick={handleDelete} disabled={actionLoading}>Ya, Hapus!</button>
          </div>
        }
      >
        <p className="m-0">Apakah Anda yakin ingin menghapus data minggu/program semester ini?</p>
      </Modal>
    </div>
  );
}

export default ProsemPage;
