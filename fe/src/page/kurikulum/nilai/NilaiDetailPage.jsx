import { useEffect, useMemo, useState, useCallback } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import { ArrowLeft, Download, Plus, Trash2 } from "lucide-react";
import { useAlert } from "../../../hooks/useAlert.js";
import Button from "../../../components/ui/Button.jsx";
import SearchBar from "../../../components/ui/SearchBar.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import { fetchTahunAjaranAktif } from "../../../api/kurikulum/apiTahunAjaran.js";
import {
  createNilaiKomponen,
  deleteNilaiKomponen,
  fetchDaftarNilaiKelasMapel,
  fetchKelasOptionsByMapel,
} from "../../../api/kurikulum/apiNilai.js";
import { fetchSiswaFormOptions } from "../../../api/kurikulum/apiSiswa.js";

const JENIS_NILAI_OPTIONS = [
  "TP1",
  "TP2",
  "TP3",
  "TP4",
  "TP5",
  "TP6",
  "TP7",
  "TP8",
  "TP9",
  "TP10",
  "NON_TES",
  "TES",
  "NA_SAS",
];

const NILAI_FIELD_MAP = {
  TP1: "tp1",
  TP2: "tp2",
  TP3: "tp3",
  TP4: "tp4",
  TP5: "tp5",
  TP6: "tp6",
  TP7: "tp7",
  TP8: "tp8",
  TP9: "tp9",
  TP10: "tp10",
  NA_SUMATIF: "naSumatif",
  NON_TES: "nonTes",
  TES: "tes",
  NA_SAS: "naSas",
  NILAI_RAPOR: "nilaiRapor",
};

const TP_FIELDS = [
  "tp1",
  "tp2",
  "tp3",
  "tp4",
  "tp5",
  "tp6",
  "tp7",
  "tp8",
  "tp9",
  "tp10",
];

const INITIAL_FORM = {
  ID_SISWA_KELAS: "",
  JENIS_NILAI: "",
  NILAI_KOMPONEN: "",
};

