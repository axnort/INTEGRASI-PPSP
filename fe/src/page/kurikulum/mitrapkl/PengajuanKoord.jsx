import { useEffect, useMemo, useState, useCallback } from "react";
import { useAlert } from "../../../hooks/useAlert.js";
import { useAuth } from "../../../context/AuthContext.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import Button from "../../../components/ui/Button.jsx";
import ActionMenu from "../../../components/ActionMenu.jsx";
import { 
  fetchMitra, 
  searchMitra, 
  fetchDataById, 
  verifyMitra 
} from "../../../api/kurikulum/apiMitraPKL.js";

const getKuota = (row) => row?.KUOTA_PKL ?? "-";

export default function PengajuanKoord({ onTotalChange, title }) {
  const alert = useAlert();
  const { user } = useAuth();

  const userMenus = useMemo(
    () => (user && Array.isArray(user.menus) ? user.menus.map((menu) => menu?.nama_menu).filter(Boolean) : []),
    [user],
  );

  const canView = userMenus.includes("mitra_pkl_read");
  const canVerify = userMenus.includes("mitra_pkl_update");

  const [filterInput, setFilterInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showDetail, setShowDetail] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [verifyForm, setVerifyForm] = useState({ KUOTA_PKL: "" });
  const [verifyErrors, setVerifyErrors] = useState({});
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [data, setData] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = useCallback(async () => {
    if (!canView) {
      alert.error("Akses ditolak untuk memuat data pengajuan mitra.");
      return;
    }

    setLoading(true);
    try {
      const params = {
        page,
        per_page: perPage,
        STATUS_MITRA_PKL: "Pengajuan",
      };

      const response = searchQuery.trim()
        ? await searchMitra(searchQuery.trim(), params)
        : await fetchMitra(params);
      
      setData(response || { data: [], meta: null });
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal mengambil data pengajuan mitra.");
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

  const openConfirm = (row) => {
    setSelectedRow(row); 
    setVerifyForm({ KUOTA_PKL: row.KUOTA_PKL ?? "" });
    setVerifyErrors({});
    setShowConfirm(true); 
  };

  const openDetail = async (row) => {
    setActionLoading(true);
    try {
      const resp = await fetchDataById(row.ID_MITRA_PKL);
      setSelectedRow(resp?.data || row);
      setShowDetail(true);
    } catch (e) {
      alert.error(e?.response?.data?.message || "Gagal mengambil detail.");
    } finally {
      setActionLoading(false);
    }
  };

  const updateVerifyField = (field, value) => {
    setVerifyForm((prev) => ({ ...prev, [field]: value }));
    if (verifyErrors[field]) {
      setVerifyErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleVerify = async () => {
    if (!selectedRow) return;

    if (verifyForm.KUOTA_PKL === "" || verifyForm.KUOTA_PKL === undefined || verifyForm.KUOTA_PKL === null) {
      setVerifyErrors({ KUOTA_PKL: "Kuota PKL wajib diisi untuk persetujuan." });
      alert.warning("Terdapat kesalahan form, silakan periksa kembali.");
      return;
    } else if (isNaN(verifyForm.KUOTA_PKL) || Number(verifyForm.KUOTA_PKL) <= 0) {
      setVerifyErrors({ KUOTA_PKL: "Kuota PKL harus berupa angka positif." });
      alert.warning("Terdapat kesalahan form, silakan periksa kembali.");
      return;
    }

    setActionLoading(true);
    try {
      await verifyMitra(selectedRow.ID_MITRA_PKL, {
        STATUS_MITRA_PKL: "Aktif",
        KUOTA_PKL: Number(verifyForm.KUOTA_PKL)
      });
      setShowConfirm(false);
      alert.success("Data mitra PKL berhasil diaktifkan.");
      loadData();
    } catch (err) {
      alert.error(err?.response?.data?.message || "Gagal mengaktifkan data mitra.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedRow) return;

    setActionLoading(true);
    try {
      await verifyMitra(selectedRow.ID_MITRA_PKL, {
        STATUS_MITRA_PKL: "Tidak Relevan"
      });
      setShowConfirm(false);
      alert.success("Data mitra PKL diubah menjadi Tidak Relevan.");
      loadData();
    } catch (err) {
      alert.error(err?.response?.data?.message || "Gagal memperbarui status pengajuan.");
    } finally {
      setActionLoading(false);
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
      key: "aksi",
      label: "Aksi",
      align: "center",
      render: (_, row) => (
        <div onClick={(e) => e.stopPropagation()}>
          <ActionMenu actions={[
            { label: "Detail", onClick: () => openDetail(row.raw), color: "var(--brand-primary-500)" },
            ...(canVerify ? [{ label: "Validasi", onClick: () => openConfirm(row.raw), color: "var(--brand-secondary-500)" }] : [])
          ]} />
        </div>
      )
    },
  ];

  return (
    <div className="p-0">
      <DataTable
        title={title || "Kelola Pengajuan Mitra"}
        columns={tableColumns}
        data={sortedTableRows}
        loading={loading}
        emptyText="Data pengajuan mitra tidak tersedia."
        searchActions={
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

      {showConfirm && selectedRow && (
        <Modal
          isOpen={showConfirm}
          onClose={() => setShowConfirm(false)}
          title="Verifikasi Pengajuan Mitra PKL"
          footer={
            <div className="d-flex justify-content-between gap-2 w-100">
              <Button variant="outline" onClick={() => setShowConfirm(false)} disabled={actionLoading}>
                Batal
              </Button>
              <div className="d-flex gap-2">
                <Button variant="danger" onClick={handleReject} disabled={actionLoading}>
                  {actionLoading ? "Memproses..." : "Tolak (Tidak Relevan)"}
                </Button>
                <Button type="button" onClick={handleVerify} disabled={actionLoading}>
                  {actionLoading ? "Memproses..." : "Setujui (Aktif)"}
                </Button>
              </div>
            </div>
          }
        >
          <p className="mb-3 text-start">Apakah anda ingin memverifikasi pengajuan mitra <strong>{selectedRow.NAMA_MITRA_PKL}</strong>?</p>
          
          <div className="table-responsive mb-4">
            <table className="table table-sm table-bordered">
              <tbody>
                <tr>
                  <th style={{ width: "35%" }} className="text-start bg-light">Nama Mitra</th>
                  <td className="text-start">{selectedRow.NAMA_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start bg-light">Alamat</th>
                  <td className="text-start">{selectedRow.ALAMAT_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start bg-light">No. Telp</th>
                  <td className="text-start">{selectedRow.NO_TELP_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start bg-light">Kuota</th>
                  <td className="text-start">{getKuota(selectedRow)}</td>
                </tr>
                <tr>
                  <th className="text-start bg-light">Status</th>
                  <td className="text-start">{selectedRow.STATUS_MITRA_PKL || "-"}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mb-3">
            <FormInput
              label="Kuota PKL (Wajib diisi jika validasi setuju)"
              type="number"
              required
              placeholder="Contoh: 5"
              value={verifyForm.KUOTA_PKL}
              onChange={(e) => updateVerifyField("KUOTA_PKL", e.target.value)}
              error={verifyErrors.KUOTA_PKL}
            />
          </div>
        </Modal>
      )}
    </div>
  );
}
