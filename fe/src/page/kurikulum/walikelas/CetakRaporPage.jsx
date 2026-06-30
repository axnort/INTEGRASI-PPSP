import { useEffect, useMemo, useState } from "react";
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router";
import { ArrowLeft, Download } from "lucide-react";

import { requestKurikulumBase } from "../../../api/kurikulum/api.js";
import {
  downloadCetakRapor,
  fetchKelolaNilaiSiswa,
} from "../../../api/kurikulum/apiRaport.js";
import { useAlert } from "../../../hooks/useAlert.js";

const DEFAULT_KARAKTER = {
  Integritas: "",
  Religius: "",
  Nasionalis: "",
  Mandiri: "",
  "Gotong Royong": "",
};

const DEFAULT_DRAFT = {
  prestasi: [],
  karakter: DEFAULT_KARAKTER,
  catatanPerkembanganKarakter: "",
  kehadiran: {
    sakit: 0,
    izin: 0,
    tanpaKeterangan: 0,
  },
  kenaikanKelas: "Naik",
  isVerified: false,
  verifiedAt: null,
  updatedAt: null,
};

const formatStudentData = (payload) => {
  const data = payload?.data ?? {};
  const siswaKelas = data?.siswa_kelas ?? {};
  const siswa = data?.siswa ?? {};
  const kelas = data?.kelas ?? {};
  const tahunAjaran = data?.tahun_ajaran ?? {};
  const namaKelas = kelas?.KODE_KELAS || kelas?.NAMA_KELAS || "";

  const alamat = [
    siswa?.ALAMAT_JALAN_SISWA,
    siswa?.RT_SISWA ? `RT ${siswa.RT_SISWA}` : "",
    siswa?.RW_SISWA ? `RW ${siswa.RW_SISWA}` : "",
    siswa?.KELURAHAN_SISWA,
    siswa?.KECAMATAN_SISWA,
    siswa?.KOTA_KAB_SISWA,
  ]
    .filter(Boolean)
    .join(", ");

  return {
    idSiswaKelas: siswaKelas?.ID_SISWA_KELAS ?? "-",
    namaSiswa: siswa?.NAMA_SISWA_TETAP || siswa?.NAMA_SISWA || "-",
    nisn: siswa?.NISN_SISWA || "-",
    kelas: kelas?.KODE_KELAS || kelas?.NAMA_KELAS || "-",
    fase: namaKelas.startsWith("X") || namaKelas === "X" ? "E" : "F",
    tahunAjaran: tahunAjaran?.TA || data?.kode_ta || "-",
    semester: data?.semester || tahunAjaran?.SEMESTER || "-",
    namaSekolah: "SMK BOPKRI 2 Yogyakarta",
    alamat: alamat || "-",
  };
};

const formatNilaiRows = (payload) => {
  const rows = Array.isArray(payload?.data?.nilai) ? payload.data.nilai : [];

  return rows.map((item, index) => ({
    id: `${item?.KODE_MAPEL || "mapel"}-${index}`,
    namaMapel: item?.NAMA_MAPEL || item?.KODE_MAPEL || "-",
    kelompok: item?.KELOMPOK_MAPEL || "Umum",
    nilaiAkhir: item?.NILAI_AKHIR_MAPEL ?? "-",
    capaian: item?.CAPAIAN_KOMPETENSI || "-",
  }));
};

const normalizeDraftWaliKelas = (draft = {}) => {
  return {
    prestasi: Array.isArray(draft?.prestasi)
      ? draft.prestasi.map((item) => ({
        perolehan: item?.perolehan || "",
        keterangan: item?.keterangan || "",
      }))
      : [],
    karakter: {
      ...DEFAULT_KARAKTER,
      ...(draft?.karakter || {}),
    },
    catatanPerkembanganKarakter:
      draft?.catatan_perkembangan_karakter || "",
    kehadiran: {
      sakit: Number(draft?.kehadiran?.sakit ?? 0),
      izin: Number(draft?.kehadiran?.izin ?? 0),
      tanpaKeterangan: Number(
        draft?.kehadiran?.tanpa_keterangan ??
        draft?.kehadiran?.tanpaKeterangan ??
        0
      ),
    },
    kenaikanKelas: draft?.kenaikan_kelas || "Naik",
    isVerified: Boolean(draft?.is_verified),
    verifiedAt: draft?.verified_at || null,
    updatedAt: draft?.updated_at || null,
  };
};

function CetakRaporPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { idSiswaKelas } = useParams();
  const [searchParams] = useSearchParams();

  const alert = useAlert();

  const semester =
    searchParams.get("SEMESTER") || location.state?.SEMESTER || "1";

  const [studentInfo, setStudentInfo] = useState(null);
  const [nilaiRows, setNilaiRows] = useState([]);
  const [draftWaliKelas, setDraftWaliKelas] = useState(DEFAULT_DRAFT);
  const [loading, setLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [resolvedKodeTa, setResolvedKodeTa] = useState(
    searchParams.get("KODE_TA") || location.state?.KODE_TA || ""
  );

  useEffect(() => {
    const header = document.querySelector(".app-content-header");
    if (header) {
      header.style.display = "none";
    }
    return () => {
      if (header) {
        header.style.display = "";
      }
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const resolveActiveTa = async () => {
      if (resolvedKodeTa) return;

      try {
        const response = await requestKurikulumBase("", "/ta/active");
        const activeTa = response?.data ?? {};

        if (isMounted) {
          setResolvedKodeTa(activeTa?.KODE_TA ? String(activeTa.KODE_TA) : "");
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(error?.response?.data?.message || error?.message || "Gagal mengambil tahun ajaran aktif.");
          setLoading(false);
        }
      }
    };

    resolveActiveTa();

    return () => {
      isMounted = false;
    };
  }, [resolvedKodeTa]);

  useEffect(() => {
    const loadData = async () => {
      if (!idSiswaKelas || !resolvedKodeTa || !semester) return;

      setLoading(true);
      setErrorMessage("");
      try {
        const result = await fetchKelolaNilaiSiswa(idSiswaKelas, {
          KODE_TA: resolvedKodeTa,
          SEMESTER: semester,
        });

        setStudentInfo(formatStudentData(result));
        setNilaiRows(formatNilaiRows(result));
        setDraftWaliKelas(
          normalizeDraftWaliKelas(result?.data?.draft_wali_kelas || {})
        );
      } catch (error) {
        const message = error?.response?.data?.message || error?.message || "Gagal memuat data rapor.";
        setErrorMessage(message);
        alert.error(message);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [idSiswaKelas, resolvedKodeTa, semester, alert]);

  const groupedNilai = useMemo(() => {
    const groups = {
      Umum: [],
      Kejuruan: [],
    };

    nilaiRows.forEach((item) => {
      const rawKelompok = String(item.kelompok || "").toLowerCase();

      if (rawKelompok.includes("umum")) {
        groups.Umum.push(item);
      } else {
        groups.Kejuruan.push(item);
      }
    });

    return groups;
  }, [nilaiRows]);

  const karakterRows = useMemo(() => {
    return Object.entries(draftWaliKelas.karakter || DEFAULT_KARAKTER);
  }, [draftWaliKelas]);

  const tanggalCetak = useMemo(() => {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date());
  }, []);

  const handleExportPdf = async () => {
    if (!idSiswaKelas || !resolvedKodeTa || !semester) {
      alert.error("Data tahun ajaran atau semester belum lengkap.");
      return;
    }

    setIsExporting(true);

    try {
      const response = await downloadCetakRapor(idSiswaKelas, {
        KODE_TA: resolvedKodeTa,
        SEMESTER: semester,
      });
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      const safeName = String(studentInfo?.namaSiswa || idSiswaKelas)
        .replace(/[^\w\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-")
        .toLowerCase();

      link.href = url;
      link.download = `rapor-${safeName || idSiswaKelas}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      alert.error(error?.message || "Gagal mengunduh rapor siswa.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f4f6] text-[#111827] print:bg-white">
      <style>
        {`
          @media print {
            @page {
              size: A4 portrait;
              margin: 14mm 12mm;
            }

            body {
              background: white !important;
            }

            .no-print {
              display: none !important;
            }

            .print-shell {
              padding: 0 !important;
              margin: 0 !important;
              max-width: none !important;
            }

            .print-card {
              box-shadow: none !important;
              border: none !important;
              border-radius: 0 !important;
              padding: 0 !important;
            }
          }
        `}
      </style>

      <div className="print-shell mx-auto max-w-5xl p-4 md:p-6">
        <div className="print-card rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
          <div className="no-print mb-6 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#D1D5DB] bg-white px-4 py-2 text-sm font-medium shadow-sm"
            >
              <ArrowLeft size={16} />
              Kembali
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              disabled={isExporting || loading}
              className="inline-flex items-center gap-2 rounded-lg border border-[#D1D5DB] bg-white px-4 py-2 text-sm font-semibold text-[#1F2937] shadow-sm hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Download size={16} />
              {isExporting ? "Mengunduh..." : "Unduh PDF"}
            </button>
          </div>

          {errorMessage ? (
            <div className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-4 text-sm text-[#991B1B]">
              {errorMessage}
            </div>
          ) : loading ? (
            <div className="rounded-xl border border-[#E5E7EB] px-4 py-10 text-center text-sm text-[#6B7280]">
              Memuat data rapor...
            </div>
          ) : (
            <div className="text-[11px] leading-relaxed">
              <p className="mb-4 text-center text-[16px] font-bold uppercase">
                Laporan Hasil Belajar Siswa
              </p>

              <table className="mb-4 w-full border-collapse">
                <tbody>
                  <tr>
                    <td className="w-[14%] py-[2px]">Nama Siswa</td>
                    <td className="w-[2%] py-[2px]">:</td>
                    <td className="w-[34%] py-[2px]">
                      {studentInfo?.namaSiswa || "-"}
                    </td>
                    <td className="w-[14%] py-[2px]">Kelas</td>
                    <td className="w-[2%] py-[2px]">:</td>
                    <td className="w-[34%] py-[2px]">
                      {studentInfo?.kelas || "-"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-[2px]">NISN</td>
                    <td className="py-[2px]">:</td>
                    <td className="py-[2px]">{studentInfo?.nisn || "-"}</td>
                    <td className="py-[2px]">Fase</td>
                    <td className="py-[2px]">:</td>
                    <td className="py-[2px]">{studentInfo?.fase || "-"}</td>
                  </tr>
                  <tr>
                    <td className="py-[2px]">Nama Sekolah</td>
                    <td className="py-[2px]">:</td>
                    <td className="py-[2px]">
                      {studentInfo?.namaSekolah || "-"}
                    </td>
                    <td className="py-[2px]">Tahun Ajaran</td>
                    <td className="py-[2px]">:</td>
                    <td className="py-[2px]">
                      {studentInfo?.tahunAjaran || "-"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-[2px]">Alamat</td>
                    <td className="py-[2px]">:</td>
                    <td className="py-[2px]">{studentInfo?.alamat || "-"}</td>
                    <td className="py-[2px]">Semester</td>
                    <td className="py-[2px]">:</td>
                    <td className="py-[2px]">{studentInfo?.semester || "-"}</td>
                  </tr>
                </tbody>
              </table>

              <div className="mb-1 font-bold uppercase">A. Umum</div>
              <table className="mb-4 w-full border-collapse">
                <thead>
                  <tr>
                    <th className="border border-black px-1 py-1 text-center">
                      No.
                    </th>
                    <th className="border border-black px-1 py-1 text-center">
                      Mata Pelajaran
                    </th>
                    <th className="border border-black px-1 py-1 text-center">
                      Nilai Akhir
                    </th>
                    <th className="border border-black px-1 py-1 text-center">
                      Capaian Kompetensi
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {groupedNilai.Umum.length > 0 ? (
                    groupedNilai.Umum.map((item, index) => (
                      <tr key={item.id}>
                        <td className="border border-black px-1 py-1 text-center">
                          {index + 1}
                        </td>
                        <td className="border border-black px-1 py-1">
                          {item.namaMapel}
                        </td>
                        <td className="border border-black px-1 py-1 text-center">
                          {item.nilaiAkhir}
                        </td>
                        <td className="border border-black px-1 py-1">
                          {item.capaian || "-"}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="border border-black px-1 py-1 text-center">
                        1
                      </td>
                      <td className="border border-black px-1 py-1">-</td>
                      <td className="border border-black px-1 py-1 text-center">
                        -
                      </td>
                      <td className="border border-black px-1 py-1">-</td>
                    </tr>
                  )}
                </tbody>
              </table>

              <div className="mb-1 font-bold uppercase">B. Kejuruan</div>
              <table className="mb-4 w-full border-collapse">
                <thead>
                  <tr>
                    <th className="border border-black px-1 py-1 text-center">
                      No.
                    </th>
                    <th className="border border-black px-1 py-1 text-center">
                      Mata Pelajaran
                    </th>
                    <th className="border border-black px-1 py-1 text-center">
                      Nilai Akhir
                    </th>
                    <th className="border border-black px-1 py-1 text-center">
                      Capaian Kompetensi
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {groupedNilai.Kejuruan.length > 0 ? (
                    groupedNilai.Kejuruan.map((item, index) => (
                      <tr key={item.id}>
                        <td className="border border-black px-1 py-1 text-center">
                          {index + 1}
                        </td>
                        <td className="border border-black px-1 py-1">
                          {item.namaMapel}
                        </td>
                        <td className="border border-black px-1 py-1 text-center">
                          {item.nilaiAkhir}
                        </td>
                        <td className="border border-black px-1 py-1">
                          {item.capaian || "-"}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="border border-black px-1 py-1 text-center">
                        1
                      </td>
                      <td className="border border-black px-1 py-1">-</td>
                      <td className="border border-black px-1 py-1 text-center">
                        -
                      </td>
                      <td className="border border-black px-1 py-1">-</td>
                    </tr>
                  )}
                </tbody>
              </table>

              <div className="mb-1 font-bold uppercase">
                C. Deskripsi Karakter yang Dibangun
              </div>
              <table className="mb-4 w-full border-collapse">
                <thead>
                  <tr>
                    <th className="border border-black px-1 py-1 text-center">
                      Aspek Karakter
                    </th>
                    <th className="border border-black px-1 py-1 text-center">
                      Deskripsi Karakter yang Dibangun
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {karakterRows.map(([label, value]) => (
                    <tr key={label}>
                      <td className="border border-black px-2 py-2 font-medium">
                        {label}
                      </td>
                      <td className="border border-black px-2 py-2">
                        {value || "-"}
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td className="border border-black px-2 py-2 font-medium">
                      Catatan Perkembangan Karakter
                    </td>
                    <td className="border border-black px-2 py-2">
                      {draftWaliKelas.catatanPerkembanganKarakter || "-"}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="mb-1 font-bold uppercase">D. Prestasi Juara</div>
              <table className="mb-4 w-full border-collapse">
                <thead>
                  <tr>
                    <th className="border border-black px-1 py-1 text-center">
                      No.
                    </th>
                    <th className="border border-black px-1 py-1 text-center">
                      Perolehan Juara
                    </th>
                    <th className="border border-black px-1 py-1 text-center">
                      Keterangan Perlombaan
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {draftWaliKelas.prestasi.length > 0 ? (
                    draftWaliKelas.prestasi.map((item, index) => (
                      <tr key={`${item.perolehan}-${index}`}>
                        <td className="border border-black px-1 py-1 text-center">
                          {index + 1}
                        </td>
                        <td className="border border-black px-1 py-1">
                          {item.perolehan || "-"}
                        </td>
                        <td className="border border-black px-1 py-1">
                          {item.keterangan || "-"}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="border border-black px-1 py-1 text-center">
                        1
                      </td>
                      <td className="border border-black px-1 py-1">-</td>
                      <td className="border border-black px-1 py-1">-</td>
                    </tr>
                  )}
                </tbody>
              </table>

              <div className="mb-1 font-bold uppercase">E. Kehadiran</div>
              <table className="mb-4 w-full border-collapse">
                <thead>
                  <tr>
                    <th className="border border-black px-1 py-1 text-center">
                      Sakit
                    </th>
                    <th className="border border-black px-1 py-1 text-center">
                      Izin
                    </th>
                    <th className="border border-black px-1 py-1 text-center">
                      Tanpa Keterangan
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black px-1 py-1 text-center">
                      {draftWaliKelas.kehadiran.sakit} hari
                    </td>
                    <td className="border border-black px-1 py-1 text-center">
                      {draftWaliKelas.kehadiran.izin} hari
                    </td>
                    <td className="border border-black px-1 py-1 text-center">
                      {draftWaliKelas.kehadiran.tanpaKeterangan} hari
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="mb-1 font-bold uppercase">F. Kenaikan Kelas</div>
              <div className="mb-8 py-2 text-center text-[13px] font-bold">
                {draftWaliKelas.kenaikanKelas || "-"}
              </div>

              <table className="w-full border-collapse">
                <tbody>
                  <tr>
                    <td className="w-1/3 align-top text-center">
                      Orang Tua / Wali
                    </td>
                    <td className="w-1/3 align-top text-center">
                      Mengetahui
                      <br />
                      Kepala Sekolah
                    </td>
                    <td className="w-1/3 align-top text-center">
                      Yogyakarta, {tanggalCetak}
                      <br />
                      Wali Kelas
                    </td>
                  </tr>
                  <tr>
                    <td className="h-20"></td>
                    <td className="h-20"></td>
                    <td className="h-20"></td>
                  </tr>
                  <tr>
                    <td className="text-center">________________</td>
                    <td className="text-center">________________</td>
                    <td className="text-center">________________</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default CetakRaporPage;
