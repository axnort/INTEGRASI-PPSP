import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Calculator,
  RefreshCw,
  TrendingDown,
  Trophy,
} from "lucide-react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
  AreaChart,
  Area,
} from "recharts";
import {
  ChevronRight,
  BookOpen,
  Target,
  Activity,
  BarChart3,
} from "lucide-react";

import { useSiswaAuth } from "@/context/SiswaAuthContext.jsx";
import {
  DashboardFilterField,
  DashboardFilterGrid,
  DashboardFilterSection,
  DashboardSearchableSelect,
} from "@/components/kurikulum/DashboardFilterSection.jsx";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/Card.jsx";
import Select from "@/components/ui/Select.jsx";
import { useLessonPlanNotification } from "@/utils/kurikulum/lessonPlanNotification";
import { requestKurikulumBase } from "@/api/kurikulum/api.js";

const fetchDashboardSiswa = async (params = {}) => {
    const buildQueryString = (p = {}) => {
        const searchParams = new URLSearchParams();
        Object.entries(p).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== "") {
                searchParams.set(key, value);
            }
        });
        const queryString = searchParams.toString();
        return queryString ? `?${queryString}` : "";
    };
    return requestKurikulumBase("/dashboard", `/siswa${buildQueryString(params)}`);
};

function formatNumber(value) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return "-";
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(numericValue);
}

function normalizeJenisNilai(value) {
  return String(value || "")
    .trim()
    .replace(/\s+/g, "_")
    .toUpperCase();
}

function orderJenisNilai(value) {
  const normalized = normalizeJenisNilai(value);
  const tpMatch = normalized.match(/^TP_?(\d+)$/);
  if (tpMatch) return Number(tpMatch[1]);
  if (normalized === "NA_SUMATIF") return 20;
  if (normalized === "TES") return 21;
  if (normalized === "NON_TES") return 22;
  if (normalized === "NA_SAS") return 23;
  return 99;
}

function getSemesterOrder(value) {
  const normalized = String(value || "").toLowerCase();
  if (normalized === "ganjil") return 1;
  if (normalized === "genap") return 2;
  return 99;
}

function getTahunAjaranOrder(value) {
  const startYear = Number(String(value || "").match(/\d{4}/)?.[0]);
  return Number.isFinite(startYear) ? startYear : 0;
}

function formatTahunAjaranShort(value) {
  const years = String(value || "").match(/\d{4}/g);
  if (!years?.length) return value || "";
  if (years.length === 1) return years[0].slice(2);
  return `${years[0].slice(2)}/${years[1].slice(2)}`;
}

