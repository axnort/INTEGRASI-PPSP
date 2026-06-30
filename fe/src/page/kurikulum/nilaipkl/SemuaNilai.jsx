import { useEffect, useMemo, useState, useCallback } from "react";
import { useAlert } from "../../../hooks/useAlert.js";
import { useAuth } from "../../../context/AuthContext.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import Button from "../../../components/ui/Button.jsx";
import ActionMenu from "../../../components/ActionMenu.jsx";
import { fetchPKLSiswa, searchPKLSiswa, fetchById, downloadTemplateLaporanPKL } from "../../../api/kurikulum/apiPKLSiswa.js";

const STATUS_OPTIONS = [
  { value: "Pengumpulan Laporan", label: "Pengumpulan Laporan" },
  { value: "Laporan Menunggu Validasi", label: "Laporan Menunggu Validasi" },
  { value: "Laporan Menunggu Verifikasi", label: "Laporan Menunggu Verifikasi" },
  { value: "Laporan Terverifikasi", label: "Laporan Terverifikasi" },
  { value: "Laporan Direvisi", label: "Laporan Direvisi" },
];

const DEFAULT_STATUS = STATUS_OPTIONS.map(({ value }) => value).join(",");

const getStatusPKL = (row) => row?.STATUS_PKL_SISWA ?? "-";

export default function SemuaNilai({ onTotalChange, title }) {
  const alert = useAlert();
  const { user, activeRole } = useAuth();

  const userMenus = useMemo(
    () => (user && Array.isArray(user.menus) ? user.menus.map((menu) => menu?.nama_menu).filter(Boolean) : []),
    [user],
  );

  const canView = userMenus.includes("nilai_pkl_read");
  const canDownload = userMenus.includes("nilai_pkl_export");
  
  const isGuruPembimbing = useMemo(() => {
    const roleName = String(activeRole?.deskripsi_jabatan || "").toLowerCase();
    return roleName.includes("pembimbing");
  }, [activeRole]);

  const [filterInput, setFilterInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showDetail, setShowDetail] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [data, setData] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [downloadLoading, setDownloadLoading] = useState(false);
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
        STATUS_PKL_SISWA: statusFilter || DEFAULT_STATUS,
        ...(isGuruPembimbing ? { by_guru: 1 } : {}),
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
  }, [canView, page, perPage, searchQuery, statusFilter, isGuruPembimbing, alert]);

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
    setDetailLoading(true);
    try {
      const resp = await fetchById(row.ID_PKL_SISWA);
      setSelectedRow(resp?.data || row);
      setShowDetail(true);
    } catch (e) {
      alert.error(e?.response?.data?.message || "Gagal mengambil detail nilai siswa.");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleDownloadTemplate = async () => {
    setDownloadLoading(true);
    try {
      await downloadTemplateLaporanPKL();
      alert.success("Berhasil mengunduh template laporan!");
    } catch (err) {
      alert.error(err?.message || "Gagal mengunduh template laporan.");
    } finally {
      setDownloadLoading(false);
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
        let badgeClass = "bg-secondary";
        if (val === "Laporan Terverifikasi") badgeClass = "bg-success";
        else if (val === "Laporan Menunggu Validasi") badgeClass = "bg-warning text-dark";
        else if (val === "Laporan Menunggu Verifikasi") badgeClass = "bg-warning text-dark";
        else if (val === "Laporan Direvisi") badgeClass = "bg-danger";
        return <span className={`badge ${badgeClass}`}>{val}</span>;
      },
    },
    {
      key: "aksi",
      label: "Aksi",
      align: "center",
      render: (_, row) => (
        <div onClick={(e) => e.stopPropagation()}>
          <ActionMenu actions={[
            { label: "Detail", onClick: () => openDetail(row.raw), color: "var(--brand-primary-500)" }
          ]} />
        </div>
      ),
    },
  ];

  return (
    <div className="p-0">
      <DataTable
        title={title || "Semua Nilai"}
        columns={tableColumns}
        data={sortedTableRows}
        loading={loading || detailLoading}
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
        headerActions={
          <div className="d-flex flex-wrap align-items-center gap-2 w-100">
            <div className="d-flex flex-wrap align-items-center gap-2">
              {canDownload && (
                <Button
                  variant="outline"
                  onClick={handleDownloadTemplate}
                  disabled={downloadLoading}
                >
                  {downloadLoading ? "Mengunduh..." : "Unduh Template Laporan"}
                </Button>
              )}
            </div>
            <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
              <FormSelect
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                placeholder="Semua Status"
                options={STATUS_OPTIONS}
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

      {showDetail && selectedRow && (
        <Modal isOpen={showDetail} onClose={() => setShowDetail(false)} title="Detail Siswa" size="lg">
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
                  <th className="text-start">Nama Pembimbing</th>
                  <td className="text-start">{selectedRow.karyawan?.NAMA_KARYAWAN || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">NIP Pembimbing</th>
                  <td className="text-start">{selectedRow.NIP_KARYAWAN || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Link Laporan PKL</th>
                  <td className="text-start">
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
                  <th className="text-start">Nilai Laporan</th>
                  <td className="text-start">{selectedRow.NILAI_PKL ?? "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Status</th>
                  <td className="text-start">
                    <span className={`badge ${selectedRow.STATUS_PKL_SISWA === "Laporan Terverifikasi" ? "bg-success" : selectedRow.STATUS_PKL_SISWA === "Laporan Menunggu Validasi" ? "bg-warning text-dark" : selectedRow.STATUS_PKL_SISWA === "Laporan Menunggu Verifikasi" ? "bg-warning text-dark" : selectedRow.STATUS_PKL_SISWA === "Laporan Direvisi" ? "bg-danger" : "bg-secondary"}`}>
                      {selectedRow.STATUS_PKL_SISWA || "-"}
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
    </div>
  );
}
