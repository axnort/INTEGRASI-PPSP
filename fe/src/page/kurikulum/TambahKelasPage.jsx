import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { useAlert } from "../../hooks/useAlert.js";
import DataTable from "../../components/ui/DataTable.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import KelasForm from "../../components/kurikulum/kelas/KelasForm.jsx";
import { fetchTingkat } from "../../api/kurikulum/apiTingkat.js";
import { fetchProgramKeahlian } from "../../api/kurikulum/apiProgramKeahlian.js";
import {
  createKelas,
  createSiswaKelas,
  deleteSiswaKelas,
  fetchKelasById,
  fetchSiswaKelasFormOptions,
  fetchWaliKelasAvailable,
  searchSiswaKelas,
  updateKelas,
  updateSiswaKelas,
} from "../../api/kurikulum/apiKelas.js";

const initialForm = {
  ID_TINGKAT: "",
  ID_PROG_KEAHLIAN: "",
  KODE_KELAS: "",
  KUOTA_KELAS: "",
  NIP_KARYAWAN: "",
  NO_SK_JABATAN: "",
  TGL_SELESAI_JABATAN: "",
};

const normalizeErrorMessage = (error, fallback) =>
  error?.data?.message || error?.response?.data?.message || error?.message || fallback;

const getStudentId = (student) =>
  String(student?.ID_SISWA_TETAP ?? student?.siswa?.ID_SISWA_TETAP ?? "").trim();

const normalizeStudent = (student) => ({
  ...student,
  ID_SISWA_TETAP: student.ID_SISWA_TETAP ?? student.siswa?.ID_SISWA_TETAP,
  NISN_SISWA: student.NISN_SISWA ?? student.siswa?.NISN_SISWA,
  NAMA_SISWA_TETAP: student.NAMA_SISWA_TETAP ?? student.siswa?.NAMA_SISWA_TETAP,
  ID_PROG_KEAHLIAN:
    student.ID_PROG_KEAHLIAN ??
    student.siswa?.ID_PROG_KEAHLIAN ??
    student.kelas?.ID_PROG_KEAHLIAN,
});

const mergeStudentsById = (...studentLists) => {
  const students = new Map();

  studentLists.flat().forEach((student) => {
    const normalized = normalizeStudent(student);
    const studentId = getStudentId(normalized);
    if (studentId) students.set(studentId, normalized);
  });

  return Array.from(students.values());
};

