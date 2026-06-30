import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  RefreshCw,
  School,
  Users,
} from "lucide-react";
import PageContainer from "@/components/ui/PageContainer.jsx";
import {
  DashboardFilterField,
  DashboardFilterGrid,
  DashboardFilterSection,
  DashboardSearchableSelect,
  DashboardSimpleSelect,
} from "@/components/kurikulum/DashboardFilterSection.jsx";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
} from "recharts";
import { fetchDashboardWaliKelas } from "@/api/kurikulum/apiDashboard";
import { fetchTahunAjaran } from "@/api/kurikulum/apiTahunAjaran.js";

function formatNumber(value) {
  return new Intl.NumberFormat("id-ID").format(Number(value) || 0);
}

function truncateName(name = "") {
  const parts = String(name).trim().split(" ").filter(Boolean);
  return parts.slice(0, 2).join(" ");
}

function normalizeSemesterValue(value) {
  if (String(value).toLowerCase() === "genap" || String(value) === "2") return "2";
  return "1";
}

function SummaryCard({ label, value, icon, subtitle, delay = 0 }) {
  const IconComponent = icon;

  return (
    <article
      className="boda-summary-card rounded-[var(--radius-boda-lg)] bg-[var(--color-surface)] p-4"
      style={{ animationDelay: `${delay}s` }}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-3">
          <div className="boda-icon-box" aria-hidden="true">
            <IconComponent size={24} strokeWidth={1.5} />
          </div>
          <div className="space-y-1">
            <p className="font-body text-[12px] uppercase tracking-[0.08em] text-[var(--color-text-low-emphasis)]">
              {label}
            </p>
            <p className="font-heading text-[28px] font-bold leading-none text-[var(--color-text-analytic)]">
              {value}
            </p>
          </div>
        </div>

        <span className="flex items-center gap-2 text-[12px] text-[var(--color-text-low-emphasis)]">
          <IconComponent size={20} strokeWidth={1.5} aria-hidden="true" />
          <span>{subtitle ?? label}</span>
        </span>
      </div>
    </article>
  );
}

function PanelCard({ title, subtitle, children, action }) {
  return (
    <section className="rounded-[var(--radius-boda-lg)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-elevation-1)]">
      <div className="mb-5 space-y-1">
        <h2 className="flex items-center gap-3 text-[14px] font-medium text-[var(--color-text-high-emphasis)] md:text-[16px]">
          <CheckCircle2 size={20} strokeWidth={1.5} aria-hidden="true" />
          <span>{title}</span>
        </h2>
        <p className="text-[12px] text-[var(--color-text-low-emphasis)]">{subtitle}</p>
      </div>
      {action ? <div className="mb-5">{action}</div> : null}
      {children}
    </section>
  );
}

