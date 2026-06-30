import { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router";
import { useAlert } from "../../../hooks/useAlert.js";
import DataTable from "../../../components/ui/DataTable.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import PlotGuruForm from "../../../components/kurikulum/plotguru/PlotGuruForm.jsx";
import ConfirmDialog from "../../../components/ui/ConfirmDialog.jsx";
import {
  addPembimbing,
  addSiswaPKL,
  fetchKaryawan,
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

function normalizeRoleValue(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

function hasBlockedRole(karyawan) {
  const roleCandidates = [
    karyawan?.role,
    karyawan?.ROLE,
    karyawan?.JABATAN_FUNGSIONAL,
    karyawan?.jabatan_fungsional,
  ];

  return roleCandidates.some((roleValue) => {
    const normalized = normalizeRoleValue(roleValue);
    return normalized === "guru_pembimbing" || normalized === "koord_pkl";
  });
}

export default function TambahGuruPembimbingPage() {
  const navigate = useNavigate();
  const alert = useAlert();

  // Guru form
  const [karyawanList, setKaryawanList] = useState([]);
  const [selectedNIP, setSelectedNIP] = useState("");
  const [noSkJabatan, setNoSkJabatan] = useState("");
  const [tglSelesaiJabatan, setTglSelesaiJabatan] = useState("");
  const [errors, setErrors] = useState({});

  // PKL Siswa
  const [pklSiswaAll, setPklSiswaAll] = useState([]); // all unassigned from API
  const [selectedStudents, setSelectedStudents] = useState([]); // picked for this guru

  // UI
  const [loading, setLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [filterInput, setFilterInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  const validateForm = () => {
    const nextErrors = {};

    if (!selectedNIP) nextErrors.NIP_KARYAWAN = "Guru pembimbing wajib dipilih.";
    if (!String(noSkJabatan || "").trim()) nextErrors.NO_SK_JABATAN = "No SK jabatan wajib diisi.";
    if (!String(tglSelesaiJabatan || "").trim()) nextErrors.TGL_SELESAI_JABATAN = "Tanggal selesai jabatan wajib diisi.";

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  // Load Karyawan
  const loadKaryawan = useCallback(async () => {
    try {
      const res = await fetchKaryawan({ exclude_pembimbing: 1 });
      const data = Array.isArray(res?.data) ? res.data : [];
      setKaryawanList(data.filter((k) => !hasBlockedRole(k)));
    } catch (err) {
      console.error("Gagal memuat karyawan:", err);
      alert.error(err?.message || "Gagal memuat data karyawan.");
      setKaryawanList([]);
    }
  }, [alert]);

  // Load unassigned PKL Siswa
  const loadPKLSiswa = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchPKLSiswa({
        per_page: 9999,
        STATUS_PKL_SISWA: GUIDED_PKL_SISWA_STATUSES,
      });
      const all = Array.isArray(res?.data) ? res.data : [];
      // show only students not yet assigned to any guru
      setPklSiswaAll(all.filter((item) => !item.NIP_KARYAWAN));
    } catch {
      setPklSiswaAll([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadKaryawan();
      loadPKLSiswa();
    });
  }, [loadKaryawan, loadPKLSiswa]);

  const handleNipChange = (nip) => {
    setSelectedNIP(nip);
    if (nip && errors.NIP_KARYAWAN) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.NIP_KARYAWAN;
        return next;
      });
    }
  };

  const handleNoSkChange = (value) => {
    setNoSkJabatan(value);
    if (errors.NO_SK_JABATAN) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.NO_SK_JABATAN;
        return next;
      });
    }
  };

  const handleTglSelesaiChange = (value) => {
    setTglSelesaiJabatan(value);
    if (errors.TGL_SELESAI_JABATAN) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.TGL_SELESAI_JABATAN;
        return next;
      });
    }
  };

  const handleAddStudent = (student) => {
    if (!selectedNIP) {
      alert.warning("Pilih guru terlebih dahulu sebelum menambah siswa.");
      return;
    }
    if (selectedStudents.find((s) => s.ID_PKL_SISWA === student.ID_PKL_SISWA)) return;
    setSelectedStudents((prev) => [...prev, student]);
  };

  const handleRemoveStudent = (id) => {
    setSelectedStudents((prev) => prev.filter((s) => s.ID_PKL_SISWA !== id));
  };

  const handleSimpan = () => {
    if (!validateForm()) return;
    setShowConfirm(true);
  };

  const executeSimpan = async () => {
    setSubmitLoading(true);
    try {
      // 1. Create guru role in TrJabatan with SK and End Date details
      await addPembimbing({
        NIP_KARYAWAN: selectedNIP,
        NO_SK_JABATAN: noSkJabatan.trim(),
        TGL_SELESAI_JABATAN: tglSelesaiJabatan,
      });

      // 2. Assign selected students: insert into pkl_siswa using addSiswaPKL
      for (const student of selectedStudents) {
        await addSiswaPKL({
          ID_SISWA_TETAP: student.ID_SISWA_TETAP || student.siswa?.ID_SISWA_TETAP,
          ID_MITRA_PKL: student.ID_MITRA_PKL || student.mitra_pkl?.ID_MITRA_PKL,
          NIP_KARYAWAN: selectedNIP,
          TGL_MULAI_PKL_SISWA: student.TGL_MULAI_PKL_SISWA || null,
          TGL_SELESAI_PKL_SISWA: student.TGL_SELESAI_PKL_SISWA || null,
        });
      }

      alert.success("Guru Pembimbing berhasil ditambahkan!");
      setTimeout(() => navigate("/kurikulum/plot-guru-pembimbing"), 1200);
    } catch (err) {
      alert.error(err?.response?.data?.message || "Gagal menyimpan data.");
    } finally {
      setSubmitLoading(false);
      setShowConfirm(false);
    }
  };

  // Table row calculations
  const filteredRows = useMemo(() => {
    let list = [...pklSiswaAll];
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
  }, [pklSiswaAll, searchQuery]);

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
        isEdit={false}
        selectedNIP={selectedNIP}
        onNipChange={handleNipChange}
        karyawanList={karyawanList}
        selectedStudents={selectedStudents}
        onRemoveStudent={handleRemoveStudent}
        onSave={handleSimpan}
        onCancel={() => navigate("/kurikulum/plot-guru-pembimbing")}
        submitLoading={submitLoading}
        loading={loading}
        noSkJabatan={noSkJabatan}
        onNoSkChange={handleNoSkChange}
        tglSelesaiJabatan={tglSelesaiJabatan}
        onTglSelesaiChange={handleTglSelesaiChange}
        errors={errors}
      >
        <DataTable
          title="List Siswa yang Belum Memiliki Pembimbing"
          columns={tableColumns}
          data={paginatedRows}
          loading={loading}
          emptyText="Semua siswa sudah memiliki guru pembimbing."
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
        message="Apakah Anda yakin ingin menyimpan pembagian guru pembimbing ini?"
        confirmText={submitLoading ? "Menyimpan..." : "Simpan"}
        variant="primary"
      />
    </div>
  );
}
