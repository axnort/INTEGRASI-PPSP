import { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router";
import { useAlert } from "../../../hooks/useAlert.js";
import { useAuth } from "../../../context/AuthContext.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import Button from "../../../components/ui/Button.jsx";
import { ButtonAdd } from "../../../components/ui/Buttons.jsx";
import ActionMenu from "../../../components/ActionMenu.jsx";
import ConfirmDialog from "../../../components/ui/ConfirmDialog.jsx";
import {
  fetchPembimbing,
  searchPembimbing,
  deletePembimbing,
  fetchSiswaByGuru,
} from "../../../api/kurikulum/apiGuruPembimbing.js";
import { fetchPKLSiswa } from "../../../api/kurikulum/apiPKLSiswa.js";

const GUIDED_PKL_SISWA_STATUSES = [
  "Aktif",
  "Pengumpulan Laporan",
  "Laporan Menunggu Validasi",
  "Laporan Menunggu Verifikasi",
  "Laporan Terverifikasi",
  "Laporan Direvisi",
].join(",");

const getStatusPKL = (row) =>
  row?.STATUS_PKL_SISWA ||
  row?.statusPKL ||
  row?.raw?.STATUS_PKL_SISWA ||
  "-";

export default function PlotGuruPembimbingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const alert = useAlert();

  const userMenus = useMemo(
    () => (user && Array.isArray(user.menus) ? user.menus.map((menu) => menu?.nama_menu).filter(Boolean) : []),
    [user],
  );

  const canView = userMenus.includes("pembimbing_read");
  const canCreate = userMenus.includes("pembimbing_create");
  const canDelete = userMenus.includes("pembimbing_delete");

  const [filterInput, setFilterInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [data, setData] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(false);

  const [jumlahSiswaMap, setJumlahSiswaMap] = useState({});
  const [showDetail, setShowDetail] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);
  const [detailSiswa, setDetailSiswa] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  const loadPKLSiswa = useCallback(async () => {
    try {
      const params = {
        per_page: 9999,
        STATUS_PKL_SISWA: GUIDED_PKL_SISWA_STATUSES,
      };

      const res = await fetchPKLSiswa(params);
      const dataList = Array.isArray(res?.data) ? res.data : [];

      const map = dataList.reduce((acc, item) => {
        const nip = item.NIP_KARYAWAN;
        if (!nip) return acc;

        acc[nip] = (acc[nip] || 0) + 1;
        return acc;
      }, {});

      setJumlahSiswaMap(map);
    } catch (err) {
      console.error("Gagal fetch PKL siswa", err);
    }
  }, []);

  const loadData = useCallback(async () => {
    if (!canView) {
      alert.error("Akses ditolak untuk memuat data Guru Pembimbing.");
      return;
    }

    setLoading(true);
    try {
      const params = {
        page,
        per_page: perPage,
      };

      const response = searchQuery.trim()
        ? await searchPembimbing(searchQuery.trim(), params)
        : await fetchPembimbing(params);
      setData(response || { data: [], meta: null });
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal mengambil data Guru Pembimbing.");
    } finally {
      setLoading(false);
    }
  }, [canView, page, perPage, searchQuery, alert]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadPKLSiswa();
      loadData();
    });
  }, [loadPKLSiswa, loadData]);

  const rows = useMemo(() => (Array.isArray(data?.data) ? data.data : []), [data]);
  const meta = data?.meta || null;

  const openDetail = async (row) => {
    setSelectedRow(row);
    setDetailSiswa([]);
    setShowDetail(true);
    setDetailLoading(true);
    try {
      const nip = row.karyawan?.NIP_KARYAWAN;
      if (nip) {
        const res = await fetchSiswaByGuru(nip, {
          STATUS_PKL_SISWA: GUIDED_PKL_SISWA_STATUSES,
        });
        setDetailSiswa(Array.isArray(res?.data) ? res.data : []);
      }
    } catch (err) {
      alert.error("Gagal memuat data siswa bimbingan");
      console.error(err);
    } finally {
      setDetailLoading(false);
    }
  };

  const openDelete = (row) => {
    setSelectedRow(row);
    setShowDelete(true);
  };

  const openEdit = (row) => {
    const nip = row.karyawan.NIP_KARYAWAN;
    navigate(`/kurikulum/plot-guru-pembimbing/edit/${nip}`);
  };

  const handleDelete = async () => {
    if (!selectedRow?.karyawan?.NIP_KARYAWAN) return;
    setDeleteLoading(true);
    try {
      await deletePembimbing(selectedRow.karyawan.NIP_KARYAWAN);
      alert.success("Data Guru Pembimbing berhasil dihapus.");
      setShowDelete(false);
      setSelectedRow(null);
      loadData();
    } catch (err) {
      alert.error(err?.response?.data?.message || "Gagal menghapus data Guru Pembimbing.");
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleSort = (key, direction) => {
    setSortConfig({ key, direction });
  };

  const getSortValue = useCallback((item, key) => {
    const valueMap = {
      namaGuru: item.namaGuru,
      nipGuru: item.nipGuru,
      noTelp: item.noTelp,
      jumlahSiswa: item.jumlahSiswa,
    };
    return valueMap[key] ?? "";
  }, []);

  const tableRows = useMemo(() => {
    return rows.map((row, index) => {
      const nip = row.karyawan?.NIP_KARYAWAN;
      return {
        row_number: (page - 1) * perPage + index + 1,
        id: row.ID_TR_JABATAN ?? index,
        namaGuru: row.karyawan?.NAMA_KARYAWAN || "-",
        nipGuru: nip || "-",
        noTelp: row.karyawan?.NO_HP_KARYAWAN || "-",
        jumlahSiswa: jumlahSiswaMap[nip] || 0,
        raw: row,
      };
    });
  }, [rows, page, perPage, jumlahSiswaMap]);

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
    { key: "namaGuru", label: "Nama Guru", sortable: true },
    { key: "nipGuru", label: "NIP", align: "center", sortable: true },
    { key: "noTelp", label: "Nomor Telepon", align: "center", sortable: true },
    { key: "jumlahSiswa", label: "Jumlah Siswa", align: "center", sortable: true },
    {
      key: "aksi",
      label: "Aksi",
      align: "center",
      render: (_, row) => (
        <div onClick={(e) => e.stopPropagation()}>
          <ActionMenu
            actions={[
              {
                label: "Detail",
                onClick: () => openDetail(row.raw),
                color: "var(--brand-primary-500)",
              },
              {
                label: "Edit",
                onClick: () => openEdit(row.raw),
                color: "var(--brand-primary-500)",
              },
              {
                label: "Hapus",
                show: canDelete,
                onClick: () => openDelete(row.raw),
                color: "var(--color-error)",
              },
            ]}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="p-3">
      <DataTable
        title="Mengelola Guru Pembimbing"
        columns={tableColumns}
        data={sortedTableRows}
        loading={loading}
        emptyText="Data Guru tidak tersedia."
        searchActions={
          <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end w-100">
            <SearchInput
              placeholder="Cari Guru..."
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
          canCreate ? (
            <ButtonAdd
              label="Tambah Plot"
              onClick={() => navigate("/kurikulum/plot-guru-pembimbing/tambah")}
            />
          ) : null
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
        <Modal
          isOpen={showDetail}
          onClose={() => setShowDetail(false)}
          title="Detail Guru Pembimbing"
          size="lg"
        >
          <div className="table-responsive mb-4 text-start">
            <table className="table table-striped table-sm">
              <tbody>
                <tr>
                  <th style={{ width: "30%" }}>Nama Guru</th>
                  <td>{selectedRow.karyawan?.NAMA_KARYAWAN || "-"}</td>
                </tr>
                <tr>
                  <th>NIP</th>
                  <td>{selectedRow.karyawan?.NIP_KARYAWAN || "-"}</td>
                </tr>
                <tr>
                  <th>Jabatan Fungsional</th>
                  <td>{selectedRow.karyawan?.JABATAN_FUNGSIONAL || "-"}</td>
                </tr>
                <tr>
                  <th>No. HP</th>
                  <td>{selectedRow.karyawan?.NO_HP_KARYAWAN || "-"}</td>
                </tr>
                <tr>
                  <th>Prodi</th>
                  <td>{selectedRow.karyawan?.PRODI_KARYAWAN || "-"}</td>
                </tr>
                <tr>
                  <th>Alamat</th>
                  <td>{selectedRow.karyawan?.ALAMAT_KARYAWAN || "-"}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="text-start">
            <h6 className="mb-2 font-semibold text-slate-800">
              Daftar Siswa Bimbingan
            </h6>
            {detailLoading ? (
              <p className="text-center text-muted py-3">Memuat data siswa...</p>
            ) : detailSiswa.length === 0 ? (
              <p className="text-center text-muted py-3">Tidak ada siswa bimbingan.</p>
            ) : (
              <div className="table-responsive border rounded">
                <table className="table table-striped table-hover table-sm mb-0">
                  <thead className="table-light">
                    <tr>
                      <th className="text-center" style={{ width: "50px" }}>No</th>
                      <th className="text-start">Nama Siswa</th>
                      <th className="text-center">NISN</th>
                      <th className="text-start">Perusahaan PKL</th>
                      <th className="text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detailSiswa.map((item, idx) => (
                      <tr key={item.ID_PKL_SISWA ?? idx}>
                        <td className="text-center align-middle">{idx + 1}</td>
                        <td className="align-middle text-start">{item.siswa?.NAMA_SISWA_TETAP || "-"}</td>
                        <td className="text-center align-middle text-muted">{item.siswa?.NISN_SISWA || "-"}</td>
                        <td className="align-middle text-start">{item.mitra_pkl?.NAMA_MITRA_PKL || "-"}</td>
                        <td className="text-center align-middle">
                          <span
                            className={`badge ${
                              getStatusPKL(item) === "Aktif"
                                ? "bg-success"
                                : getStatusPKL(item)?.includes("Terverifikasi")
                                ? "bg-primary"
                                : "bg-warning text-dark"
                            }`}
                          >
                            {getStatusPKL(item)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <div className="d-flex justify-content-end gap-2 mt-4">
            <Button variant="secondary" onClick={() => setShowDetail(false)}>
              Tutup
            </Button>
          </div>
        </Modal>
      )}

      <ConfirmDialog
        show={showDelete}
        onClose={() => setShowDelete(false)}
        onConfirm={handleDelete}
        title="Konfirmasi Hapus"
        message={`Apakah Anda yakin ingin menghapus data Guru Pembimbing "${
          selectedRow?.karyawan?.NAMA_KARYAWAN || ""
        }"?`}
        confirmText={deleteLoading ? "Menghapus..." : "Hapus"}
      />
    </div>
  );
}
