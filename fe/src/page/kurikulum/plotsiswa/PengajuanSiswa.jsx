import { useEffect, useMemo, useState, useCallback } from "react";
import { useAlert } from "../../../hooks/useAlert.js";
import { useMenuAccess } from "../../../utils/hasMenuAccess.js";
import DataTable from "../../../components/ui/DataTable.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import Button from "../../../components/ui/Button.jsx";
import ActionMenu from "../../../components/ActionMenu.jsx";
import { fetchPKLSiswa, searchPKLSiswa, fetchById, updatePKLSiswa } from "../../../api/kurikulum/apiPlotSiswa.js";

const PENGAJUAN_PKL_STATUS = "Pengajuan";

const getStatusPKL = (row) =>
  row?.STATUS_PKL_SISWA ||
  row?.statusPKL ||
  row?.raw?.STATUS_PKL_SISWA ||
  "-";

const formatDateDisplay = (value) => {
  if (!value) return "-";
  const stringValue = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(stringValue)) {
    return stringValue.slice(0, 10);
  }
  return stringValue;
};

export default function PengajuanSiswa({ onTotalChange, title }) {
  const alert = useAlert();
  const { userMenus } = useMenuAccess();
  const canView = userMenus.includes("pkl_siswa_read") || userMenus.includes("pkl_siswa_update");
  const canUpdate = userMenus.includes("pkl_siswa_update");

  const [filterInput, setFilterInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showDetail, setShowDetail] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [data, setData] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  const loadData = useCallback(async () => {
    if (!canView) {
      alert.error("Akses ditolak untuk memuat data pengajuan PKL siswa.");
      return;
    }

    setLoading(true);
    try {
      const params = {
        page,
        per_page: perPage,
        STATUS_PKL_SISWA: PENGAJUAN_PKL_STATUS,
      };

      const response = searchQuery.trim()
        ? await searchPKLSiswa(searchQuery.trim(), params)
        : await fetchPKLSiswa(params);

      setData(response || { data: [], meta: null });
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal mengambil data pengajuan PKL siswa.");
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

  const openDetail = async (row) => {
    try {
      const resp = await fetchById(row.ID_PKL_SISWA);
      setSelectedRow(resp?.data || row);
      setShowDetail(true);
    } catch (e) {
      alert.error(e?.response?.data?.message || "Gagal mengambil detail.");
    }
  };

  const openConfirm = async (row) => {
    try {
      const resp = await fetchById(row.ID_PKL_SISWA);
      setSelectedRow(resp?.data || row);
      setShowConfirm(true);
    } catch (e) {
      alert.error(e?.response?.data?.message || "Gagal mengambil detail pengajuan.");
    }
  };

  const handleVerify = async () => {
    if (!selectedRow) return;
    setActionLoading(true);
    try {
      await updatePKLSiswa(selectedRow.ID_PKL_SISWA, { STATUS_PKL_SISWA: "Aktif" });
      alert.success("Pengajuan PKL siswa disetujui.");
      setShowConfirm(false);
      loadData();
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal menyetujui pengajuan PKL siswa.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedRow) return;
    setActionLoading(true);
    try {
      await updatePKLSiswa(selectedRow.ID_PKL_SISWA, { STATUS_PKL_SISWA: "Ditolak" });
      alert.success("Pengajuan PKL siswa ditolak.");
      setShowConfirm(false);
      loadData();
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal menolak pengajuan PKL siswa.");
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
      namaMitra: item.namaMitra,
      alamatMitra: item.alamatMitra,
      statusPKL: item.statusPKL,
      jarakKeMitra: isNaN(item.jarakKeMitra) ? 0 : Number(item.jarakKeMitra),
    };
    return valueMap[key] ?? "";
  }, []);

  const tableRows = useMemo(() => {
    return rows.map((row, index) => ({
      row_number: (page - 1) * perPage + index + 1,
      id: row.ID_PKL_SISWA,
      namaSiswa: row.siswa?.NAMA_SISWA_TETAP || "-",
      nisnSiswa: row.siswa?.NISN_SISWA || "-",
      namaPembimbing: row.karyawan?.NAMA_KARYAWAN || "-",
      alamatMitra: row.mitra_pkl?.ALAMAT_MITRA_PKL || "-",
      namaMitra: row.mitra_pkl?.NAMA_MITRA_PKL || "-",
      statusPKL: getStatusPKL(row),
      nilaiPKL: row.NILAI_PKL ?? 0,
      linkLaporan: row.LINK_LAPORAN_PKL || "-",
      linkGambar: row.LINK_GAMBAR_MAP || "-",
      tanggalMulai: formatDateDisplay(row.TGL_MULAI_PKL_SISWA),
      tanggalSelesai: formatDateDisplay(row.TGL_SELESAI_PKL_SISWA),
      jarakKeMitra: row.JARAK_KE_MITRA ?? "-",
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
    { key: "namaMitra", label: "Perusahaan", sortable: true },
    { key: "alamatMitra", label: "Alamat Perusahaan", sortable: true },
    { key: "jarakKeMitra", label: "Jarak (km)", align: "center", sortable: true },
    {
      key: "statusPKL",
      label: "Status",
      align: "center",
      sortable: true,
      render: (val) => <span className="badge bg-warning text-dark">{val}</span>
    },
    {
      key: "aksi",
      label: "Aksi",
      align: "center",
      render: (_, row) => {
        const actions = [
          { label: "Detail", onClick: () => openDetail(row.raw), color: "var(--brand-primary-500)" }
        ];
        if (canUpdate) {
          actions.push({ label: "Validasi", onClick: () => openConfirm(row.raw), color: "var(--brand-success-500)" });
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
        title={title || "Pengajuan PKL Siswa"}
        columns={tableColumns}
        data={sortedTableRows}
        loading={loading}
        emptyText="Data pengajuan siswa tidak tersedia."
        onSort={handleSort}
        pagination={{
          page,
          perPage,
          totalPages: meta?.last_page || 1,
          totalItems: meta?.total || 0,
          onPageChange: setPage,
          onPerPageChange: (nextPerPage) => {
            setPerPage(nextPerPage);
            setPage(1);
          },
        }}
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
      />

      {showDetail && selectedRow && (
        <Modal isOpen={showDetail} onClose={() => setShowDetail(false)} title="Detail Plot PKL Siswa">
          <div className="table-responsive">
            <table className="table table-striped table-sm">
              <tbody>
                <tr>
                  <th style={{ width: "35%" }} className="text-start">Nama Siswa</th>
                  <td className="text-start">{selectedRow.siswa?.NAMA_SISWA_TETAP || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">NISN</th>
                  <td className="text-start">{selectedRow.siswa?.NISN_SISWA || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Nama Perusahaan</th>
                  <td className="text-start">{selectedRow.mitra_pkl?.NAMA_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Alamat Perusahaan</th>
                  <td className="text-start">{selectedRow.mitra_pkl?.ALAMAT_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Jarak ke Mitra</th>
                  <td className="text-start">{selectedRow.JARAK_KE_MITRA != null ? `${selectedRow.JARAK_KE_MITRA} km` : "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Link Maps</th>
                  <td className="text-start">
                    {selectedRow.LINK_GAMBAR_MAP ? (
                      <a href={selectedRow.LINK_GAMBAR_MAP} target="_blank" rel="noopener noreferrer" className="text-decoration-underline text-primary">
                        Buka Link Google Maps
                      </a>
                    ) : "-"}
                  </td>
                </tr>
                <tr>
                  <th className="text-start">Status</th>
                  <td className="text-start">
                    <span className="badge bg-warning text-dark">
                      {getStatusPKL(selectedRow)}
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

      {showConfirm && selectedRow && (
        <Modal isOpen={showConfirm} onClose={() => setShowConfirm(false)} title="Verifikasi Plot PKL Siswa">
          <div className="table-responsive mb-4">
            <table className="table table-striped table-sm">
              <tbody>
                <tr>
                  <th style={{ width: "35%" }} className="text-start">Nama Siswa</th>
                  <td className="text-start">{selectedRow.siswa?.NAMA_SISWA_TETAP || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">NISN</th>
                  <td className="text-start">{selectedRow.siswa?.NISN_SISWA || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Perusahaan</th>
                  <td className="text-start">{selectedRow.mitra_pkl?.NAMA_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Alamat Perusahaan</th>
                  <td className="text-start">{selectedRow.mitra_pkl?.ALAMAT_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Jarak ke Mitra</th>
                  <td className="text-start">{selectedRow.JARAK_KE_MITRA != null ? `${selectedRow.JARAK_KE_MITRA} km` : "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Link Maps</th>
                  <td className="text-start">
                    {selectedRow.LINK_GAMBAR_MAP ? (
                      <a href={selectedRow.LINK_GAMBAR_MAP} target="_blank" rel="noopener noreferrer" className="text-decoration-underline text-primary">
                        Buka Link Google Maps
                      </a>
                    ) : "-"}
                  </td>
                </tr>
                <tr>
                  <th className="text-start">Status</th>
                  <td className="text-start">
                    <span className="badge bg-warning text-dark">
                      {getStatusPKL(selectedRow)}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-start mb-4">Apakah Anda ingin menyetujui atau menolak pengajuan PKL siswa ini?</p>
          <div className="d-flex justify-content-end gap-2">
            <Button variant="secondary" onClick={() => setShowConfirm(false)} disabled={actionLoading}>
              Batal
            </Button>
            <Button variant="danger" onClick={handleReject} disabled={actionLoading}>
              Tolak
            </Button>
            <Button variant="primary" onClick={handleVerify} disabled={actionLoading}>
              Setujui
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
