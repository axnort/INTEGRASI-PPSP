import { useEffect, useMemo, useState, useCallback } from "react";
import { useAlert } from "../../../hooks/useAlert.js";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useSiswaAuth } from "../../../context/SiswaAuthContext.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import Button from "../../../components/ui/Button.jsx";
import ActionMenu from "../../../components/ActionMenu.jsx";
import { fetchMitra, searchMitra, fetchDataById } from "../../../api/kurikulum/apiMitraPKL.js";

const getKuota = (row) => row?.KUOTA_PKL ?? "-";

export default function SemuaMitra({ onTotalChange, title }) {
  const alert = useAlert();
  const { user } = useAuth();
  const { siswa } = useSiswaAuth();

  const isSiswa = useMemo(() => !!siswa && window.location.pathname.startsWith("/siswa"), [siswa]);
  
  const userMenus = useMemo(
    () => (user && Array.isArray(user.menus) ? user.menus.map((menu) => menu?.nama_menu).filter(Boolean) : []),
    [user],
  );

  const canView = isSiswa || userMenus.includes("mitra_pkl_read");

  const [filterInput, setFilterInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showDetail, setShowDetail] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [data, setData] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(false);
  const [, setDetailLoading] = useState(false);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  const loadData = useCallback(async () => {
    if (!canView) {
      alert.error("Akses ditolak untuk memuat data mitra.");
      return;
    }

    setLoading(true);
    try {
      const params = {
        page,
        per_page: perPage,
      };

      if (statusFilter) params.STATUS_MITRA_PKL = statusFilter;

      const response = searchQuery.trim()
        ? await searchMitra(searchQuery.trim(), params)
        : await fetchMitra(params);
      
      setData(response || { data: [], meta: null });
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal mengambil data mitra.");
    } finally {
      setLoading(false);
    }
  }, [canView, page, perPage, searchQuery, statusFilter, alert]);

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
      const resp = await fetchDataById(row.ID_MITRA_PKL);
      setSelectedRow(resp?.data || row);
      setShowDetail(true);
    } catch (e) {
      alert.error(e?.response?.data?.message || "Gagal mengambil detail.");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSort = (key, direction) => {
    setSortConfig({ key, direction });
  };

  const getSortValue = useCallback((item, key) => {
    const valueMap = {
      namaMitra: item.namaMitra,
      alamatMitra: item.alamatMitra,
      noTelpMitra: item.noTelpMitra,
      kuotaMitra: isNaN(item.kuotaMitra) ? 0 : Number(item.kuotaMitra),
      statusMitra: item.statusMitra,
    };
    return valueMap[key] ?? "";
  }, []);

  const tableRows = useMemo(() => {
    return rows.map((row, index) => ({
      row_number: (page - 1) * perPage + index + 1,
      id: row.ID_MITRA_PKL,
      namaMitra: row.NAMA_MITRA_PKL || "-",
      alamatMitra: row.ALAMAT_MITRA_PKL || "-",
      noTelpMitra: row.NO_TELP_MITRA_PKL || "-",
      statusMitra: row.STATUS_MITRA_PKL || "-",
      kuotaMitra: getKuota(row),
      noMouMitra: row.NO_MOU_PKL || "-",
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
    { key: "namaMitra", label: "Nama Mitra", sortable: true },
    { key: "alamatMitra", label: "Alamat Mitra", sortable: true },
    { key: "noTelpMitra", label: "Nomor Telepon", sortable: true },
    { key: "kuotaMitra", label: "Kuota", sortable: true },
    {
      key: "statusMitra",
      label: "Status",
      align: "center",
      sortable: true,
      render: (val) => {
        let badgeClass = "bg-secondary";
        if (val === "Aktif") badgeClass = "bg-success";
        else if (val === "Pengajuan") badgeClass = "bg-warning text-dark";
        return <span className={`badge ${badgeClass}`}>{val}</span>;
      }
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
      )
    }
  ];

  return (
    <div className="p-0">
      <DataTable
        title={title || "Semua Perusahaan"}
        columns={tableColumns}
        data={sortedTableRows}
        loading={loading}
        emptyText="Data mitra tidak tersedia."
        searchActions={
          <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end">
            <SearchInput
              placeholder="Cari Mitra..."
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
            <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
            <FormSelect
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              placeholder="Status Perusahaan"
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

      {showDetail && selectedRow && (
        <Modal isOpen={showDetail} onClose={() => setShowDetail(false)} title="Detail Mitra">
          <div className="table-responsive">
            <table className="table table-striped table-sm">
              <tbody>
                <tr>
                  <th style={{ width: "35%" }} className="text-start">No. MOU</th>
                  <td className="text-start">{selectedRow.NO_MOU_PKL || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Nama</th>
                  <td className="text-start">{selectedRow.NAMA_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">No. Telp</th>
                  <td className="text-start">{selectedRow.NO_TELP_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Kuota</th>
                  <td className="text-start">{getKuota(selectedRow)}</td>
                </tr>
                <tr>
                  <th className="text-start">Alamat</th>
                  <td className="text-start">{selectedRow.ALAMAT_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Status</th>
                  <td className="text-start">
                    <span className={`badge ${selectedRow.STATUS_MITRA_PKL === 'Aktif' ? 'bg-success' : selectedRow.STATUS_MITRA_PKL === 'Pengajuan' ? 'bg-warning text-dark' : 'bg-secondary'}`}>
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
    </div>
  );
}
