import { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router";
import { useAlert } from "../../../hooks/useAlert.js";
import DataTable from "../../../components/ui/DataTable.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import PlotGuruForm from "../../../components/kurikulum/plotguru/PlotGuruForm.jsx";
import ConfirmDialog from "../../../components/ui/ConfirmDialog.jsx";
import {
  addSiswaPKL,
  deleteSiswaPKL,
  fetchSiswaByGuru,
  fetchKaryawanById,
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

export default function EditGuruPembimbingPage() {
  const { nip } = useParams();
  const navigate = useNavigate();
  const alert = useAlert();

  // Guru details
  const [guruDetails, setGuruDetails] = useState(null);

  // PKL Siswa
  const [pklSiswaAll, setPklSiswaAll] = useState([]); // all unassigned from API
  const [initialStudents, setInitialStudents] = useState([]); // original students assigned
  const [selectedStudents, setSelectedStudents] = useState([]); // currently picked

  // UI
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [filterInput, setFilterInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      // 1. Get guru info
      const guruRes = await fetchKaryawanById(nip);
      setGuruDetails(guruRes?.data || null);

      // 2. Get students assigned to this guru currently
      const assignedRes = await fetchSiswaByGuru(nip, {
        STATUS_PKL_SISWA: GUIDED_PKL_SISWA_STATUSES,
      });
      const assignedData = Array.isArray(assignedRes?.data) ? assignedRes.data : [];
      setInitialStudents(assignedData);
      setSelectedStudents(assignedData);

      // 3. Get all unassigned students
      const unassignedRes = await fetchPKLSiswa({
        per_page: 9999,
        STATUS_PKL_SISWA: GUIDED_PKL_SISWA_STATUSES,
      });
      const allUnassigned = Array.isArray(unassignedRes?.data) ? unassignedRes.data : [];
      setPklSiswaAll(allUnassigned.filter((item) => !item.NIP_KARYAWAN));
    } catch {
      alert.error("Gagal memuat data pembimbing");
    } finally {
      setLoading(false);
    }
  }, [nip, alert]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadData();
    });
  }, [loadData]);

  const handleAddStudent = (student) => {
    if (selectedStudents.find((s) => s.ID_PKL_SISWA === student.ID_PKL_SISWA)) return;
    setSelectedStudents((prev) => [...prev, student]);
  };

  const handleRemoveStudent = (id) => {
    setSelectedStudents((prev) => prev.filter((s) => s.ID_PKL_SISWA !== id));
  };

  const handleSimpan = () => {
    setShowConfirm(true);
  };

  const executeSimpan = async () => {
    setSubmitLoading(true);
    try {
      const initialIds = new Set(initialStudents.map((s) => s.ID_PKL_SISWA));
      const selectedIds = new Set(selectedStudents.map((s) => s.ID_PKL_SISWA));

      const addedStudents = selectedStudents.filter((s) => !initialIds.has(s.ID_PKL_SISWA));
      const removedStudents = initialStudents.filter((s) => !selectedIds.has(s.ID_PKL_SISWA));

      // Execute additions
      for (const student of addedStudents) {
        await addSiswaPKL({
          ID_SISWA_TETAP: student.ID_SISWA_TETAP || student.siswa?.ID_SISWA_TETAP,
          ID_MITRA_PKL: student.ID_MITRA_PKL || student.mitra_pkl?.ID_MITRA_PKL,
          NIP_KARYAWAN: nip,
          TGL_MULAI_PKL_SISWA: student.TGL_MULAI_PKL_SISWA || null,
          TGL_SELESAI_PKL_SISWA: student.TGL_SELESAI_PKL_SISWA || null,
        });
      }

      // Execute removals
      for (const student of removedStudents) {
        await deleteSiswaPKL(student.ID_PKL_SISWA);
      }

      alert.success("Siswa bimbingan berhasil diperbarui!");
      setTimeout(() => navigate("/kurikulum/plot-guru-pembimbing"), 1200);
    } catch (err) {
      alert.error(err?.response?.data?.message || "Gagal memperbarui siswa bimbingan.");
    } finally {
      setSubmitLoading(false);
      setShowConfirm(false);
    }
  };

  // Table row calculations
  const filteredRows = useMemo(() => {
    // Combine natively unassigned students with this guru's initially assigned students
    let list = [...pklSiswaAll, ...initialStudents];
    if (searchQuery.trim()) {
      const kw = searchQuery.toLowerCase();
      list = list.filter(
        (item) =>
          item.siswa?.NAMA_SISWA_TETAP?.toLowerCase().includes(kw) ||
          item.siswa?.NISN_SISWA?.toLowerCase().includes(kw) ||
          item.mitra_pkl?.NAMA_MITRA_PKL?.toLowerCase().includes(kw)
      );
    }
    return list;
  }, [pklSiswaAll, initialStudents, searchQuery]);

  const handleSort = (key, direction) => {
    setSortConfig({ key, direction });
  };

  const getSortValue = useCallback((item, key) => {
    const valueMap = {
      namaSiswa: item.namaSiswa,
      nisn: item.nisn,
      perusahaan: item.perusahaan,
      statusPKL: item.statusPKL,
    };
    return valueMap[key] ?? "";
  }, []);

  const tableRows = useMemo(() => {
    return filteredRows.map((item, idx) => ({
      row_number: idx + 1,
      id: item.ID_PKL_SISWA ?? idx,
      namaSiswa: item.siswa?.NAMA_SISWA_TETAP || "-",
      nisn: item.siswa?.NISN_SISWA || "-",
      perusahaan: item.mitra_pkl?.NAMA_MITRA_PKL || "-",
      statusPKL: getStatusPKL(item),
      raw: item,
    }));
  }, [filteredRows]);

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

  // Paginated Rows
  const paginatedRows = useMemo(() => {
    const start = (page - 1) * perPage;
    return sortedTableRows.slice(start, start + perPage);
  }, [sortedTableRows, page, perPage]);

  const meta = useMemo(() => {
    return {
      current_page: page,
      per_page: perPage,
      last_page: Math.max(1, Math.ceil(sortedTableRows.length / perPage)),
      total: sortedTableRows.length,
    };
  }, [sortedTableRows, page, perPage]);

  const tableColumns = [
    { key: "row_number", label: "#", align: "center", sortable: true },
    { key: "namaSiswa", label: "Nama Siswa", sortable: true },
    { key: "nisn", label: "NISN", align: "center", sortable: true },
    { key: "perusahaan", label: "Perusahaan PKL", sortable: true },
    {
      key: "statusPKL",
      label: "Status",
      align: "center",
      sortable: true,
      render: (val) => {
        let badgeClass = "bg-secondary";
        if (val === "Aktif") badgeClass = "bg-success";
        else if (val?.includes("Terverifikasi")) badgeClass = "bg-primary";
        else badgeClass = "bg-warning text-dark";
        return <span className={`badge ${badgeClass}`}>{val}</span>;
      },
    },
    {
      key: "aksi",
      label: "Aksi",
      align: "center",
      render: (_, row) => {
        const isSelected = selectedStudents.some((s) => s.ID_PKL_SISWA === row.raw.ID_PKL_SISWA);
        return isSelected ? (
          <button
            type="button"
            onClick={() => handleRemoveStudent(row.raw.ID_PKL_SISWA)}
            className="btn btn-danger btn-sm"
          >
            Hapus
          </button>
        ) : (
          <button
            type="button"
            onClick={() => handleAddStudent(row.raw)}
            className="btn btn-primary btn-sm"
          >
            Tambah Siswa
          </button>
        );
      },
    },
  ];

  return (
    <div className="p-3">
      <PlotGuruForm
        isEdit={true}
        guruName={guruDetails?.NAMA_KARYAWAN || guruDetails?.nama_karyawan || ""}
        nip={nip}
        selectedStudents={selectedStudents}
        onRemoveStudent={handleRemoveStudent}
        onSave={handleSimpan}
        onCancel={() => navigate("/kurikulum/plot-guru-pembimbing")}
        submitLoading={submitLoading}
        loading={loading}
      >
        <DataTable
          title="List Siswa yang Dapat Didistribusikan"
          columns={tableColumns}
          data={paginatedRows}
          loading={loading}
          emptyText="Tidak ada data siswa."
          searchActions={
            <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end w-100">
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
      </PlotGuruForm>

      <ConfirmDialog
        show={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={executeSimpan}
        title="Konfirmasi Simpan"
        message="Apakah Anda yakin ingin menyimpan perubahan pembagian guru pembimbing ini?"
        confirmText={submitLoading ? "Menyimpan..." : "Simpan"}
        variant="primary"
      />
    </div>
  );
}
