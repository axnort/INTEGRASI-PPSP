import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { ArrowLeft, Download, RefreshCw } from "lucide-react";
import { useAlert } from "../../../hooks/useAlert.js";

import { fetchKelasSaya, getKelasById } from "../../../api/kurikulum/apiKelas.js";
import {
  exportRekapNilaiAkademik,
  fetchRekapNilaiAkademik,
} from "../../../api/kurikulum/apiRaport.js";
import { fetchTahunAjaranAktif, fetchTahunAjaranById } from "../../../api/kurikulum/apiTahunAjaran.js";

import Button from "../../../components/ui/Button.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";

const normalizeSemesterValue = (value, fallback = "") => {
  const normalized = String(value ?? "").trim().toLowerCase();

  if (normalized === "1" || normalized === "ganjil") return "1";
  if (normalized === "2" || normalized === "genap") return "2";

  return fallback;
};

function RekapNilaiAkademikPage() {
  const alert = useAlert();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [resolvedFilters, setResolvedFilters] = useState({
    ID_KELAS: "",
    KODE_TA: "",
    SEMESTER: "",
    kelasLabel: "",
  });
  const [rekapData, setRekapData] = useState(null);
  const [isLoadingContext, setIsLoadingContext] = useState(true);
  const [isLoadingRekap, setIsLoadingRekap] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const initialFilters = useMemo(() => {
    return {
      ID_KELAS: searchParams.get("ID_KELAS") || location.state?.ID_KELAS || "",
      KODE_TA: searchParams.get("KODE_TA") || location.state?.KODE_TA || "",
      SEMESTER: normalizeSemesterValue(searchParams.get("SEMESTER") || location.state?.SEMESTER || ""),
    };
  }, [searchParams, location.state]);

  useEffect(() => {
    let isMounted = true;

    const resolveContext = async () => {
      setIsLoadingContext(true);

      try {
        let kelasSaya = {};
        let taAktif = {};
        let kelasDetail = {};

        if (initialFilters.ID_KELAS) {
          const kelasResponse = await getKelasById(initialFilters.ID_KELAS);
          kelasDetail = kelasResponse?.data ?? {};
        } else {
          const kelasResponse = await fetchKelasSaya();
          kelasSaya = kelasResponse?.data ?? {};
        }

        if (initialFilters.KODE_TA) {
          const taResponse = await fetchTahunAjaranById(initialFilters.KODE_TA);
          taAktif = taResponse?.data ?? {};
        } else {
          const taResponse = await fetchTahunAjaranAktif();
          taAktif = taResponse?.data ?? {};
        }

        if (!isMounted) return;

        const resolvedSemester = normalizeSemesterValue(taAktif?.SEMESTER || taAktif?.semester)
          || initialFilters.SEMESTER
          || "1";

        setResolvedFilters({
          ID_KELAS: initialFilters.ID_KELAS || kelasDetail?.ID_KELAS || kelasSaya?.ID_KELAS || "",
          KODE_TA: initialFilters.KODE_TA || taAktif?.KODE_TA || taAktif?.kode_ta || "",
          SEMESTER: resolvedSemester,
          kelasLabel: location.state?.KODE_KELAS || location.state?.kelas || kelasDetail?.KODE_KELAS || kelasSaya?.KODE_KELAS || "",
        });
      } catch (error) {
        if (!isMounted) return;
        alert.error(error?.response?.data?.message || error?.message || "Gagal menentukan kelas wali.");
      } finally {
        if (isMounted) setIsLoadingContext(false);
      }
    };

    resolveContext();

    return () => {
      isMounted = false;
    };
  }, [initialFilters, location.state, alert]);

  const loadRekap = async () => {
    if (!resolvedFilters.ID_KELAS || !resolvedFilters.KODE_TA) return;

    setIsLoadingRekap(true);

    try {
      const response = await fetchRekapNilaiAkademik(resolvedFilters);
      setRekapData(response);
    } catch (error) {
      setRekapData(null);
      alert.error(error?.response?.data?.message || error?.message || "Gagal memuat rekap nilai akademik.");
    } finally {
      setIsLoadingRekap(false);
    }
  };

  useEffect(() => {
    if (!isLoadingContext && resolvedFilters.ID_KELAS && resolvedFilters.KODE_TA) {
      loadRekap();
    }
  }, [isLoadingContext, resolvedFilters.ID_KELAS, resolvedFilters.KODE_TA, resolvedFilters.SEMESTER]);

  const rows = useMemo(
    () => (Array.isArray(rekapData?.data) ? rekapData.data : []),
    [rekapData]
  );

  const handleExport = async () => {
    setIsExporting(true);

    try {
      const response = await exportRekapNilaiAkademik(resolvedFilters);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `rekap_nilai_kelas_${resolvedFilters.ID_KELAS}_semester_${resolvedFilters.SEMESTER}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      alert.success("Berhasil mengunduh rekap nilai akademik.");
    } catch (error) {
      alert.error(error?.response?.data?.message || error?.message || "Gagal export rekap nilai akademik.");
    } finally {
      setIsExporting(false);
    }
  };

  const mapelColumns = useMemo(() => {
    const map = new Map();

    rows.forEach((row) => {
      const detailMapel = Array.isArray(row?.detail_mapel)
        ? row.detail_mapel
        : [];

      detailMapel.forEach((item) => {
        const kode = item?.KODE_MAPEL || item?.kode_mapel;
        if (!kode) return;

        if (!map.has(kode)) {
          map.set(kode, {
            KODE_MAPEL: kode,
            NAMA_MAPEL: item?.NAMA_MAPEL || item?.nama_mapel || kode,
          });
        }
      });
    });

    return Array.from(map.values());
  }, [rows]);

  const headerMeta = useMemo(() => {
    const first = rows[0] || {};

    return {
      kelas: resolvedFilters.kelasLabel || first?.kelas || location.state?.kelas || "-",
      jumlahSiswa: rows.length,
      kodeTa: resolvedFilters.KODE_TA || "-",
      semester: resolvedFilters.SEMESTER || "-",
    };
  }, [rows, resolvedFilters, location.state]);

  const tableColumns = useMemo(() => {
      const columns = [
          { key: "no", label: "No.", width: "5%" },
          { key: "namaSiswa", label: "Nama Siswa", width: "20%" },
      ];

      mapelColumns.forEach((mapel) => {
          columns.push({
              key: mapel.KODE_MAPEL,
              label: mapel.NAMA_MAPEL,
              width: "auto",
              align: "center"
          });
      });

      columns.push({
          key: "rataRata",
          label: "Rata-rata Semester",
          width: "15%",
          align: "center"
      });

      return columns;
  }, [mapelColumns]);

  const tableRows = useMemo(() => {
      return rows.map((row, index) => {
          const detailMapel = Array.isArray(row?.detail_mapel) ? row.detail_mapel : [];
          const detailMapelByKode = detailMapel.reduce((acc, item) => {
              const kode = item?.KODE_MAPEL || item?.kode_mapel;
              if (kode) acc[kode] = item;
              return acc;
          }, {});

          const tableRow = {
              id: row?.ID_SISWA_KELAS || index,
              no: index + 1,
              namaSiswa: <span className="fw-semibold">{row?.nama_siswa || "-"}</span>,
              rataRata: <span className="fw-bold text-primary">{row?.rata_rata_semester ?? "-"}</span>,
          };

          mapelColumns.forEach((mapel) => {
              const detail = detailMapelByKode[mapel.KODE_MAPEL];
              tableRow[mapel.KODE_MAPEL] = detail?.RATA_RATA_MAPEL ?? detail?.NILAI_AKHIR_MAPEL ?? "-";
          });

          return tableRow;
      });
  }, [rows, mapelColumns]);

  return (
    <div className="p-3 p-lg-4">
      <div className="mx-auto" style={{ maxWidth: "1280px" }}>

      <DataTable
        columns={tableColumns}
        data={tableRows}
        loading={isLoadingRekap || isLoadingContext}
        title={`Rekap Nilai Akademik Kelas ${headerMeta.kelas}`}
        emptyText="Data rekap nilai tidak ditemukan."
        headerActions={(
          <div className="d-flex flex-wrap gap-2 align-items-center w-100 justify-content-between">
            <Button
              type="button"
              variant="outline"
              onClick={handleExport}
              disabled={isExporting || rows.length === 0}
            >
              <div className="flex items-center">
                <Download size={16} className="me-2" />
                {isExporting ? "Mengunduh..." : "Unduh"}
              </div>
            </Button>
          </div>
        )}
      />

      </div>
    </div>
  );
}

export default RekapNilaiAkademikPage;