function buildSemesterTrendData(items = []) {
  return items
    .map((item) => {
      const kodeTa = String(item?.KODE_TA ?? item?.kode_ta ?? "");
      const ta = String(item?.TA ?? item?.ta ?? "");
      const semester = String(item?.SEMESTER ?? item?.semester ?? "");
      const nilai = Number(item?.nilai ?? 0);

      if (!kodeTa && !ta && !semester) return null;

      return {
        kode_ta: kodeTa,
        ta,
        semester,
        label: item?.label || `${ta}${semester ? ` ${semester}` : ""}`.trim(),
        shortLabel: `${formatTahunAjaranShort(ta)} ${semester}`.trim(),
        nilai: Number.isFinite(nilai) ? nilai : 0,
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      const kodeTaOrder = Number(a.kode_ta || 0) - Number(b.kode_ta || 0);
      if (kodeTaOrder !== 0) return kodeTaOrder;

      const taOrder = getTahunAjaranOrder(a.ta) - getTahunAjaranOrder(b.ta);
      if (taOrder !== 0) return taOrder;

      return getSemesterOrder(a.semester) - getSemesterOrder(b.semester);
    })
    .slice(-6);
}

function StatCard({ label, value, icon: Icon, delay = 0 }) {
  return (
    <Card className="boda-summary-card border-0 bg-[var(--color-surface)] shadow-[var(--shadow-elevation-1)]" style={{ animationDelay: `${delay}s` }}>
      <CardBody className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-3">
            <div className="boda-icon-box" aria-hidden="true">
              {Icon ? <Icon size={24} strokeWidth={1.5} /> : null}
            </div>
            <div className="space-y-1">
              <p className="font-body text-[12px] uppercase tracking-[0.08em] text-[var(--color-text-low-emphasis)]">
                {label}
              </p>
              <p className="font-heading text-[28px] font-bold leading-none text-[var(--color-text-high-emphasis)]">
                {value}
              </p>
            </div>
          </div>

          <span className="flex items-center gap-2 text-[12px] text-[var(--color-text-low-emphasis)]">
            {Icon ? (
              <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
            ) : null}
            <span>{label}</span>
          </span>
        </div>
      </CardBody>
    </Card>
  );
}

function SiswaDashboardPage() {
  const siswaAuth = useSiswaAuth();
  const isSiswa = Boolean(siswaAuth?.siswa);
  const { hasNewLessonPlan } = useLessonPlanNotification();

  const [nilaiData, setNilaiData] = useState([]);
  const [semesterTrendData, setSemesterTrendData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedSemester, setSelectedSemester] = useState("");
  const [detailMapel, setDetailMapel] = useState([]);
  const [availableTa, setAvailableTa] = useState([]);
  const [selectedTa, setSelectedTa] = useState("");
  const [selectedMapel, setSelectedMapel] = useState(null);

  const loadNilaiSiswa = useCallback(async (filters = {}, options = {}) => {
    try {
      setLoading(true);
      setErrorMessage("");

      console.log("[Dashboard] Fetching with filters:", filters);
      const result = await fetchDashboardSiswa(filters);
      console.log("[Dashboard] API Response:", result);

      // Extract nilai_per_semester from response
      const response = Array.isArray(result?.data?.charts?.nilai_per_semester)
        ? result.data.charts.nilai_per_semester
        : [];

      console.log(
        "[Dashboard] Parsed response:",
        response,
        "length:",
        response.length,
      );

      // Transform response data
      const transformed = response.map((item) => ({
        kode_ta: String(item?.KODE_TA ?? item?.kode_ta ?? ""),
        ta: item?.TA ?? item?.ta ?? "",
        semester: item?.SEMESTER ?? item?.semester ?? "",
        label: item?.label ?? "",
        nilai: Number(item?.nilai ?? 0) || 0,
        detail_mapel: Array.isArray(item?.detail_mapel)
          ? item.detail_mapel.map((m) => ({
              ...m,
              komponen: m.KOMPONEN_NILAI || [],
              tren: m.TREN_NILAI || [],
            }))
          : [],
      }));

      console.log("[Dashboard] Transformed data:", transformed);
      setNilaiData(transformed);

      if (options.updateTrend) {
        setSemesterTrendData(buildSemesterTrendData(transformed));
      }

      // Set available_ta from response
      if (Array.isArray(result?.data?.available_ta)) {
        console.log(
          "[Dashboard] Setting available_ta:",
          result.data.available_ta,
        );
        setAvailableTa(result.data.available_ta);
      }

      if (transformed.length === 0) {
        setDetailMapel([]);
      }
    } catch (error) {
      console.error("[Dashboard] Error fetching data:", error);
      setNilaiData([]);
      setDetailMapel([]);
      if (options.updateTrend) {
        setSemesterTrendData([]);
      }

      if (error?.response?.status === 401) {
        setErrorMessage("Sesi telah berakhir. Silakan login kembali.");
        localStorage.removeItem("token");
        window.location.href = "/login";
      } else {
        setErrorMessage(
          error?.response?.data?.message ||
            error?.message ||
            "Gagal memuat data nilai.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load - load data on mount WITHOUT filters to get available_ta
  useEffect(() => {
    console.log("[Dashboard] Initial load");
    const timer = setTimeout(() => {
      loadNilaiSiswa({}, { updateTrend: true });
    }, 0);
    return () => clearTimeout(timer);
  }, [loadNilaiSiswa]);

  // Re-load when filters change
  useEffect(() => {
    if (selectedTa && selectedSemester) {
      console.log(
        "[Dashboard] Filter changed - reloading with TA:",
        selectedTa,
        "SEMESTER:",
        selectedSemester,
      );
      const timer = setTimeout(() => {
        loadNilaiSiswa({
          TA: selectedTa,
          SEMESTER: selectedSemester,
        });
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [loadNilaiSiswa, selectedTa, selectedSemester]);

  const handleSemesterChange = (newSem) => {
    setSelectedSemester(newSem);
  };

  useEffect(() => {
    if (!nilaiData.length) {
      const timer = setTimeout(() => {
        setDetailMapel([]);
        setSelectedMapel(null);
      }, 0);
      return () => clearTimeout(timer);
    }

    const semesterItem =
      nilaiData.find(
        (item) =>
          String(item.ta) === String(selectedTa) &&
          String(item.semester) === String(selectedSemester),
      ) || null;

    const mapels = semesterItem?.detail_mapel || [];
    
    const timer = setTimeout(() => {
      setDetailMapel(mapels);

      setSelectedMapel((currentMapel) => {
        if (mapels.length === 0) return null;
        if (!currentMapel) return mapels[0];
        return (
          mapels.find((m) => m.KODE_MAPEL === currentMapel.KODE_MAPEL) || null
        );
      });
    }, 0);
    return () => clearTimeout(timer);
  }, [nilaiData, selectedTa, selectedSemester]);

  useEffect(() => {
    console.log(
      "[Dashboard] availableTa changed:",
      availableTa,
      "selectedTa:",
      selectedTa,
    );
    if (availableTa.length > 0 && !selectedTa) {
      // Auto-select the latest TA record
      const latest = availableTa[0];
      if (latest) {
        console.log(
          "[Dashboard] Auto-selecting TA:",
          latest.TA,
          "SEMESTER:",
          latest.SEMESTER,
        );
        const timer = setTimeout(() => {
          setSelectedTa(latest.TA);
          setSelectedSemester(latest.SEMESTER);
        }, 0);
        return () => clearTimeout(timer);
      }
    }
  }, [availableTa, selectedTa]);

  const tahunAjaranOptions = useMemo(() => {
    const seen = new Set();
    return availableTa
      .filter((item) => {
        if (!item?.TA || seen.has(item.TA)) return false;
        seen.add(item.TA);
        return true;
      })
      .map((item) => ({
        value: item.TA,
        label: item.TA,
      }));
  }, [availableTa]);

  const semesterOptions = useMemo(() => {
    const semesters = availableTa
      .filter((item) => !selectedTa || item?.TA === selectedTa)
      .map((item) => item?.SEMESTER)
      .filter(Boolean);

    const uniqueSemesters = Array.from(new Set(semesters));
    const fallbackSemesters =
      uniqueSemesters.length > 0 ? uniqueSemesters : ["Ganjil", "Genap"];

    return fallbackSemesters
      .sort((a, b) => getSemesterOrder(a) - getSemesterOrder(b))
      .map((semester) => ({
        value: semester,
        label: semester,
      }));
  }, [availableTa, selectedTa]);

  const rataRataNilai = useMemo(() => {
    if (!nilaiData.length) return "-";
    const total = nilaiData.reduce(
      (sum, item) => sum + (Number(item.nilai) || 0),
      0,
    );
    return formatNumber(total / nilaiData.length);
  }, [nilaiData]);

  const nilaiTertinggi = useMemo(() => {
    if (!nilaiData.length) return "-";
    return formatNumber(
      Math.max(...nilaiData.map((item) => Number(item.nilai) || 0)),
    );
  }, [nilaiData]);

  const nilaiTerendah = useMemo(() => {
    if (!nilaiData.length) return "-";
    return formatNumber(
      Math.min(...nilaiData.map((item) => Number(item.nilai) || 0)),
    );
  }, [nilaiData]);



  const comparisonSemesterData = useMemo(() => {
    return semesterTrendData
      .filter((item) => !selectedTa || item.ta === selectedTa)
      .sort((a, b) => getSemesterOrder(a.semester) - getSemesterOrder(b.semester))
      .map((item) => ({
        ...item,
        label: item.semester,
      }));
  }, [semesterTrendData, selectedTa]);

  const handleTahunAjaranChange = (val) => {
    const selected = availableTa.find((t) => t.TA === val);
    setSelectedTa(val);
    setSelectedSemester((currentSemester) =>
      availableTa.some(
        (t) => t.TA === val && t.SEMESTER === currentSemester,
      )
        ? currentSemester
        : selected?.SEMESTER || "",
    );
  };

  return (
    <div className="min-h-screen bg-[var(--color-background-default)] text-[var(--color-text-high-emphasis)]">
      <style>{`
        .font-heading { font-family: var(--font-heading); }
        .font-body    { font-family: var(--font-body); }

        /* Summary card */
        .boda-summary-card {
          position: relative;
          box-shadow: var(--shadow-elevation-1);
          transition: transform 150ms ease-in-out, box-shadow 150ms ease-in-out;
          animation: bodaFadeUp 250ms ease-out both;
        }
        .boda-summary-card::before {
          content: "";
          position: absolute;
          inset: 0 0 auto 0;
          height: 3px;
          border-radius: var(--radius-boda-lg) var(--radius-boda-lg) 0 0;
          background: var(--color-brand-primary-500);
        }
        .boda-summary-card:hover {
          transform: translateY(-2px);
          box-shadow: var(--shadow-elevation-2);
        }

        /* Icon box */
        .boda-icon-box {
          display: grid;
          width: 40px;
          height: 40px;
          place-items: center;
          border-radius: var(--radius-boda-md);
          background: rgba(38, 95, 156, 0.1);
          color: var(--color-brand-primary-500);
        }

        @keyframes bodaFadeUp {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: var(--color-border-subtle);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: var(--color-text-disabled);
        }
      `}</style>
      <div className="space-y-6 p-4 md:p-6">
        {!isSiswa && (
          <Link
            to="/dashboard"
            className="inline-flex w-fit items-center rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 py-2 text-sm font-semibold text-[var(--color-text-high-emphasis)] shadow-sm transition hover:bg-[var(--color-surface-subtle)]"
          >
            <ArrowLeft size={16} />
            Kembali
          </Link>
        )}

        {isSiswa && hasNewLessonPlan && (
          <div className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50/50 p-4 shadow-sm transition-all duration-300 hover:shadow-md md:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500 text-white shadow-md shadow-blue-500/10">
                  <BookOpen size={20} className="animate-bounce" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800">
                    Lesson Plan Baru Tersedia!
                  </h4>
                  <p className="mt-0.5 text-xs font-normal text-slate-600">
                    Rencana pelaksanaan pembelajaran baru telah diterbitkan untuk kelas Anda. Tinjau materi dan topik belajar terbaru sekarang.
                  </p>
                </div>
              </div>
              <Link
                to="/siswa/lesson-plan"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-600/10 transition-all hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-600/20 active:scale-[0.98]"
              >
                Lihat Lesson Plan
                <ChevronRight size={14} />
              </Link>
            </div>
          </div>
        )}

        {errorMessage ? (
          <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() =>
                loadNilaiSiswa({
                  TA: selectedTa || undefined,
                  SEMESTER: selectedSemester || undefined,
                })
              }
              className="flex items-center gap-1 rounded-lg bg-rose-100 px-3 py-1.5 text-xs font-semibold hover:bg-rose-200"
            >
              <RefreshCw size={12} />
              Coba lagi
            </button>
          </div>
        ) : null}

        {loading ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[...Array(3)].map((_, index) => (
                <div
                  key={index}
                  className="h-24 animate-pulse rounded-2xl bg-[var(--color-surface-subtle)]"
                />
              ))}
            </div>
            <div className="grid gap-4 xl:grid-cols-2">
              {[...Array(2)].map((_, index) => (
                <div
                  key={index}
                  className="h-72 animate-pulse rounded-2xl bg-[var(--color-surface-subtle)]"
                />
              ))}
            </div>
          </div>
        ) : nilaiData.length === 0 ? (
          <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-8 text-center shadow-sm">
            <p className="text-sm text-[var(--color-text-low-emphasis)]">
              Belum ada data nilai untuk ditampilkan.
            </p>
          </div>
        ) : (
          <>
            <DashboardFilterSection>
              <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div>
                  <h2 className="text-base font-bold text-[var(--color-text-high-emphasis)]">
                    Filter Periode
                  </h2>
                  <p className="text-sm text-[var(--color-text-low-emphasis)]">
                    Berlaku untuk ringkasan, komparasi, dan eksplorasi detail nilai.
                  </p>
                </div>

                <DashboardFilterGrid className="xl:max-w-[520px]">
                  <DashboardFilterField label="Tahun Ajaran">
                    <DashboardSearchableSelect
                      id="filter-tahun-ajaran"
                      value={selectedTa}
                      onChange={handleTahunAjaranChange}
                      options={tahunAjaranOptions}
                      placeholder="Pilih Tahun Ajaran..."
                    />
                  </DashboardFilterField>

                  <DashboardFilterField label="Semester">
                    <Select
                      id="filter-semester"
                      value={selectedSemester}
                      onChange={(e) => handleSemesterChange(e.target.value)}
                    >
                      {semesterOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                  </DashboardFilterField>
                </DashboardFilterGrid>
              </div>
            </DashboardFilterSection>

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <StatCard
                label="Rata-rata Nilai"
                value={rataRataNilai}
                icon={Calculator}
                delay={0}
              />
              <StatCard
                label="Nilai Tertinggi"
                value={nilaiTertinggi}
                icon={Trophy}
                delay={0.08}
              />
              <StatCard
                label="Nilai Terendah"
                value={nilaiTerendah}
                icon={TrendingDown}
                delay={0.16}
              />
            </section>

            <section className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-[var(--color-text-high-emphasis)] md:text-xl">
                  Grafik Nilai Semester
                </h2>
                <p className="text-sm text-[var(--color-text-low-emphasis)]">
                  Pantau nilai rata-rata semester yang sudah tersedia.
                </p>
              </div>

              <div className="grid gap-4 xl:grid-cols-2">
                <Card className="min-w-0 rounded-[var(--radius-boda-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-elevation-1)]">
                  <CardHeader className="space-y-1 p-5 pb-0">
                    <CardTitle className="flex items-center gap-3 text-[16px] font-medium text-[var(--color-text-high-emphasis)]">
                      <Activity size={24} strokeWidth={1.5} aria-hidden="true" />
                      <span>Nilai Per Semester</span>
                    </CardTitle>
                    <p className="text-[12px] text-[var(--color-text-low-emphasis)]">
                      Tren nilai rata-rata hingga enam semester terakhir.
                    </p>
                  </CardHeader>
                  <CardBody className="p-5 pt-4">
                    <div className="min-w-0 h-[300px]">
                      {semesterTrendData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={semesterTrendData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis
                              dataKey="shortLabel"
                              tick={{ fontSize: 11 }}
                              interval={0}
                            />
                            <YAxis domain={[0, 100]} />
                            <Tooltip
                              formatter={(value) => [
                                formatNumber(value),
                                "Nilai",
                              ]}
                              labelFormatter={(_, payload) =>
                                payload?.[0]?.payload?.label || ""
                              }
                            />
                            <Legend />
                            <Line
                              type="monotone"
                              dataKey="nilai"
                              name="Rata-rata nilai"
                              stroke="#3b82f6"
                              strokeWidth={2}
                              dot={{ r: 4 }}
                              activeDot={{ r: 6 }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex h-full items-center justify-center rounded-2xl bg-gray-50 text-sm text-gray-400">
                          Data tren semester belum tersedia.
                        </div>
                      )}
                    </div>
                  </CardBody>
                </Card>

                <Card className="min-w-0 rounded-[var(--radius-boda-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-elevation-1)]">
                  <CardHeader className="space-y-1 p-5 pb-0">
                    <CardTitle className="flex items-center gap-3 text-[16px] font-medium text-[var(--color-text-high-emphasis)]">
                      <BarChart3 size={24} strokeWidth={1.5} aria-hidden="true" />
                      <span>Komparasi Nilai Semester</span>
                    </CardTitle>
                    <p className="text-[12px] text-[var(--color-text-low-emphasis)]">
                      Perbandingan nilai rata-rata semester dalam tahun ajaran terpilih.
                    </p>
                  </CardHeader>
                  <CardBody className="p-5 pt-4">
                    <div className="min-w-0 h-[300px]">
                      {comparisonSemesterData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={comparisonSemesterData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="label" interval={0} />
                            <YAxis domain={[0, 100]} />
                            <Tooltip
                              formatter={(value) => [
                                formatNumber(value),
                                "Nilai",
                              ]}
                              labelFormatter={(_, payload) =>
                                payload?.[0]?.payload?.label || ""
                              }
                            />
                            <Legend />
                            <Bar
                              dataKey="nilai"
                              name="Rata-rata nilai"
                              fill="#10b981"
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex h-full items-center justify-center rounded-2xl bg-gray-50 text-sm text-gray-400">
                          Data komparasi semester belum tersedia.
                        </div>
                      )}
                    </div>
                  </CardBody>
                </Card>
              </div>
            </section>

            <section className="space-y-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-brand-primary-500)] text-white shadow-lg shadow-blue-500/20">
                    <BarChart3 size={24} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[var(--color-text-high-emphasis)] md:text-xl">
                      Eksplorasi Detail Nilai
                    </h2>
                    <p className="text-sm text-[var(--color-text-low-emphasis)]">
                      Analisis mendalam per mata pelajaran dan komponen nilai.
                    </p>
                  </div>
                </div>
              </div>

              {detailMapel.length > 0 ? (
                <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
                  <div className="space-y-3">
                    <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[var(--color-text-low-emphasis)] px-1">
                      Daftar Mata Pelajaran
                    </h3>
                    <div className="max-h-[440px] space-y-2 overflow-y-auto pr-2 custom-scrollbar">
                      {detailMapel.map((item) => {
                        const isActive =
                          selectedMapel?.KODE_MAPEL === item.KODE_MAPEL;
                        const score = Number(item.RATA_RATA_MAPEL ?? 0);

                        return (
                          <button
                            key={item.KODE_MAPEL}
                            onClick={() => setSelectedMapel(item)}
                            className={`group flex w-full items-center justify-between rounded-2xl border p-4 transition-all duration-200 ${
                              isActive
                                ? "border-[var(--color-brand-primary-500)] bg-blue-50/50 shadow-md ring-1 ring-[var(--color-brand-primary-500)]"
                                : "border-[var(--color-border-subtle)] bg-[var(--color-surface)] hover:border-[var(--color-brand-primary-300)] hover:shadow-sm"
                            }`}
                            style={{ textAlign: "left" }}
                          >
                            <div className="flex items-center gap-4 w-full min-w-0" style={{ textAlign: "left" }}>
                              <div
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                                  isActive
                                    ? "bg-[var(--color-brand-primary-500)] text-white"
                                    : "bg-[var(--color-surface-subtle)] text-[var(--color-text-low-emphasis)] group-hover:bg-blue-100 group-hover:text-[var(--color-brand-primary-500)]"
                                }`}
                              >
                                <BookOpen size={20} />
                              </div>
                              <div className="min-w-0 flex-1" style={{ textAlign: "left" }}>
                                <p
                                  className={`truncate text-sm font-bold ${isActive ? "text-[var(--color-brand-primary-700)]" : "text-[var(--color-text-high-emphasis)]"}`}
                                  style={{ textAlign: "left" }}
                                >
                                  {item.NAMA_MAPEL}
                                </p>
                                <p 
                                  className="text-[10px] font-medium uppercase tracking-tight text-[var(--color-text-low-emphasis)]"
                                  style={{ textAlign: "left" }}
                                >
                                  {item.KODE_MAPEL}
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                              <span
                                className={`text-lg font-black leading-none ${
                                  score >= 75
                                    ? "text-emerald-600"
                                    : score >= 60
                                      ? "text-amber-500"
                                      : "text-rose-500"
                                }`}
                              >
                                {formatNumber(score)}
                              </span>
                              <ChevronRight
                                size={14}
                                className={`transition-transform duration-300 ${isActive ? "translate-x-1 text-[var(--color-brand-primary-500)]" : "text-gray-300"}`}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-6">
                    {selectedMapel ? (
                      <>
                        <div className="grid gap-6 sm:grid-cols-2">
                          <Card className="min-w-0 rounded-[var(--radius-boda-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-elevation-1)]">
                            <CardHeader className="space-y-1 p-5 pb-0">
                              <CardTitle className="flex items-center gap-3 text-[16px] font-medium text-[var(--color-text-high-emphasis)]">
                                <Target size={24} strokeWidth={1.5} aria-hidden="true" />
                                <span>Komponen Nilai</span>
                              </CardTitle>
                              <p className="text-[12px] text-[var(--color-text-low-emphasis)]">
                                Detail nilai harian (TP) dan akhir semester (SAS).
                              </p>
                            </CardHeader>
                            <CardBody className="p-5 pt-4">
                              <div className="min-w-0 h-[320px] w-full py-2">
                                {selectedMapel.komponen?.length > 0 ? (
                                  (() => {
                                    const sortedKomponen = [
                                      ...selectedMapel.komponen,
                                    ].sort(
                                      (a, b) =>
                                        orderJenisNilai(a.jenis) -
                                        orderJenisNilai(b.jenis),
                                    );

                                    return (
                                      <ResponsiveContainer
                                        width="100%"
                                        height="100%"
                                      >
                                        <BarChart
                                          layout="vertical"
                                          data={sortedKomponen}
                                          margin={{
                                            left: 40,
                                            right: 30,
                                            top: 10,
                                            bottom: 10,
                                          }}
                                        >
                                          <defs>
                                            <linearGradient
                                              id="barGrad"
                                              x1="0"
                                              y1="0"
                                              x2="1"
                                              y2="0"
                                            >
                                              <stop
                                                offset="0%"
                                                stopColor="#3b82f6"
                                                stopOpacity={0.8}
                                              />
                                              <stop
                                                offset="100%"
                                                stopColor="#2563eb"
                                                stopOpacity={1}
                                              />
                                            </linearGradient>
                                            <linearGradient
                                              id="sasGrad"
                                              x1="0"
                                              y1="0"
                                              x2="1"
                                              y2="0"
                                            >
                                              <stop
                                                offset="0%"
                                                stopColor="#f59e0b"
                                                stopOpacity={0.8}
                                              />
                                              <stop
                                                offset="100%"
                                                stopColor="#d97706"
                                                stopOpacity={1}
                                              />
                                            </linearGradient>
                                          </defs>
                                          <CartesianGrid
                                            strokeDasharray="3 3"
                                            horizontal={false}
                                            stroke="#f1f5f9"
                                          />
                                          <XAxis
                                            type="number"
                                            domain={[0, 100]}
                                            hide
                                          />
                                          <YAxis
                                            dataKey="jenis"
                                            type="category"
                                            width={60}
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{
                                              fontSize: 11,
                                              fontWeight: 700,
                                              fill: "var(--color-text-low-emphasis)",
                                            }}
                                          />
                                          <Tooltip
                                            cursor={{ fill: "#f8fafc" }}
                                            contentStyle={{
                                              borderRadius: "12px",
                                              border: "none",
                                              boxShadow:
                                                "0 10px 15px -3px rgba(0,0,0,0.1)",
                                              fontSize: "12px",
                                              fontWeight: "bold",
                                            }}
                                          />
                                          <Bar
                                            dataKey="nilai"
                                            radius={[0, 8, 8, 0]}
                                            barSize={18}
                                          >
                                            {sortedKomponen.map(
                                              (entry, index) => (
                                                <Cell
                                                  key={`cell-${index}`}
                                                  fill={
                                                    normalizeJenisNilai(
                                                      entry.jenis,
                                                    ) === "NA_SAS"
                                                      ? "url(#sasGrad)"
                                                      : "url(#barGrad)"
                                                  }
                                                />
                                              ),
                                            )}
                                          </Bar>
                                        </BarChart>
                                      </ResponsiveContainer>
                                    );
                                  })()
                                ) : (
                                  <div className="flex h-full items-center justify-center rounded-2xl bg-gray-50 text-xs text-gray-400 font-medium">
                                    Data komponen belum tersedia.
                                  </div>
                                )}
                              </div>
                            </CardBody>
                          </Card>

                          <Card className="min-w-0 rounded-[var(--radius-boda-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-elevation-1)]">
                            <CardHeader className="space-y-1 p-5 pb-0">
                              <CardTitle className="flex items-center gap-3 text-[16px] font-medium text-[var(--color-text-high-emphasis)]">
                                <Activity size={24} strokeWidth={1.5} aria-hidden="true" />
                                <span>Tren Nilai Mapel</span>
                              </CardTitle>
                              <p className="text-[12px] text-[var(--color-text-low-emphasis)]">
                                Perkembangan nilai mata pelajaran ini antar semester.
                              </p>
                            </CardHeader>
                            <CardBody className="p-5 pt-4">
                              <div className="min-w-0 h-[320px] w-full py-2">
                                {selectedMapel.tren?.length > 0 ? (
                                  <ResponsiveContainer
                                    width="100%"
                                    height="100%"
                                  >
                                    <AreaChart
                                      data={selectedMapel.tren}
                                      margin={{
                                        top: 10,
                                        right: 10,
                                        left: -20,
                                        bottom: 0,
                                      }}
                                    >
                                      <defs>
                                        <linearGradient
                                          id="colorTrend"
                                          x1="0"
                                          y1="0"
                                          x2="0"
                                          y2="1"
                                        >
                                          <stop
                                            offset="5%"
                                            stopColor="#10b981"
                                            stopOpacity={0.3}
                                          />
                                          <stop
                                            offset="95%"
                                            stopColor="#10b981"
                                            stopOpacity={0}
                                          />
                                        </linearGradient>
                                      </defs>
                                      <CartesianGrid
                                        strokeDasharray="3 3"
                                        vertical={false}
                                        stroke="#f1f5f9"
                                      />
                                      <XAxis
                                        dataKey="semester"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{
                                          fontSize: 10,
                                          fontWeight: 600,
                                        }}
                                        format={(val) => `Sem ${val}`}
                                      />
                                      <YAxis
                                        domain={[0, 100]}
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{
                                          fontSize: 10,
                                          fontWeight: 600,
                                        }}
                                      />
                                      <Tooltip
                                        contentStyle={{
                                          borderRadius: "12px",
                                          border: "none",
                                          boxShadow:
                                            "0 10px 15px -3px rgba(0,0,0,0.1)",
                                        }}
                                        labelFormatter={(val, items) =>
                                          `TA: ${items[0]?.payload?.ta} - Semester ${val}`
                                        }
                                      />
                                      <Area
                                        type="monotone"
                                        dataKey="nilai"
                                        stroke="#10b981"
                                        strokeWidth={3}
                                        fillOpacity={1}
                                        fill="url(#colorTrend)"
                                        dot={{
                                          r: 4,
                                          fill: "#10b981",
                                          strokeWidth: 2,
                                          stroke: "#fff",
                                        }}
                                        activeDot={{ r: 6, strokeWidth: 0 }}
                                      />
                                    </AreaChart>
                                  </ResponsiveContainer>
                                ) : (
                                  <div className="flex h-full items-center justify-center rounded-2xl bg-gray-50 text-xs text-gray-400 font-medium">
                                    Data tren belum tersedia.
                                  </div>
                                )}
                              </div>
                            </CardBody>
                          </Card>
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full min-h-[400px] rounded-3xl border-2 border-dashed border-gray-200 bg-gray-50/50 text-center p-8">
                        <div className="h-20 w-20 flex items-center justify-center rounded-full bg-white shadow-sm mb-4">
                          <Target size={32} className="text-gray-300" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-500">
                          Pilih Mata Pelajaran
                        </h3>
                        <p className="text-sm text-gray-400 mt-1 max-w-[280px]">
                          Pilih salah satu mata pelajaran di samping untuk melihat analisis detail nilainya.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-3xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 py-16 text-center shadow-sm">
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[var(--color-surface-subtle)] text-[var(--color-text-low-emphasis)]">
                    <BookOpen size={32} />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[var(--color-text-high-emphasis)]">
                    Tidak Ada Data Nilai
                  </h3>
                  <p className="mt-1 text-sm text-[var(--color-text-low-emphasis)]">
                    Belum ada daftar mata pelajaran untuk periode ini.
                  </p>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}

export default SiswaDashboardPage;