function parseNumericValue(value) {
  if (value === null || value === undefined || value === "" || value === "-") {
    return null;
  }
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

function calculateAverage(values) {
  const validValues = values
    .map((value) => parseNumericValue(value))
    .filter((value) => value !== null);

  if (validValues.length === 0) return null;

  const total = validValues.reduce((sum, value) => sum + value, 0);
  return Math.round((total / validValues.length) * 100) / 100;
}

function getComputedNaSumatif(row) {
  return calculateAverage(TP_FIELDS.map((field) => row?.[field]));
}

function getComputedNilaiRapor(row) {
  const computedNaSumatif = getComputedNaSumatif(row);
  return calculateAverage([
    computedNaSumatif,
    row?.nonTes,
    row?.tes,
    row?.naSas,
  ]);
}

function formatComputedValue(value) {
  if (value === null || value === undefined || value === "" || value === "-") {
    return "-";
  }
  const parsed = Number(value);
  if (Number.isNaN(parsed)) return value;
  return String(parsed);
}

function NilaiDetailPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { kodeMapel } = useParams();
  const alert = useAlert();

  const [keyword, setKeyword] = useState("");
  const [taAktif, setTaAktif] = useState(null);
  const [kelasOptions, setKelasOptions] = useState([]);
  const [loadingKelas, setLoadingKelas] = useState(false);
  const [selectedKelas, setSelectedKelas] = useState("");
  const [siswaRows, setSiswaRows] = useState([]);
  const [loadingRows, setLoadingRows] = useState(false);
  const [metaMapel, setMetaMapel] = useState({});
  const [siswaDropdownOptions, setSiswaDropdownOptions] = useState([]);

  const [showFormPopup, setShowFormPopup] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [kodeTaState] = useState(
    location.state?.mapel?.KODE_TA || location.state?.KODE_TA || ""
  );

  const loadTa = useCallback(async () => {
    try {
      const res = await fetchTahunAjaranAktif();
      setTaAktif(res?.data || null);
    } catch {
      alert.error("Gagal memuat tahun ajaran aktif.");
    }
  }, [alert]);

  const loadKelasOptions = useCallback(async () => {
    const kodeTa = kodeTaState || taAktif?.KODE_TA || taAktif?.kode_ta || "";
    if (!kodeMapel || !kodeTa) return;
    setLoadingKelas(true);
    try {
      const res = await fetchKelasOptionsByMapel({
        KODE_MAPEL: kodeMapel,
        KODE_TA: kodeTa,
      });
      const options = res?.data || [];
      setKelasOptions(options);
      if (options.length > 0 && !selectedKelas) {
        setSelectedKelas(String(options[0].ID_KELAS));
      }
    } catch {
      alert.error("Gagal memuat daftar kelas.");
    } finally {
      setLoadingKelas(false);
    }
  }, [kodeMapel, kodeTaState, taAktif, selectedKelas, alert]);

  const loadSiswaRows = useCallback(async () => {
    const kodeTa = kodeTaState || taAktif?.KODE_TA || taAktif?.kode_ta || "";
    if (!kodeMapel || !kodeTa || !selectedKelas) return;
    setLoadingRows(true);
    try {
      const res = await fetchDaftarNilaiKelasMapel({
        KODE_MAPEL: kodeMapel,
        ID_KELAS: selectedKelas,
        KODE_TA: kodeTa,
        keyword: keyword.trim() || undefined,
      });
      setSiswaRows(res?.data || []);
      setMetaMapel(res?.meta?.mapel || {});
    } catch {
      alert.error("Gagal memuat data nilai.");
    } finally {
      setLoadingRows(false);
    }
  }, [kodeMapel, selectedKelas, kodeTaState, taAktif, keyword, alert]);

  const loadSiswaDropdown = useCallback(async () => {
    const kodeTa = kodeTaState || taAktif?.KODE_TA || taAktif?.kode_ta || "";
    if (!kodeMapel || !kodeTa || !selectedKelas) return;
    try {
      const res = await fetchDaftarNilaiKelasMapel({
        KODE_MAPEL: kodeMapel,
        ID_KELAS: selectedKelas,
        KODE_TA: kodeTa,
      });
      const data = res?.data || [];
      setSiswaDropdownOptions(
        data.map((item) => ({
          value: String(item.id),
          label: item.nama || "-",
        }))
      );
    } catch {
      alert.error("Gagal memuat daftar siswa kelas.");
    }
  }, [kodeMapel, selectedKelas, kodeTaState, taAktif, alert]);

  useEffect(() => {
    if (!kodeTaState) {
      const timer = setTimeout(() => {
        loadTa();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [kodeTaState, loadTa]);

  useEffect(() => {
    const kodeTa = kodeTaState || taAktif?.KODE_TA || taAktif?.kode_ta || "";
    if (kodeTa) {
      const timer = setTimeout(() => {
        loadKelasOptions();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [kodeTaState, taAktif, loadKelasOptions]);

  useEffect(() => {
    const kodeTa = kodeTaState || taAktif?.KODE_TA || taAktif?.kode_ta || "";
    if (selectedKelas && kodeTa) {
      const timer = setTimeout(() => {
        loadSiswaRows();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [selectedKelas, kodeTaState, taAktif, keyword, loadSiswaRows]);

  useEffect(() => {
    if (selectedKelas) {
      const timer = setTimeout(() => {
        loadSiswaDropdown();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [selectedKelas, loadSiswaDropdown]);

  const mapelInfo = {
    KODE_MAPEL: metaMapel?.KODE_MAPEL || kodeMapel || "-",
    NAMA_MAPEL: metaMapel?.NAMA_MAPEL || kodeMapel || "Mata Pelajaran",
    SEMESTER_MAPEL: metaMapel?.SEMESTER_MAPEL || "-",
    FASE: metaMapel?.FASE || "-",
    PROGRAM_KEAHLIAN: metaMapel?.PROGRAM_KEAHLIAN || "-",
    TINGKAT: metaMapel?.TINGKAT || "-",
  };

  const kelasLabel = useMemo(() => {
    const selected = kelasOptions.find(
      (item) => String(item.ID_KELAS) === String(selectedKelas)
    );
    return selected?.KODE_KELAS || "-";
  }, [kelasOptions, selectedKelas]);

  const siswaOptions = siswaDropdownOptions;

  const selectedSiswaRow = useMemo(
    () =>
      siswaRows.find((row) => String(row.id) === String(formData.ID_SISWA_KELAS)),
    [siswaRows, formData.ID_SISWA_KELAS]
  );

  const currentSelectedNilai = useMemo(() => {
    if (!selectedSiswaRow || !formData.JENIS_NILAI) return null;
    const field = NILAI_FIELD_MAP[formData.JENIS_NILAI];
    const value = selectedSiswaRow?.[field];
    if (value === undefined || value === null || value === "" || value === "-") {
      return null;
    }
    return value;
  }, [selectedSiswaRow, formData.JENIS_NILAI]);

  const renderCellValue = (value) => {
    if (value === null || value === undefined || value === "") return "-";
    return value;
  };

  const updateNilaiFromSelection = ({ siswaId, jenisNilai, next }) => {
    if (!siswaId || !jenisNilai) {
      next.NILAI_KOMPONEN = "";
      return;
    }
    const row = siswaRows.find((item) => String(item.id) === String(siswaId));
    const fieldName = NILAI_FIELD_MAP[jenisNilai];
    const existingValue = row?.[fieldName];
    next.NILAI_KOMPONEN =
      fieldName &&
      existingValue !== undefined &&
      existingValue !== null &&
      existingValue !== "" &&
      existingValue !== "-"
        ? String(existingValue)
        : "";
  };

  const handleFormChange = (field, value) => {
    setFormData((previous) => {
      const next = { ...previous, [field]: value };
      if (field === "ID_SISWA_KELAS") {
        updateNilaiFromSelection({
          siswaId: value,
          jenisNilai: previous.JENIS_NILAI,
          next,
        });
      }
      if (field === "JENIS_NILAI") {
        updateNilaiFromSelection({
          siswaId: previous.ID_SISWA_KELAS,
          jenisNilai: value,
          next,
        });
      }
      return next;
    });

    setFormErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  };

  const openKelolaNilaiModal = () => {
    setFormErrors({});
    setFormData({
      ID_SISWA_KELAS: siswaOptions[0]?.value ? String(siswaOptions[0].value) : "",
      JENIS_NILAI: "",
      NILAI_KOMPONEN: "",
    });
    setShowFormPopup(true);
  };

  const closeKelolaNilaiModal = () => {
    if (saving || deleting) return;
    setShowFormPopup(false);
    setFormErrors({});
  };

  const handleSubmitNilai = async (event) => {
    event.preventDefault();

    const errors = {};
    if (!formData.ID_SISWA_KELAS) {
      errors.ID_SISWA_KELAS = "Siswa harus dipilih.";
    }
    if (!formData.JENIS_NILAI) {
      errors.JENIS_NILAI = "Jenis Nilai harus dipilih.";
    }
    if (formData.NILAI_KOMPONEN === "" || formData.NILAI_KOMPONEN === undefined) {
      errors.NILAI_KOMPONEN = "Nilai harus diisi.";
    } else {
      const parsedNilai = Number(formData.NILAI_KOMPONEN);
      if (Number.isNaN(parsedNilai)) {
        errors.NILAI_KOMPONEN = "Nilai harus berupa angka.";
      } else if (parsedNilai < 0 || parsedNilai > 100) {
        errors.NILAI_KOMPONEN = "Nilai harus diisi antara 0 sampai 100.";
      }
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setSaving(true);
    try {
      const parsedNilai = Number(formData.NILAI_KOMPONEN);
      const res = await createNilaiKomponen({
        ID_SISWA_KELAS: Number(formData.ID_SISWA_KELAS),
        KODE_MAPEL: mapelInfo.KODE_MAPEL,
        JENIS_NILAI: formData.JENIS_NILAI,
        NILAI_KOMPONEN: parsedNilai,
      });

      const mode = res?.mode || res?.data?.mode || "save";
      alert.success(mode === "update" ? "Berhasil mengubah nilai." : "Berhasil menambahkan nilai.");
      loadSiswaRows();
      setShowFormPopup(false);
      setFormData(INITIAL_FORM);
      setFormErrors({});
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal menyimpan nilai.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteNilai = async () => {
    const errors = {};
    if (!formData.ID_SISWA_KELAS) {
      errors.ID_SISWA_KELAS = "Pilih siswa terlebih dahulu.";
    }
    if (!formData.JENIS_NILAI) {
      errors.JENIS_NILAI = "Pilih jenis nilai terlebih dahulu.";
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors((prev) => ({ ...prev, ...errors }));
      return;
    }

    if (currentSelectedNilai === null) {
      setFormErrors((prev) => ({
        ...prev,
        NILAI_KOMPONEN: "Nilai yang dipilih belum ada, jadi tidak bisa dihapus.",
      }));
      return;
    }

    const confirmed = await alert.confirm({
      title: "Konfirmasi Hapus Nilai",
      message: `Yakin ingin menghapus nilai ${formData.JENIS_NILAI} milik ${selectedSiswaRow?.nama || "siswa"}?`,
      confirmText: "Ya, Hapus",
    });

    if (!confirmed) return;

    setDeleting(true);
    try {
      await deleteNilaiKomponen({
        ID_SISWA_KELAS: Number(formData.ID_SISWA_KELAS),
        KODE_MAPEL: mapelInfo.KODE_MAPEL,
        JENIS_NILAI: formData.JENIS_NILAI,
      });
      alert.success("Berhasil menghapus nilai.");
      loadSiswaRows();
      setShowFormPopup(false);
      setFormData(INITIAL_FORM);
      setFormErrors({});
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal menghapus nilai.");
    } finally {
      setDeleting(false);
    }
  };

  const handleDownloadFile = () => {
    if (!siswaRows.length) {
      alert.warning("Belum ada data untuk didownload.");
      return;
    }

    const headers = [
      "No",
      "Nama",
      "TP1",
      "TP2",
      "TP3",
      "TP4",
      "TP5",
      "TP6",
      "TP7",
      "TP8",
      "TP9",
      "TP10",
      "NA_SUMATIF",
      "NON_TES",
      "TES",
      "NA_SAS",
      "NILAI_RAPOR",
      "BAIK_DI_TP_NO",
      "CUKUP_DI_TP_NO",
      "DESKRIPSI_1",
      "DESKRIPSI_2",
    ];

    const csvRows = siswaRows.map((row, index) => {
      const computedNaSumatif = getComputedNaSumatif(row);
      const computedNilaiRapor = getComputedNilaiRapor(row);

      return [
        renderCellValue(row.no ?? index + 1),
        renderCellValue(row.nama),
        renderCellValue(row.tp1),
        renderCellValue(row.tp2),
        renderCellValue(row.tp3),
        renderCellValue(row.tp4),
        renderCellValue(row.tp5),
        renderCellValue(row.tp6),
        renderCellValue(row.tp7),
        renderCellValue(row.tp8),
        renderCellValue(row.tp9),
        renderCellValue(row.tp10),
        formatComputedValue(computedNaSumatif),
        renderCellValue(row.nonTes),
        renderCellValue(row.tes),
        renderCellValue(row.naSas),
        formatComputedValue(computedNilaiRapor),
        renderCellValue(row.baikDiTpNo),
        renderCellValue(row.cukupDiTpNo),
        renderCellValue(row.deskripsi1),
        renderCellValue(row.deskripsi2),
      ];
    });

    const escapeCsv = (value) => {
      const stringValue = String(value ?? "");
      if (
        stringValue.includes(",") ||
        stringValue.includes('"') ||
        stringValue.includes("\n")
      ) {
        return `"${stringValue.replace(/"/g, '""')}"`;
      }
      return stringValue;
    };

    const csvContent = [
      headers.map(escapeCsv).join(","),
      ...csvRows.map((row) => row.map(escapeCsv).join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    const fileName = `daftar_nilai_${kelasLabel}_${mapelInfo.KODE_MAPEL}.csv`;

    link.href = url;
    link.setAttribute("download", fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  const isActionLoading = saving || deleting;

  return (
    <div className="p-3">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Button
            type="button"
            onClick={() => navigate("/kurikulum/nilai")}
            variant="secondary"
            className="d-flex align-items-center gap-1.5"
          >
            <ArrowLeft size={16} />
            Kembali
          </Button>
        </div>

        <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 text-start">
              <p className="text-sm font-semibold text-[var(--color-text-high-emphasis)]">
                {mapelInfo.NAMA_MAPEL}
              </p>
              <p className="text-xs text-[var(--color-text-low-emphasis)]">
                Program: {mapelInfo.PROGRAM_KEAHLIAN} • Kode: {mapelInfo.KODE_MAPEL} • Semester:{" "}
                {mapelInfo.SEMESTER_MAPEL} • Fase: {mapelInfo.FASE}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                className="d-flex align-items-center gap-1.5"
                onClick={openKelolaNilaiModal}
              >
                <Plus size={16} />
                Tambah Nilai
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="d-flex align-items-center gap-1.5 bg-[#2E7D32] hover:bg-[#256b29] text-white border-none"
                onClick={handleDownloadFile}
              >
                <Download size={16} />
                Unduh CSV
              </Button>
            </div>
          </div>

          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center justify-start">
            <SearchBar
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onSubmit={(e) => e.preventDefault()}
              placeholder="Cari nama siswa"
              className="max-w-md"
              style={{ justifyContent: "flex-start", width: "auto" }}
            />

            <select
              className="h-8 w-full rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-high-emphasis)] outline-none focus:ring-2 focus:ring-[var(--color-brand-primary-500)]/30 md:max-w-xs text-start"
              value={selectedKelas}
              onChange={(event) => setSelectedKelas(event.target.value)}
              disabled={loadingKelas || kelasOptions.length === 0}
            >
              {kelasOptions.length === 0 ? (
                <option value="">Pilih Kelas</option>
              ) : (
                kelasOptions.map((kelas) => (
                  <option key={kelas.ID_KELAS} value={kelas.ID_KELAS}>
                    {[kelas.PROGRAM_KEAHLIAN, kelas.TINGKAT, kelas.KODE_KELAS]
                      .filter(Boolean)
                      .join(" - ")} ({kelas.total_siswa || 0} siswa)
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[var(--color-border-subtle)]">
            <table className="min-w-[1500px] w-full border-collapse text-xs">
              <thead className="bg-[var(--color-surface-subtle)]">
                <tr className="text-slate-700">
                  <th rowSpan="2" className="px-2 py-3 text-center border-b border-[var(--color-border-subtle)]">
                    No.
                  </th>
                  <th rowSpan="2" className="px-2 py-3 text-left border-b border-[var(--color-border-subtle)]">
                    Nama
                  </th>
                  <th colSpan="11" className="px-2 py-3 text-center border-b border-[var(--color-border-subtle)]">
                    Sumatif Lingkup Materi
                  </th>
                  <th colSpan="4" className="px-2 py-3 text-center border-b border-[var(--color-border-subtle)]">
                    Sumatif Akhir Semester
                  </th>
                  <th colSpan="4" className="px-2 py-3 text-center border-b border-[var(--color-border-subtle)]">
                    Deskripsi
                  </th>
                </tr>
                <tr className="text-slate-700 border-b border-[var(--color-border-subtle)]">
                  {[
                    "TP1",
                    "TP2",
                    "TP3",
                    "TP4",
                    "TP5",
                    "TP6",
                    "TP7",
                    "TP8",
                    "TP9",
                    "TP10",
                    "NA SUMATIF",
                    "NON TES",
                    "TES",
                    "NA SAS",
                    "NILAI RAPOR",
                    "BAIK DI TP NO",
                    "CUKUP DI TP NO",
                    "DESKRIPSI 1",
                    "DESKRIPSI 2",
                  ].map((head) => (
                    <th key={head} className="px-2 py-3 text-center">
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {loadingKelas || loadingRows ? (
                  <tr>
                    <td
                      colSpan={21}
                      className="px-3 py-8 text-center text-sm text-[var(--color-text-low-emphasis)]"
                    >
                      Memuat data nilai kelas...
                    </td>
                  </tr>
                ) : siswaRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={21}
                      className="px-3 py-8 text-center text-sm text-[var(--color-text-low-emphasis)]"
                    >
                      Data nilai siswa tidak ditemukan.
                    </td>
                  </tr>
                ) : (
                  siswaRows.map((row, index) => {
                    const computedNaSumatif = getComputedNaSumatif(row);
                    const computedNilaiRapor = getComputedNilaiRapor(row);

                    return (
                      <tr
                        key={row.id || index}
                        className="border-t border-[var(--color-border-subtle)] odd:bg-[var(--color-surface-subtle)]"
                      >
                        <td className="px-2 py-2 text-center text-slate-800">
                          {renderCellValue(row.no ?? index + 1)}
                        </td>
                        <td className="px-2 py-2 text-left text-slate-800 font-medium">
                          {renderCellValue(row.nama)}
                        </td>
                        <td className="px-2 py-2 text-center text-slate-600">{renderCellValue(row.tp1)}</td>
                        <td className="px-2 py-2 text-center text-slate-600">{renderCellValue(row.tp2)}</td>
                        <td className="px-2 py-2 text-center text-slate-600">{renderCellValue(row.tp3)}</td>
                        <td className="px-2 py-2 text-center text-slate-600">{renderCellValue(row.tp4)}</td>
                        <td className="px-2 py-2 text-center text-slate-600">{renderCellValue(row.tp5)}</td>
                        <td className="px-2 py-2 text-center text-slate-600">{renderCellValue(row.tp6)}</td>
                        <td className="px-2 py-2 text-center text-slate-600">{renderCellValue(row.tp7)}</td>
                        <td className="px-2 py-2 text-center text-slate-600">{renderCellValue(row.tp8)}</td>
                        <td className="px-2 py-2 text-center text-slate-600">{renderCellValue(row.tp9)}</td>
                        <td className="px-2 py-2 text-center text-slate-600">{renderCellValue(row.tp10)}</td>
                        <td className="px-2 py-2 text-center text-slate-800 font-semibold">
                          {formatComputedValue(computedNaSumatif)}
                        </td>
                        <td className="px-2 py-2 text-center text-slate-600">{renderCellValue(row.nonTes)}</td>
                        <td className="px-2 py-2 text-center text-slate-600">{renderCellValue(row.tes)}</td>
                        <td className="px-2 py-2 text-center text-slate-600">{renderCellValue(row.naSas)}</td>
                        <td className="px-2 py-2 text-center text-brand-primary-700 font-bold">
                          {formatComputedValue(computedNilaiRapor)}
                        </td>
                        <td className="px-2 py-2 text-center text-slate-600">{renderCellValue(row.baikDiTpNo)}</td>
                        <td className="px-2 py-2 text-center text-slate-600">{renderCellValue(row.cukupDiTpNo)}</td>
                        <td className="px-2 py-2 text-left text-slate-600 max-w-[200px] truncate" title={row.deskripsi1}>
                          {renderCellValue(row.deskripsi1)}
                        </td>
                        <td className="px-2 py-2 text-left text-slate-600 max-w-[200px] truncate" title={row.deskripsi2}>
                          {renderCellValue(row.deskripsi2)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showFormPopup && (
        <Modal
          isOpen={showFormPopup}
          onClose={closeKelolaNilaiModal}
          title="Kelola Nilai"
          maxWidth="540px"
        >
          <form onSubmit={handleSubmitNilai} className="space-y-4 p-1">
            <div className="text-start">
              <label className="mb-1 block text-sm font-medium text-[var(--color-text-high-emphasis)]">
                Siswa <span className="text-[var(--color-error)]">*</span>
              </label>
              <select
                className={`h-10 w-full rounded-lg border bg-[var(--color-surface)] px-3 text-sm outline-none focus:ring-2 focus:ring-[var(--color-brand-primary-500)]/30 ${
                  formErrors.ID_SISWA_KELAS
                    ? "border-[var(--color-error)]"
                    : "border-[var(--color-border-subtle)]"
                }`}
                value={formData.ID_SISWA_KELAS}
                onChange={(event) =>
                  handleFormChange("ID_SISWA_KELAS", event.target.value)
                }
              >
                <option value="">Pilih Siswa</option>
                {siswaOptions.map((siswa) => (
                  <option key={siswa.value} value={siswa.value}>
                    {siswa.label}
                  </option>
                ))}
              </select>
              {formErrors.ID_SISWA_KELAS && (
                <p className="mt-1 text-xs text-[var(--color-error)] text-start">
                  {formErrors.ID_SISWA_KELAS}
                </p>
              )}
            </div>

            <div className="text-start">
              <label className="mb-1 block text-sm font-medium text-[var(--color-text-high-emphasis)]">
                TP / Jenis Nilai <span className="text-[var(--color-error)]">*</span>
              </label>
              <select
                className={`h-10 w-full rounded-lg border bg-[var(--color-surface)] px-3 text-sm outline-none focus:ring-2 focus:ring-[var(--color-brand-primary-500)]/30 ${
                  formErrors.JENIS_NILAI
                    ? "border-[var(--color-error)]"
                    : "border-[var(--color-border-subtle)]"
                }`}
                value={formData.JENIS_NILAI}
                onChange={(event) =>
                  handleFormChange("JENIS_NILAI", event.target.value)
                }
              >
                <option value="">Pilih Jenis Nilai</option>
                {JENIS_NILAI_OPTIONS.map((jenis) => (
                  <option key={jenis} value={jenis}>
                    {jenis}
                  </option>
                ))}
              </select>
              {formErrors.JENIS_NILAI && (
                <p className="mt-1 text-xs text-[var(--color-error)] text-start">
                  {formErrors.JENIS_NILAI}
                </p>
              )}
            </div>

            <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3 py-2 text-start">
              <p className="text-xs text-[var(--color-text-low-emphasis)]">
                Nilai saat ini
              </p>
              <p className="text-base font-semibold text-[var(--color-text-high-emphasis)]">
                {currentSelectedNilai ?? "-"}
              </p>
            </div>

            <div className="text-start">
              <label className="mb-1 block text-sm font-medium text-[var(--color-text-high-emphasis)]">
                Nilai <span className="text-[var(--color-error)]">*</span>
              </label>
              <input
                type="number"
                min="0"
                max="100"
                className={`h-10 w-full rounded-lg border bg-[var(--color-surface)] px-3 text-sm outline-none focus:ring-2 focus:ring-[var(--color-brand-primary-500)]/30 ${
                  formErrors.NILAI_KOMPONEN
                    ? "border-[var(--color-error)]"
                    : "border-[var(--color-border-subtle)]"
                }`}
                placeholder="Masukkan nilai 0 - 100"
                value={formData.NILAI_KOMPONEN}
                onChange={(event) =>
                  handleFormChange("NILAI_KOMPONEN", event.target.value)
                }
              />
              {formErrors.NILAI_KOMPONEN && (
                <p className="mt-1 text-xs text-[var(--color-error)] text-start">
                  {formErrors.NILAI_KOMPONEN}
                </p>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={closeKelolaNilaiModal}
                disabled={isActionLoading}
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="bg-[var(--color-error)] hover:bg-[#a82222] text-white border-none d-flex align-items-center gap-1"
                onClick={handleDeleteNilai}
                disabled={isActionLoading || currentSelectedNilai === null}
              >
                <Trash2 size={16} />
                {deleting ? "Menghapus..." : "Hapus"}
              </Button>
              <Button
                type="submit"
                disabled={isActionLoading}
              >
                {saving ? "Menyimpan..." : "Simpan"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export default NilaiDetailPage;
