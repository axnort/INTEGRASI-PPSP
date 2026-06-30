import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { useAlert } from "../../hooks/useAlert.js";
import { useAuth } from "../../context/AuthContext.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Button from "../../components/ui/Button.jsx";
import { ButtonAdd } from "../../components/ui/Buttons.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import ActionMenu from "../../components/ActionMenu.jsx";
import {
  deleteKelas,
  fetchKelas,
  fetchSiswaKelasFormOptions,
  searchKelas,
  searchSiswaKelas,
} from "../../api/kurikulum/apiKelas.js";

const normalizeMenuNames = (menus) =>
  Array.isArray(menus) ? menus.map((menu) => menu?.nama_menu).filter(Boolean) : [];

const normalizeErrorMessage = (error, fallback) =>
  error?.data?.message || error?.response?.data?.message || error?.message || fallback;

const renderStudentRows = (students = []) => {
  if (students.length === 0) {
    return (
      <tr>
        <td colSpan="4" className="text-center py-3 text-muted">
          Tidak ada siswa pada kelas ini.
        </td>
      </tr>
    );
  }

  return students.map((item, index) => (
    <tr key={item.ID_SISWA_KELAS || `${item.ID_SISWA_TETAP}-${index}`}>
      <td className="text-center align-middle">{index + 1}</td>
      <td className="align-middle">{item.siswa?.NAMA_SISWA_TETAP || "-"}</td>
      <td className="text-center align-middle">{item.siswa?.NISN_SISWA || "-"}</td>
      <td className="text-center align-middle">{item.tahunAjaran?.TA || item.tahun_ajaran?.TA || "-"}</td>
    </tr>
  ));
};