export default function TambahKelasPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const alert = useAlert();
  const isEdit = Boolean(id);

  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [tingkatOptions, setTingkatOptions] = useState([]);
  const [programKeahlianOptions, setProgramKeahlianOptions] = useState([]);
  const [waliKelasOptions, setWaliKelasOptions] = useState([]);
  const [siswaOptions, setSiswaOptions] = useState([]);
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [initialStudents, setInitialStudents] = useState([]);
  const [tahunAjaran, setTahunAjaran] = useState(null);

  const [loading, setLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [filterInput, setFilterInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  const loadMasterOptions = useCallback(async () => {
    setLoading(true);
    try {
      const requests = [
        fetchTingkat({ page: 1, per_page: 100 }),
        fetchProgramKeahlian({ page: 1, per_page: 100 }),
        fetchWaliKelasAvailable({ page: 1, per_page: 100 }),
        fetchSiswaKelasFormOptions(isEdit ? { ID_KELAS: id } : {}),
      ];

      if (isEdit) {
        requests.push(fetchKelasById(id));
      }

      const results = await Promise.all(requests);
      const [tingkatResult, programResult, waliResult, formOptionsResult, kelasDetailResult] = results;

      const tingkatRows = Array.isArray(tingkatResult?.data) ? tingkatResult.data : [];
      setTingkatOptions(
        tingkatRows.map((item) => ({
          value: String(item.ID_TINGKAT || ""),
          label: item.NAMA_TINGKATAN || `Tingkat ${item.ID_TINGKAT}`,
        })),
      );

      const programRows = Array.isArray(programResult?.data) ? programResult.data : [];
      setProgramKeahlianOptions(
        programRows.map((item) => ({
          value: String(item.ID_PROG_KEAHLIAN || ""),
          label: item.NAMA_PROG_KEAHLIAN || `Program #${item.ID_PROG_KEAHLIAN}`,
        })),
      );

      const waliRows = Array.isArray(waliResult?.data) ? waliResult.data : [];

      const siswaRows = Array.isArray(formOptionsResult?.siswa)
        ? formOptionsResult.siswa.map(normalizeStudent)
        : [];
      const activeTahunAjaran = formOptionsResult?.tahun_ajaran || null;
      setTahunAjaran(activeTahunAjaran);

      if (isEdit) {
        const kelasDetail = kelasDetailResult?.data || null;
        const currentStudents = Array.isArray(formOptionsResult?.current_siswa)
          ? formOptionsResult.current_siswa.map(normalizeStudent)
          : [];
        const currentWaliValue = String(kelasDetail?.NIP_KARYAWAN || "").trim();
        const currentWaliLabel =
          kelasDetail?.waliKelas?.NAMA_KARYAWAN ||
          kelasDetail?.wali_kelas?.NAMA_KARYAWAN ||
          currentWaliValue ||
          "-";
        const currentWaliRole = kelasDetail?.wali_kelas_role || null;

        setForm({
          ID_TINGKAT: String(kelasDetail?.ID_TINGKAT || ""),
          ID_PROG_KEAHLIAN: String(kelasDetail?.ID_PROG_KEAHLIAN || ""),
          KODE_KELAS: kelasDetail?.KODE_KELAS || "",
          KUOTA_KELAS: String(kelasDetail?.KUOTA_KELAS || ""),
          NIP_KARYAWAN: currentWaliValue,
          NO_SK_JABATAN: currentWaliRole?.no_sk_jabatan || "",
          TGL_SELESAI_JABATAN: currentWaliRole?.tgl_selesai_jabatan
            ? String(currentWaliRole.tgl_selesai_jabatan).split("T")[0]
            : "",
        });
        setInitialStudents(currentStudents);
        setSelectedStudents(currentStudents);

        const mergedWali = waliRows.map((item) => ({
          value: String(item.NIP_KARYAWAN || "").trim(),
          label: item.NAMA_KARYAWAN || item.NIP_KARYAWAN || "-",
        }));

        if (currentWaliValue && !mergedWali.some((item) => item.value === currentWaliValue)) {
          mergedWali.unshift({
            value: currentWaliValue,
            label: currentWaliLabel,
          });
        }

        setWaliKelasOptions(mergedWali);
        setSiswaOptions(mergeStudentsById(siswaRows, currentStudents));
      } else {
        const mergedWali = waliRows.map((item) => ({
          value: String(item.NIP_KARYAWAN || "").trim(),
          label: item.NAMA_KARYAWAN || item.NIP_KARYAWAN || "-",
        }));
        setWaliKelasOptions(mergedWali);
        setInitialStudents([]);
        setSelectedStudents([]);
        setSiswaOptions(siswaRows);
      }
    } catch (error) {
      alert.error(normalizeErrorMessage(error, "Gagal memuat data master kelas."));
      setTingkatOptions([]);
      setProgramKeahlianOptions([]);
      setWaliKelasOptions([]);
      setSiswaOptions([]);
      setInitialStudents([]);
      setSelectedStudents([]);
      setTahunAjaran(null);
    } finally {
      setLoading(false);
    }
  }, [alert, id, isEdit]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadMasterOptions();
  }, [loadMasterOptions]);

  const tahunAjaranLabel = useMemo(() => {
    if (!tahunAjaran) return "-";
    const ta = tahunAjaran.TA || "-";
    const semester = tahunAjaran.SEMESTER || "-";
    return `${ta} - ${semester}`;
  }, [tahunAjaran]);

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }

    if (field === "ID_PROG_KEAHLIAN") {
      setSelectedStudents([]);
      setPage(1);
      setSearchQuery("");
      setFilterInput("");
    }
  };

  const quotaValue = Number(form.KUOTA_KELAS || 0);
  const selectedProgramId = String(form.ID_PROG_KEAHLIAN || "").trim();
  const selectedProgramLabel = useMemo(
    () => programKeahlianOptions.find((item) => String(item.value) === selectedProgramId)?.label || "-",
    [programKeahlianOptions, selectedProgramId],
  );

  const filteredSiswaOptions = useMemo(() => {
    if (!selectedProgramId) return [];

    return siswaOptions.filter((item) => {
      const itemProgramId = String(
        item.ID_PROG_KEAHLIAN ??
          item.id_prog_keahlian ??
          item.program_keahlian?.id_prog_keahlian ??
          item.programKeahlian?.ID_PROG_KEAHLIAN ??
          "",
      ).trim();

      return itemProgramId === selectedProgramId;
    });
  }, [selectedProgramId, siswaOptions]);

  const handleAddStudent = (student) => {
    if (selectedStudents.some((item) => getStudentId(item) === getStudentId(student))) {
      return;
    }

    if (quotaValue > 0 && selectedStudents.length >= quotaValue) {
      alert.warning("Jumlah siswa terpilih sudah mencapai kuota kelas.");
      return;
    }

    setSelectedStudents((prev) => [...prev, normalizeStudent(student)]);
  };

  const handleRemoveStudent = (studentId) => {
    setSelectedStudents((prev) =>
      prev.filter((item) => getStudentId(item) !== String(studentId)),
    );
  };

  const filteredRows = useMemo(() => {
    let list = [...filteredSiswaOptions];

    if (searchQuery.trim()) {
      const keyword = searchQuery.toLowerCase();
      list = list.filter((item) => {
        const nama = String(item.NAMA_SISWA_TETAP || item.siswa?.NAMA_SISWA_TETAP || "").toLowerCase();
        const nisn = String(item.NISN_SISWA || item.siswa?.NISN_SISWA || "").toLowerCase();
        return nama.includes(keyword) || nisn.includes(keyword);
      });
    }

    return list;
  }, [filteredSiswaOptions, searchQuery]);

  const tableRows = useMemo(() => {
    return filteredRows.map((item, index) => ({
      row_number: index + 1,
      id: item.ID_SISWA_TETAP ?? item.siswa?.ID_SISWA_TETAP ?? index,
      namaSiswa: item.NAMA_SISWA_TETAP || item.siswa?.NAMA_SISWA_TETAP || "-",
      nisn: item.NISN_SISWA || item.siswa?.NISN_SISWA || "-",
      raw: item,
    }));
  }, [filteredRows]);

  const studentListEmptyText = selectedProgramId
    ? "Tidak ada siswa yang sesuai program keahlian ini."
    : "Pilih program keahlian terlebih dahulu.";

  const getSortValue = useCallback((item, key) => {
    const valueMap = {
      namaSiswa: item.namaSiswa,
      nisn: item.nisn,
    };
    return valueMap[key] ?? "";
  }, []);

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

  const paginatedRows = useMemo(() => {
    const start = (page - 1) * perPage;
    return sortedTableRows.slice(start, start + perPage);
  }, [page, perPage, sortedTableRows]);

  const meta = useMemo(
    () => ({
      current_page: page,
      per_page: perPage,
      last_page: Math.max(1, Math.ceil(sortedTableRows.length / perPage)),
      total: sortedTableRows.length,
    }),
    [page, perPage, sortedTableRows.length],
  );

  const validateForm = () => {
    const nextErrors = {};

    if (!form.ID_TINGKAT) nextErrors.ID_TINGKAT = "Tingkat wajib dipilih.";
    if (!form.ID_PROG_KEAHLIAN) nextErrors.ID_PROG_KEAHLIAN = "Program keahlian wajib dipilih.";
    if (!String(form.KODE_KELAS || "").trim()) nextErrors.KODE_KELAS = "Kode kelas wajib diisi.";
    if (String(form.KODE_KELAS || "").trim().length > 3) nextErrors.KODE_KELAS = "Kode kelas maksimal 3 karakter.";
    if (!String(form.KUOTA_KELAS || "").trim()) {
      nextErrors.KUOTA_KELAS = "Kuota kelas wajib diisi.";
    } else if (Number(form.KUOTA_KELAS) < 1) {
      nextErrors.KUOTA_KELAS = "Kuota kelas minimal 1.";
    }
    if (!form.NIP_KARYAWAN) nextErrors.NIP_KARYAWAN = "Wali kelas wajib dipilih.";
    if (!String(form.NO_SK_JABATAN || "").trim()) nextErrors.NO_SK_JABATAN = "No SK jabatan wajib diisi.";
    if (!String(form.TGL_SELESAI_JABATAN || "").trim()) nextErrors.TGL_SELESAI_JABATAN = "Tanggal selesai jabatan wajib diisi.";
    if (quotaValue > 0 && selectedStudents.length > quotaValue) {
      nextErrors.KUOTA_KELAS = "Kuota kelas tidak boleh lebih kecil dari jumlah siswa terpilih.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;
    const message = isEdit
      ? "Apakah Anda yakin ingin menyimpan perubahan data kelas ini?"
      : "Apakah Anda yakin ingin menyimpan data kelas dan penempatan siswa ini?";

    const confirmed = await alert.confirm({
      title: "Konfirmasi Simpan",
      message,
      confirmText: "Ya, simpan",
      confirmClassName: "btn-primary",
    });

    if (confirmed) {
      await executeSave();
    }
  };

  const executeSave = async () => {
    setSubmitLoading(true);
    try {
      const payload = {
        ID_TINGKAT: Number(form.ID_TINGKAT),
        ID_PROG_KEAHLIAN: Number(form.ID_PROG_KEAHLIAN),
        KODE_KELAS: String(form.KODE_KELAS || "").trim().toUpperCase(),
        KUOTA_KELAS: Number(form.KUOTA_KELAS),
        NIP_KARYAWAN: form.NIP_KARYAWAN,
        NO_SK_JABATAN: String(form.NO_SK_JABATAN || "").trim(),
        TGL_SELESAI_JABATAN: form.TGL_SELESAI_JABATAN,
      };

      let targetKelasId = Number(id);

      if (isEdit) {
        await updateKelas(targetKelasId, payload);
      } else {
        const kelasResponse = await createKelas(payload);
        const createdKelasId =
          kelasResponse?.data?.ID_KELAS ||
          kelasResponse?.data?.data?.ID_KELAS;

        if (!createdKelasId) {
          throw new Error("ID kelas baru tidak ditemukan setelah proses simpan.");
        }

        targetKelasId = Number(createdKelasId);
      }

      if (isEdit) {
        const initialMap = new Map(
          initialStudents.map((item) => [getStudentId(item), item]),
        );
        const selectedIds = new Set(
          selectedStudents.map((item) => getStudentId(item)),
        );

        for (const student of selectedStudents) {
          const studentId = getStudentId(student);
          if (studentId && !initialMap.has(studentId)) {
            await createSiswaKelas({
              ID_SISWA_TETAP: Number(studentId),
              ID_KELAS: targetKelasId,
            });
          }
        }

        for (const item of initialStudents) {
          const studentId = getStudentId(item);
          if (studentId) {
            if (!selectedIds.has(studentId) && item.ID_SISWA_KELAS) {
              await deleteSiswaKelas(item.ID_SISWA_KELAS);
            } else if (selectedIds.has(studentId) && item.ID_SISWA_KELAS && Number(item.ID_KELAS) !== targetKelasId) {
              await updateSiswaKelas(item.ID_SISWA_KELAS, {
                ID_KELAS: targetKelasId,
                KODE_TA: Number(tahunAjaran?.KODE_TA),
              });
            }
          }
        }
      } else {
        for (const student of selectedStudents) {
          const studentId = getStudentId(student);
          if (studentId) {
            await createSiswaKelas({
              ID_SISWA_TETAP: Number(studentId),
              ID_KELAS: targetKelasId,
            });
          }
        }
      }

      alert.success(isEdit ? "Data kelas berhasil diperbarui." : "Kelas dan penempatan siswa berhasil disimpan.");
      setTimeout(() => navigate("/kurikulum/kelas"), 1000);
    } catch (error) {
      alert.error(normalizeErrorMessage(error, isEdit ? "Gagal memperbarui data kelas." : "Gagal menyimpan data kelas."));
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleSort = (key, direction) => {
    setSortConfig({ key, direction });
  };

  const tableColumns = [
    { key: "row_number", label: "#", align: "center", sortable: true },
    { key: "namaSiswa", label: "Nama Siswa", sortable: true },
    { key: "nisn", label: "NISN", align: "center", sortable: true },
    {
      key: "aksi",
      label: "Aksi",
      align: "center",
      render: (_, row) => {
        const isSelected = selectedStudents.some(
          (item) => getStudentId(item) === getStudentId(row.raw),
        );

        return isSelected ? (
          <button
            type="button"
            onClick={() => handleRemoveStudent(getStudentId(row.raw))}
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
      <KelasForm
        form={form}
        errors={errors}
        tingkatOptions={tingkatOptions}
        programKeahlianOptions={programKeahlianOptions}
        waliKelasOptions={waliKelasOptions}
        selectedStudents={selectedStudents}
        tahunAjaranLabel={tahunAjaranLabel}
        selectedProgramLabel={selectedProgramLabel}
        onFieldChange={handleFieldChange}
        onRemoveStudent={handleRemoveStudent}
        onSave={handleSave}
        onCancel={() => navigate("/kurikulum/kelas")}
        submitLoading={submitLoading}
        loading={loading}
      >
        <DataTable
          title={isEdit ? "Daftar Siswa Kelas dan Siswa Tersedia" : "Daftar Siswa yang Belum Memiliki Kelas di Tahun Ajaran Aktif"}
          columns={tableColumns}
          data={paginatedRows}
          loading={loading}
          emptyText={studentListEmptyText}
          searchActions={
            <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end w-100">
              <SearchInput
                placeholder="Cari siswa..."
                value={filterInput}
                onChange={(value) => {
                  setFilterInput(value);
                  if (!selectedProgramId) return;
                  if (value === "") {
                    setPage(1);
                    setSearchQuery("");
                  }
                }}
                onSearch={() => {
                  if (!selectedProgramId) return;
                  setPage(1);
                  setSearchQuery(filterInput);
                }}
                disabled={!selectedProgramId}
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
      </KelasForm>

    </div>
  );
}
