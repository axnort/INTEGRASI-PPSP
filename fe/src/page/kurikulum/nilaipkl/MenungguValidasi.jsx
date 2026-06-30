import { useEffect, useMemo, useState, useCallback } from "react";
import { useAlert } from "../../../hooks/useAlert.js";
import { useAuth } from "../../../context/AuthContext.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import Button from "../../../components/ui/Button.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import ActionMenu from "../../../components/ActionMenu.jsx";
import {
  fetchById,
  fetchPKLSiswa,
  resetPKLSiswa,
  searchPKLSiswa,
  updatePKLSiswa,
  validasiLaporan,
} from "../../../api/kurikulum/apiPKLSiswa.js";

const WAITING_VALIDATION_STATUS = "Laporan Menunggu Validasi";
const WAITING_VERIFICATION_STATUS = "Laporan Menunggu Verifikasi";
const REVISION_STATUS = "Laporan Direvisi";

const getStatusPKL = (row) => row?.STATUS_PKL_SISWA ?? "-";

export default function MenungguValidasi({ onTotalChange, title }) {
  const alert = useAlert();
  const { user } = useAuth();

  const userMenus = useMemo(
    () => (user && Array.isArray(user.menus) ? user.menus.map((menu) => menu?.nama_menu).filter(Boolean) : []),
    [user],
  );

  const canView = userMenus.includes("nilai_pkl_read");
  const canEdit = userMenus.includes("nilai_pkl_update");
  const canValidasi = userMenus.includes("nilai_pkl_validate");

  const [filterInput, setFilterInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showEdit, setShowEdit] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);
  const [nilaiInput, setNilaiInput] = useState("");
  const [validationError, setValidationError] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [data, setData] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  const loadData = useCallback(async () => {
    if (!canView) {
      alert.error("Akses ditolak untuk memuat data nilai PKL.");
      return;
    }

    setLoading(true);
    try {
      const params = {
        page,
        per_page: perPage,
        by_guru: true,
        STATUS_PKL_SISWA: WAITING_VALIDATION_STATUS,
      };

      const response = searchQuery.trim()
        ? await searchPKLSiswa(searchQuery.trim(), params)
        : await fetchPKLSiswa(params);

      setData(response || { data: [], meta: null });
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal mengambil data nilai PKL.");
    } finally {
      setLoading(false);
    }
  }, [canView, page, perPage, searchQuery, alert]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadData();
    });
  }, [loadData]);

  const rows = useMemo(() => (Array.isArray(data?.data) ? data.data : []), [data]);
  const meta = data?.meta || null;

  useEffect(() => {
    if (onTotalChange) {
      onTotalChange(meta?.total ?? rows.length);
    }
  }, [rows.length, meta?.total, onTotalChange]);

  const openEdit = async (row) => {
    setActionLoading(true);
    try {
      const resp = await fetchById(row.ID_PKL_SISWA);
      const detail = resp?.data || row;
      setSelectedRow(detail);
      setNilaiInput(detail.NILAI_PKL ?? "");
      setValidationError("");
      setShowEdit(true);
    } catch (e) {
      alert.error(e?.response?.data?.message || "Gagal mengambil detail nilai siswa.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateNilai = async () => {
    if (!selectedRow?.ID_PKL_SISWA) return;

    if (nilaiInput === "" || nilaiInput === null || nilaiInput === undefined) {
      setValidationError("Nilai PKL wajib diisi.");
      return;
    }

    const numericNilai = Number(nilaiInput);
    if (isNaN(numericNilai) || numericNilai < 0 || numericNilai > 100) {
      setValidationError("Nilai PKL harus berupa angka antara 0 hingga 100.");
      return;
    }

    setActionLoading(true);
    try {
      await updatePKLSiswa(selectedRow.ID_PKL_SISWA, {
        NILAI_PKL: numericNilai,
      });

      alert.success("Data nilai PKL siswa berhasil diperbarui.");
      setShowEdit(false);
      loadData();
    } catch (err) {
      alert.error(err?.response?.data?.message || "Gagal memperbarui nilai.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleResetNilai = async () => {
    if (!selectedRow?.ID_PKL_SISWA) return;

    setActionLoading(true);
    try {
      await resetPKLSiswa(selectedRow.ID_PKL_SISWA);
      alert.success("Nilai berhasil direset.");
      setShowEdit(false);
      loadData();
    } catch (err) {
      alert.error(err?.response?.data?.message || "Gagal mereset nilai.");
    } finally {
      setActionLoading(false);
    }
  };

  const openConfirm = async (row) => {
    if (row.NILAI_PKL === null || row.NILAI_PKL === undefined || Number(row.NILAI_PKL) <= 0) {
      alert.warning("Nilai PKL harus diisi terlebih dahulu sebelum validasi.");
      return;
    }

    setActionLoading(true);
    try {
      const resp = await fetchById(row.ID_PKL_SISWA);
      setSelectedRow(resp?.data || row);
      setShowConfirm(true);
    } catch (e) {
      alert.error(e?.response?.data?.message || "Gagal mengambil detail untuk validasi.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleValidasi = async () => {
    if (!selectedRow?.ID_PKL_SISWA) return;

    setActionLoading(true);
    try {
      await validasiLaporan(selectedRow.ID_PKL_SISWA, WAITING_VERIFICATION_STATUS);
      alert.success("Laporan PKL berhasil divalidasi.");
      setShowConfirm(false);
      loadData();
    } catch (err) {
      alert.error(err?.response?.data?.message || "Gagal memvalidasi laporan.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRevisi = async () => {
    if (!selectedRow?.ID_PKL_SISWA) return;

    setActionLoading(true);
    try {
      await validasiLaporan(selectedRow.ID_PKL_SISWA, REVISION_STATUS);
      alert.success("Laporan PKL dikembalikan untuk direvisi.");
      setShowConfirm(false);
      loadData();
    } catch (err) {
      alert.error(err?.response?.data?.message || "Gagal meminta revisi laporan.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleSort = (key, direction) => {
    setSortConfig({ key, direction });
  };

  const getSortValue = useCallback((item, key) => {
    const valueMap = {
      namaSiswa: item.namaSiswa,
      nisnSiswa: item.nisnSiswa,
      namaPerusahaan: item.namaPerusahaan,
      namaPembimbing: item.namaPembimbing,
      nilaiPKL: isNaN(item.nilaiPKL) ? 0 : Number(item.nilaiPKL),
      statusPKL: item.statusPKL,
    };
    return valueMap[key] ?? "";
  }, []);

  const tableRows = useMemo(() => {
    return rows.map((row, index) => ({
      row_number: (page - 1) * perPage + index + 1,
      id: row.ID_PKL_SISWA,
      namaSiswa: row.siswa?.NAMA_SISWA_TETAP || "-",
      nisnSiswa: row.siswa?.NISN_SISWA || "-",
      namaPerusahaan: row.mitra_pkl?.NAMA_MITRA_PKL || "-",
      namaPembimbing: row.karyawan?.NAMA_KARYAWAN || "-",
      nilaiPKL: row.NILAI_PKL ?? 0,
      linkLaporan: row.LINK_LAPORAN_PKL || "-",
      statusPKL: getStatusPKL(row),
      raw: row,
    }));
  }, [rows, page, perPage]);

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
    { key: "namaSiswa", label: "Nama Siswa", sortable: true },
    { key: "nisnSiswa", label: "NISN", align: "center", sortable: true },
    { key: "namaPerusahaan", label: "Perusahaan", sortable: true },
    { key: "namaPembimbing", label: "Nama Pembimbing", sortable: true },
    { key: "nilaiPKL", label: "Nilai", align: "center", sortable: true },
    {
      key: "linkLaporan",
      label: "Laporan PKL",
      render: (val) => (
        <span title={val} className="d-inline-block text-truncate" style={{ maxWidth: "200px" }}>
          {val}
        </span>
      ),
    },
    {
      key: "statusPKL",
      label: "Status",
      align: "center",
      sortable: true,
      render: (val) => {
        let badgeClass = "bg-warning text-dark";
        return <span className={`badge ${badgeClass}`}>{val}</span>;
      },
    },
    {
      key: "aksi",
      label: "Aksi",
      align: "center",
      render: (_, row) => {
        const canTriggerVerify = canValidasi && Number(row.nilaiPKL) > 0;
        return (
          <div onClick={(e) => e.stopPropagation()}>
            <ActionMenu actions={[
              ...(canTriggerVerify ? [{ label: "Validasi", onClick: () => openConfirm(row.raw), color: "var(--brand-primary-500)" }] : []),
              ...(canEdit ? [{ label: "Ubah Nilai", onClick: () => openEdit(row.raw), color: "var(--brand-secondary-500)" }] : []),
            ]} />
          </div>
        );
      },
    },
  ];

  return (
    <div className="p-0">
      <DataTable
        title={title || "Menunggu Validasi"}
        columns={tableColumns}
        data={sortedTableRows}
        loading={loading}
        emptyText="Data nilai PKL siswa tidak tersedia."
        searchActions={
          <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end">
            <SearchInput
              placeholder="Cari Siswa..."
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
        meta={meta}
        onPageChange={(nextPage) => setPage(nextPage)}
        onPageSizeChange={(nextPerPage) => {
          setPerPage(nextPerPage);
          setPage(1);
        }}
        onSort={handleSort}
        sort={{ key: sortConfig.key, dir: sortConfig.direction }}
      />

      {/* Edit Nilai Modal */}
      {showEdit && selectedRow && (
        <Modal
          isOpen={showEdit}
          onClose={() => setShowEdit(false)}
          title="Ubah Nilai PKL"
          size="lg"
          footer={
            <>
              <Button variant="outline" onClick={() => setShowEdit(false)} disabled={actionLoading}>
                Batal
              </Button>
              <Button variant="danger" onClick={handleResetNilai} disabled={actionLoading}>
                Reset
              </Button>
              <Button onClick={handleUpdateNilai} disabled={actionLoading}>
                Simpan
              </Button>
            </>
          }
        >
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <FormInput label="Nama Siswa" value={selectedRow.siswa?.NAMA_SISWA_TETAP || "-"} disabled />
            </div>
            <div className="col-12 col-md-6">
              <FormInput label="NISN" value={selectedRow.siswa?.NISN_SISWA || "-"} disabled />
            </div>
            <div className="col-12 col-md-6">
              <FormInput label="Nama Perusahaan" value={selectedRow.mitra_pkl?.NAMA_MITRA_PKL || "-"} disabled />
            </div>
            <div className="col-12 col-md-6">
              <FormInput label="Guru Pembimbing" value={selectedRow.karyawan?.NAMA_KARYAWAN || "-"} disabled />
            </div>
            <div className="col-12">
              <div className="mb-3">
                <label className="form-label fw-bold small text-secondary">Link Laporan PKL</label>
                <div className="p-2 bg-light border rounded text-start">
                  {selectedRow.LINK_LAPORAN_PKL ? (
                    <a href={selectedRow.LINK_LAPORAN_PKL} target="_blank" rel="noopener noreferrer" className="text-decoration-none">
                      {selectedRow.LINK_LAPORAN_PKL}
                    </a>
                  ) : (
                    <span className="text-muted">Tidak ada link laporan</span>
                  )}
                </div>
              </div>
            </div>
            <div className="col-12 col-md-6">
              <FormInput label="Status" value={getStatusPKL(selectedRow)} disabled />
            </div>
            <div className="col-12 col-md-6">
              <FormInput
                label="Nilai PKL"
                type="number"
                value={nilaiInput}
                onChange={(e) => {
                  setNilaiInput(e.target.value);
                  setValidationError("");
                }}
                error={validationError}
                placeholder="Masukkan nilai (0 - 100)"
                required
              />
            </div>
          </div>
        </Modal>
      )}

      {/* Validasi / Verification Modal */}
      {showConfirm && selectedRow && (
        <Modal
          isOpen={showConfirm}
          onClose={() => setShowConfirm(false)}
          title="Validasi Nilai PKL Siswa"
          size="lg"
          footer={
            <div className="d-flex justify-content-between gap-2 w-100">
              <Button variant="outline" onClick={() => setShowConfirm(false)} disabled={actionLoading}>
                Batal
              </Button>
              <div className="d-flex gap-2">
                <Button variant="danger" onClick={handleRevisi} disabled={actionLoading}>
                  Revisi (Tolak)
                </Button>
                <Button onClick={handleValidasi} disabled={actionLoading}>
                  Setujui (Valid)
                </Button>
              </div>
            </div>
          }
        >
          <p className="mb-3 text-start">Apakah anda ingin memvalidasi laporan PKL siswa <strong>{selectedRow.siswa?.NAMA_SISWA_TETAP}</strong>?</p>
          <div className="table-responsive">
            <table className="table table-striped table-sm text-start">
              <tbody>
                <tr>
                  <th style={{ width: "35%" }}>Nama Siswa</th>
                  <td>{selectedRow.siswa?.NAMA_SISWA_TETAP || "-"}</td>
                </tr>
                <tr>
                  <th>NISN</th>
                  <td>{selectedRow.siswa?.NISN_SISWA || "-"}</td>
                </tr>
                <tr>
                  <th>Nama Perusahaan</th>
                  <td>{selectedRow.mitra_pkl?.NAMA_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th>Alamat Perusahaan</th>
                  <td>{selectedRow.mitra_pkl?.ALAMAT_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th>Nama Pembimbing</th>
                  <td>{selectedRow.karyawan?.NAMA_KARYAWAN || "-"}</td>
                </tr>
                <tr>
                  <th>NIP Pembimbing</th>
                  <td>{selectedRow.NIP_KARYAWAN || "-"}</td>
                </tr>
                <tr>
                  <th>Nilai Laporan</th>
                  <td>{selectedRow.NILAI_PKL ?? "-"}</td>
                </tr>
                <tr>
                  <th>Link Laporan PKL</th>
                  <td>
                    {selectedRow.LINK_LAPORAN_PKL ? (
                      <a href={selectedRow.LINK_LAPORAN_PKL} target="_blank" rel="noopener noreferrer">
                        {selectedRow.LINK_LAPORAN_PKL}
                      </a>
                    ) : (
                      "-"
                    )}
                  </td>
                </tr>
                <tr>
                  <th>Status</th>
                  <td>
                    <span className="badge bg-warning text-dark">{getStatusPKL(selectedRow)}</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Modal>
      )}
    </div>
  );
}