function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [kelasInfo, setKelasInfo] = useState(null);
  const [tahunAjaranAktif, setTahunAjaranAktif] = useState(null);
  const [semesterAktif, setSemesterAktif] = useState(1);
  const [tahunAjaranRows, setTahunAjaranRows] = useState([]);
  const [selectedTa, setSelectedTa] = useState("");
  const [selectedSemester, setSelectedSemester] = useState("1");
  const [filtersInitialized, setFiltersInitialized] = useState(false);
  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState(null);

  const loadDashboard = useCallback(async (params = {}) => {
    try {
      setLoading(true);
      setMessage("");
      const res = await fetchDashboardWaliKelas(params);

      if (!res) return;

      setKelasInfo(res.kelas ?? null);
      setTahunAjaranAktif(res.tahun_ajaran_aktif ?? null);
      setSemesterAktif(Number(res.semester ?? 1));

      const mapped = (res.data ?? []).map((item) => ({
        id: String(item.ID_SISWA_KELAS ?? ""),
        idSiswaTetap: item.ID_SISWA_TETAP,
        name: item.NAMA_SISWA ?? "-",
        nisn: item.NISN ?? "-",
        gender: item.GENDER ?? "-",
        finalAverage: item.rata_rata_semester ?? null,
        subjects: Object.fromEntries(
          (item.detail_mapel ?? []).map((m) => [m.NAMA_MAPEL, m.RATA_RATA_MAPEL]),
        ),
      }));

      setStudents(mapped);

      const firstWithNilai = mapped.find((s) => s.finalAverage !== null);
      const autoSelect = firstWithNilai ?? mapped[0] ?? null;
      setSelectedStudentId(autoSelect ? autoSelect.id : null);
    } catch (err) {
      console.error(err);
      const status = err?.status ?? err?.response?.status;
      if (status === 401) {
        setMessage("Sesi habis. Silakan login kembali.");
      } else if (status === 403) {
        setMessage("Akses ditolak.");
      } else {
        setMessage("Gagal memuat data dashboard. Coba refresh halaman.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const res = await fetchTahunAjaran({ per_page: 100 });
        setTahunAjaranRows(Array.isArray(res?.data) ? res.data : []);
      } catch (err) {
        console.error(err);
      }
    };

    loadFilterOptions();
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (filtersInitialized) return;
    if (!tahunAjaranAktif || tahunAjaranRows.length === 0) return;

    setSelectedTa(tahunAjaranAktif.TA || "");
    setSelectedSemester(normalizeSemesterValue(tahunAjaranAktif.SEMESTER));
    setFiltersInitialized(true);
  }, [filtersInitialized, tahunAjaranAktif, tahunAjaranRows]);

  const resolvedTahunAjaran = useMemo(() => {
    if (!selectedTa) return null;

    return (
      tahunAjaranRows.find(
        (item) =>
          item?.TA === selectedTa &&
          normalizeSemesterValue(item?.SEMESTER) === normalizeSemesterValue(selectedSemester),
      ) ?? null
    );
  }, [selectedSemester, selectedTa, tahunAjaranRows]);

  const currentFilterParams = useMemo(
    () => ({
      TA: selectedTa || undefined,
      KODE_TA: resolvedTahunAjaran?.KODE_TA || tahunAjaranAktif?.KODE_TA || undefined,
      SEMESTER: selectedSemester || undefined,
    }),
    [resolvedTahunAjaran?.KODE_TA, selectedSemester, selectedTa, tahunAjaranAktif?.KODE_TA],
  );

  useEffect(() => {
    if (!filtersInitialized) return;
    loadDashboard(currentFilterParams);
  }, [filtersInitialized, currentFilterParams, loadDashboard]);

  const genderCounts = useMemo(
    () =>
      students.reduce(
        (acc, s) => {
          s.gender === "P" ? acc.P++ : acc.L++;
          return acc;
        },
        { P: 0, L: 0 },
      ),
    [students],
  );

  const nilaiDistribution = useMemo(() => {
    const buckets = { "< 70": 0, "70 - 79": 0, "80 - 89": 0, "90 - 100": 0 };
    students.forEach((s) => {
      const v = s.finalAverage;
      if (v == null) return;
      if (v < 70) buckets["< 70"]++;
      else if (v < 80) buckets["70 - 79"]++;
      else if (v < 90) buckets["80 - 89"]++;
      else buckets["90 - 100"]++;
    });
    return { labels: Object.keys(buckets), counts: Object.values(buckets) };
  }, [students]);

  const top10 = useMemo(
    () =>
      [...students]
        .filter((s) => s.finalAverage !== null)
        .sort((a, b) => b.finalAverage - a.finalAverage)
        .slice(0, 10),
    [students],
  );

  const avgAll = useMemo(() => {
    const withNilai = students.filter((s) => s.finalAverage !== null);
    if (!withNilai.length) return "-";
    return (
      withNilai.reduce((total, siswa) => total + (siswa.finalAverage ?? 0), 0) / withNilai.length
    ).toFixed(2);
  }, [students]);

  const kelasKode =
    String(
      kelasInfo?.KODE_KELAS ??
        kelasInfo?.kode_kelas ??
        kelasInfo?.NAMA_KELAS ??
        kelasInfo?.nama_kelas ??
        kelasInfo?.KELAS ??
        kelasInfo?.kelas ??
        "-",
    ).trim() || "-";
  const semesterLabel = semesterAktif ? `Semester ${semesterAktif}` : "-";

  const tahunAjaranOptions = useMemo(() => {
    const seen = new Set();
    return tahunAjaranRows
      .filter((item) => {
        if (!item?.TA || seen.has(item.TA)) return false;
        seen.add(item.TA);
        return true;
      })
      .map((item) => ({
        label: item.TA,
        value: item.TA,
      }));
  }, [tahunAjaranRows]);

  const selectedStudent = useMemo(
    () => students.find((student) => String(student.id) === String(selectedStudentId)) ?? null,
    [students, selectedStudentId],
  );

  const genderPieData = useMemo(
    () => [
      { label: "Perempuan", value: genderCounts.P, color: "#5B8DEF" },
      { label: "Laki-laki", value: genderCounts.L, color: "#F59E0B" },
    ],
    [genderCounts],
  );

  const nilaiDistBarData = useMemo(
    () =>
      nilaiDistribution.labels.map((label, index) => ({
        label,
        value: nilaiDistribution.counts[index] ?? 0,
      })),
    [nilaiDistribution],
  );

  const top10BarData = useMemo(
    () =>
      top10.map((student) => ({
        label: truncateName(student.name),
        value: student.finalAverage ?? 0,
      })),
    [top10],
  );

  const subjectBarData = useMemo(() => {
    const subjects = Object.entries(selectedStudent?.subjects ?? {});
    return subjects.map(([label, value]) => ({
      label,
      value: value ?? 0,
    }));
  }, [selectedStudent]);

  const summaryCards = [
    { label: "Total Siswa", value: formatNumber(students.length), icon: Users, subtitle: "Siswa" },
    { label: "Rata-rata Kelas", value: avgAll, icon: BarChart3, subtitle: "Nilai" },
    { label: "Kode Kelas", value: kelasKode, icon: School, subtitle: "Wali Kelas" },
  ];

  return (
    <div className="min-h-screen bg-[var(--color-background-default)] text-[var(--color-text-high-emphasis)]">
      <style>{`
        .font-heading { font-family: var(--font-heading); }
        .font-body { font-family: var(--font-body); }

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

        .boda-icon-box {
          display: grid;
          width: 40px;
          height: 40px;
          place-items: center;
          border-radius: var(--radius-boda-md);
          background: rgba(38, 95, 156, 0.1);
          color: var(--color-brand-primary-500);
        }

        .boda-progress-track {
          height: 8px;
          overflow: visible;
          border-radius: 999px;
          background: var(--color-background-default);
        }

        .boda-progress-fill {
          height: 100%;
          border-radius: 999px;
          transition: width 250ms ease-out;
        }

        .boda-progress-tooltip {
          position: absolute;
          left: 0;
          bottom: calc(100% + 8px);
          opacity: 0;
          pointer-events: none;
          transform: translateY(4px);
          transition: opacity 150ms ease-in-out, transform 150ms ease-in-out;
          border-radius: var(--radius-boda-sm);
          background: var(--color-text-high-emphasis);
          color: var(--color-text-invert);
          padding: 4px 10px;
          font-family: var(--font-body);
          font-size: 12px;
          white-space: nowrap;
        }

        .boda-progress-track:hover .boda-progress-tooltip,
        .boda-progress-track:focus-within .boda-progress-tooltip {
          opacity: 1;
          transform: translateY(0);
        }

        @keyframes bodaFadeUp {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>

      <PageContainer>
        <div className="space-y-6 bg-[var(--color-background-default)] p-4 md:p-6">
          {message ? (
            <div className="flex items-center justify-between gap-3 rounded-[var(--radius-boda-md)] border border-[rgba(198,40,40,0.2)] bg-[rgba(198,40,40,0.06)] px-4 py-3 text-[14px] text-[var(--color-error)]">
              <span>{message}</span>
              <button
                onClick={() => loadDashboard(currentFilterParams)}
                className="inline-flex items-center gap-2 rounded-[var(--radius-boda-md)] bg-[rgba(198,40,40,0.1)] px-3 py-2 text-[12px] font-medium transition hover:bg-[rgba(198,40,40,0.15)]"
              >
                <RefreshCw size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>Coba lagi</span>
              </button>
            </div>
          ) : null}

          {loading ? (
            <>
              <DashboardFilterSection>
                <DashboardFilterGrid className="xl:max-w-[520px]">
                  <DashboardFilterField label="Tahun Ajaran">
                    <div className="h-12 animate-pulse rounded-[var(--radius-boda-md)] bg-[var(--color-surface-subtle)]" />
                  </DashboardFilterField>
                  <DashboardFilterField label="Semester">
                    <div className="h-12 animate-pulse rounded-[var(--radius-boda-md)] bg-[var(--color-surface-subtle)]" />
                  </DashboardFilterField>
                </DashboardFilterGrid>
              </DashboardFilterSection>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className="h-32 animate-pulse rounded-[var(--radius-boda-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-elevation-1)]"
                  />
                ))}
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {[...Array(4)].map((_, i) => (
                  <div
                    key={i}
                    className="h-72 animate-pulse rounded-[var(--radius-boda-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-elevation-1)]"
                  />
                ))}
              </div>

              <div className="h-80 animate-pulse rounded-[var(--radius-boda-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-elevation-1)]" />
            </>
          ) : (
            <>
              <DashboardFilterSection>
                <DashboardFilterGrid className="xl:max-w-[520px]">
                  <DashboardFilterField label="Tahun Ajaran">
                    <DashboardSearchableSelect
                      id="filter-tahun-ajaran"
                      value={selectedTa || tahunAjaranAktif?.TA || ""}
                      onChange={setSelectedTa}
                      options={tahunAjaranOptions}
                      placeholder="Cari tahun ajaran..."
                    />
                  </DashboardFilterField>

                  <DashboardFilterField label="Semester">
                    <DashboardSimpleSelect
                      id="filter-semester"
                      value={selectedSemester || normalizeSemesterValue(tahunAjaranAktif?.SEMESTER)}
                      onChange={setSelectedSemester}
                      options={[
                        { value: "1", label: "Semester Ganjil" },
                        { value: "2", label: "Semester Genap" },
                      ]}
                    />
                  </DashboardFilterField>
                </DashboardFilterGrid>
              </DashboardFilterSection>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {summaryCards.map((card, index) => (
                  <SummaryCard key={card.label} {...card} delay={index * 0.05} />
                ))}
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <PanelCard title="Jenis Kelamin" subtitle={`Kelas ${kelasKode}`}>
                    <div className="flex items-center justify-center py-1">
                      {genderCounts.P === 0 && genderCounts.L === 0 ? (
                        <p className="py-10 text-center text-sm text-[var(--color-text-low-emphasis)]">
                          Data siswa belum tersedia
                        </p>
                      ) : (
                        <div style={{ height: 220, width: "100%" }}>
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={genderPieData}
                                dataKey="value"
                                nameKey="label"
                                cx="50%"
                                cy="45%"
                                outerRadius={76}
                                label
                              >
                                {genderPieData.map((entry) => (
                                  <Cell key={entry.label} fill={entry.color} />
                                ))}
                              </Pie>
                              <Tooltip />
                              <Legend verticalAlign="bottom" height={28} />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                      )}
                    </div>
                  </PanelCard>

                  <PanelCard
                    title="Distribusi Nilai"
                    subtitle={`Kelas ${kelasKode} - ${semesterLabel}`}
                  >
                    <div style={{ height: 260 }}>
                      {students.length === 0 ? (
                        <p className="py-10 text-center text-sm text-[var(--color-text-low-emphasis)]">
                          Belum ada data nilai semester ini
                        </p>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={nilaiDistBarData}>
                            <CartesianGrid stroke="#f0f0f0" vertical={false} />
                            <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                            <Tooltip />
                            <Bar
                              dataKey="value"
                              name="Jumlah Siswa"
                              fill="#5B8DEF"
                              radius={[10, 10, 0, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </PanelCard>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <PanelCard title="Top 10 Ranking" subtitle={`Kelas ${kelasKode} - ${semesterLabel}`}>
                    <div style={{ height: 280 }}>
                      {top10.length === 0 ? (
                        <p className="py-10 text-center text-sm text-[var(--color-text-low-emphasis)]">
                          Belum ada data nilai semester ini
                        </p>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={top10BarData}>
                            <CartesianGrid stroke="#f0f0f0" vertical={false} />
                            <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                            <Tooltip />
                            <Bar dataKey="value" name="Rerata" fill="#7AA35A" radius={[10, 10, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </PanelCard>

                  <PanelCard
                    title="Nilai per Mata Pelajaran"
                    subtitle={`${semesterLabel}`}
                    action={
                      <div className="w-full max-w-[220px]">
                        <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-text-low-emphasis)]">
                          Pilih Siswa
                        </label>
                        <select
                          value={selectedStudentId ?? ""}
                          onChange={(e) => setSelectedStudentId(e.target.value)}
                          className="w-full rounded-[var(--radius-boda-md)] border border-[rgba(38,95,156,0.18)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-high-emphasis)] shadow-[var(--shadow-elevation-1)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-primary-500)]"
                        >
                          {students.length === 0 && <option value="">-- Tidak ada siswa --</option>}
                          {students.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    }
                  >
                    <div style={{ height: 220 }}>
                      {!selectedStudent || Object.keys(selectedStudent.subjects ?? {}).length === 0 ? (
                        <p className="py-6 text-center text-sm text-[var(--color-text-low-emphasis)]">
                          Belum ada nilai mapel untuk siswa ini
                        </p>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={subjectBarData}>
                            <CartesianGrid stroke="#f0f0f0" vertical={false} />
                            <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                            <Tooltip />
                            <Bar dataKey="value" name="Nilai" fill="#8AAAE5" radius={[10, 10, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </PanelCard>
                </div>

                <PanelCard title="Daftar Top 10" subtitle={`Kelas ${kelasKode} - ${semesterLabel}`}>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[480px]">
                      <thead className="bg-white">
                        <tr className="border-b border-[var(--color-border-subtle)]">
                          <th className="px-5 py-4 text-left text-sm font-bold">#</th>
                          <th className="px-5 py-4 text-left text-sm font-bold">Nama Siswa</th>
                          <th className="px-5 py-4 text-left text-sm font-bold">Jenis Kelamin</th>
                          <th className="px-5 py-4 text-center text-sm font-bold">Rerata</th>
                        </tr>
                      </thead>
                      <tbody>
                        {top10.length > 0 ? (
                          top10.map((s, i) => (
                            <tr
                              key={s.id}
                              className="border-t border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)]"
                            >
                              <td className="px-5 py-4 text-sm font-medium text-[var(--color-text-low-emphasis)]">
                                {i + 1}
                              </td>
                              <td className="px-5 py-4 text-sm font-medium text-[var(--color-text-high-emphasis)]">
                                {s.name}
                              </td>
                              <td className="px-5 py-4 text-sm text-[var(--color-text-high-emphasis)]">
                                {s.gender === "P" ? "Perempuan" : "Laki-laki"}
                              </td>
                              <td className="px-5 py-4 text-center">
                                <span className="inline-flex min-w-[64px] items-center justify-center rounded-full border border-[rgba(38,95,156,0.18)] bg-[rgba(38,95,156,0.08)] px-4 py-1.5 text-sm font-bold text-[var(--color-brand-primary-500)]">
                                  {(s.finalAverage ?? 0).toFixed(2)}
                                </span>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td
                              colSpan={4}
                              className="px-5 py-10 text-center text-sm text-[var(--color-text-low-emphasis)]"
                            >
                              Belum ada data nilai semester ini.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </PanelCard>
              </div>
            </>
          )}
        </div>
      </PageContainer>
    </div>
  );
}

export default DashboardPage;