export default function KelolaKelasPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const alert = useAlert();

  const userMenus = useMemo(() => normalizeMenuNames(user?.menus), [user]);
  const canView = userMenus.includes("kelas_read");
  const canCreate = userMenus.includes("kelas_create");
  const canEdit = userMenus.includes("kelas_update");
  const canDelete = userMenus.includes("kelas_delete");

  const [filterInput, setFilterInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [data, setData] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(false);

  const [activeTaCode, setActiveTaCode] = useState("");

  const [selectedRow, setSelectedRow] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailStudents, setDetailStudents] = useState([]);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  const loadMasterOptions = useCallback(async () => {
    try {
      const [formOptionsResult] = await Promise.allSettled([
        fetchSiswaKelasFormOptions(),
      ]);

      if (formOptionsResult.status === "fulfilled") {
        setActiveTaCode(String(formOptionsResult.value?.tahun_ajaran?.KODE_TA || ""));
      } else {
        setActiveTaCode("");
      }
    } catch {
      setActiveTaCode("");
    }
  }, []);

  const loadData = useCallback(async () => {
    if (!canView) {
      alert.error("Akses ditolak untuk memuat data kelas.");
      return;
    }

    setLoading(true);
    try {
      const params = { page, per_page: perPage };
      const response = searchQuery.trim()
        ? await searchKelas(searchQuery.trim(), params)
        : await fetchKelas(params);
      setData(response || { data: [], meta: null });
    } catch (error) {
      alert.error(normalizeErrorMessage(error, "Gagal mengambil data kelas."));
      setData({ data: [], meta: null });
    } finally {
      setLoading(false);
    }
  }, [alert, canView, page, perPage, searchQuery]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadMasterOptions();
      loadData();
    });
  }, [loadData, loadMasterOptions]);

  const rows = useMemo(() => (Array.isArray(data?.data) ? data.data : []), [data]);
  const meta = data?.meta || null;

  const getSortValue = useCallback((item, key) => {
    const valueMap = {
      kodeKelas: item.kodeKelas,
      programKeahlian: item.programKeahlian,
      kuota: item.kuota,
      jumlahSiswa: item.jumlahSiswa,
      waliKelas: item.waliKelas,
    };
    return valueMap[key] ?? "";
  }, []);

  const tableRows = useMemo(() => {
    return rows.map((row, index) => ({
      row_number: (page - 1) * perPage + index + 1,
      id: row.ID_KELAS ?? index,
      kodeKelas: row.KODE_KELAS || "-",
      programKeahlian: row.programKeahlian?.NAMA_PROG_KEAHLIAN || row.program_keahlian?.NAMA_PROG_KEAHLIAN || "-",
      kuota: Number(row.KUOTA_KELAS || 0),
      jumlahSiswa: Number(row.jumlah_siswa || 0),
      waliKelas: row.waliKelas?.NAMA_KARYAWAN || row.wali_kelas?.NAMA_KARYAWAN || "-",
      raw: row,
    }));
  }, [page, perPage, rows]);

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
  }, [getSortValue, sortConfig, tableRows]);

  const handleSort = (key, direction) => {
    setSortConfig({ key, direction });
  };

  const openDetail = async (row) => {
    setSelectedRow(row);
    setShowDetail(true);
    setDetailLoading(true);
    setDetailStudents([]);

    try {
      const result = await searchSiswaKelas("", {
        page: 1,
        per_page: 100,
        ID_KELAS: row.ID_KELAS,
        ...(activeTaCode ? { KODE_TA: activeTaCode } : {}),
      });
      setDetailStudents(Array.isArray(result?.data) ? result.data : []);
    } catch (error) {
      alert.error(normalizeErrorMessage(error, "Gagal memuat daftar siswa kelas."));
    } finally {
      setDetailLoading(false);
    }
  };

  const openEdit = (row) => {
    navigate(`/kurikulum/kelas/edit/${row.ID_KELAS}`);
  };

  const openDelete = (row) => {
    setSelectedRow(row);
    setShowDelete(true);
  };

  const handleDelete = async () => {
    if (!selectedRow?.ID_KELAS) return;

    setDeleteLoading(true);
    try {
      await deleteKelas(selectedRow.ID_KELAS);
      alert.success("Data kelas berhasil dihapus.");
      setShowDelete(false);
      setSelectedRow(null);
      loadMasterOptions();
      loadData();
    } catch (error) {
      alert.error(normalizeErrorMessage(error, "Gagal menghapus data kelas."));
    } finally {
      setDeleteLoading(false);
    }
  };

  const tableColumns = [
    { key: "row_number", label: "#", align: "center", sortable: true },
    { key: "kodeKelas", label: "Kode Kelas", sortable: true },
    { key: "programKeahlian", label: "Program Keahlian", sortable: true },
    { key: "kuota", label: "Kuota", align: "center", sortable: true },
    { key: "jumlahSiswa", label: "Jumlah Siswa", align: "center", sortable: true },
    { key: "waliKelas", label: "Wali Kelas", sortable: true },
    {
      key: "aksi",
      label: "Aksi",
      align: "center",
      render: (_, row) => (
        <div onClick={(event) => event.stopPropagation()}>
          <ActionMenu
            actions={[
              {
                label: "Detail",
                onClick: () => openDetail(row.raw),
                color: "var(--brand-primary-500)",
              },
              {
                label: "Ubah",
                show: canEdit,
                onClick: () => openEdit(row.raw),
                color: "var(--brand-secondary-500)",
              },
              {
                label: "Hapus",
                show: canDelete,
                onClick: () => openDelete(row.raw),
                color: "var(--color-error)",
              },
            ].filter((action) => action.show !== false)}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="p-3">
      <DataTable
        title="Mengelola Kelas"
        columns={tableColumns}
        data={sortedTableRows}
        loading={loading}
        emptyText="Data kelas tidak tersedia."
        searchActions={
          <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end w-100">
            <SearchInput
              placeholder="Cari kelas..."
              value={filterInput}
              onChange={(value) => {
                setFilterInput(value);
                if (value === "") {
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
              label="Tambah Kelas"
              onClick={() => navigate("/kurikulum/kelas/tambah")}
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

      <Modal
        isOpen={showDetail}
        onClose={() => setShowDetail(false)}
        title="Detail Kelas"
        size="lg"
      >
        <div className="table-responsive mb-4">
          <table className="table table-striped table-sm mb-0">
            <tbody>
              <tr>
                <th style={{ width: "30%" }}>Kode Kelas</th>
                <td>{selectedRow?.KODE_KELAS || "-"}</td>
              </tr>
              <tr>
                <th>Program Keahlian</th>
                <td>{selectedRow?.programKeahlian?.NAMA_PROG_KEAHLIAN || selectedRow?.program_keahlian?.NAMA_PROG_KEAHLIAN || selectedRow?.ID_PROG_KEAHLIAN || "-"}</td>
              </tr>
              <tr>
                <th>Kuota</th>
                <td>{selectedRow?.KUOTA_KELAS || 0}</td>
              </tr>
              <tr>
                <th>Jumlah Siswa</th>
                <td>{selectedRow?.jumlah_siswa || 0}</td>
              </tr>
              <tr>
                <th>Wali Kelas</th>
                <td>{selectedRow?.waliKelas?.NAMA_KARYAWAN || selectedRow?.wali_kelas?.NAMA_KARYAWAN || "-"}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div>
          <h6 className="mb-2 fw-semibold">Daftar Siswa Kelas</h6>
          {detailLoading ? (
            <p className="text-center text-muted py-3 mb-0">Memuat data siswa...</p>
          ) : (
            <div className="table-responsive border rounded">
              <table className="table table-striped table-hover table-sm mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="text-center" style={{ width: "50px" }}>No</th>
                    <th>Nama Siswa</th>
                    <th className="text-center">NISN</th>
                    <th className="text-center">Tahun Ajaran</th>
                  </tr>
                </thead>
                <tbody>{renderStudentRows(detailStudents)}</tbody>
              </table>
            </div>
          )}
        </div>

        <div className="d-flex justify-content-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setShowDetail(false)}>
            Tutup
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        show={showDelete}
        onClose={() => setShowDelete(false)}
        onConfirm={handleDelete}
        title="Konfirmasi Hapus"
        message={`Apakah Anda yakin ingin menghapus kelas "${selectedRow?.KODE_KELAS || ""}"?`}
        confirmText={deleteLoading ? "Menghapus..." : "Hapus"}
      />
    </div>
  );
}
