import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import PageContainer from "@/components/ui/PageContainer.jsx";
import {
  DashboardFilterField,
  DashboardFilterGrid,
  DashboardFilterSection,
  DashboardSearchableSelect,
  DashboardSimpleSelect,
} from "@/components/kurikulum/DashboardFilterSection.jsx";
import {
  BookOpen,
  BookOpenCheck,
  CheckCircle2,
  Clock3,
  RefreshCw,
  School,
  UserRoundCheck,
  Users,
} from "lucide-react";
import { fetchDashboardWaka } from "@/api/kurikulum/apiDashboard";
import { fetchTahunAjaran } from "@/api/kurikulum/apiTahunAjaran.js";

function formatNumber(value) {
  return new Intl.NumberFormat("id-ID").format(Number(value) || 0);
}

function formatValue(value) {
  if (value === null || value === undefined) return "-";
  return formatNumber(value);
}

function formatLabel(label = "") {
  if (label.length <= 22) return label;
  return `${label.slice(0, 22)}...`;
}

function getLoadTone(value, maxValue) {
  if (maxValue <= 0) return "low";
  const ratio = value / maxValue;
  if (ratio >= 0.75) return "high";
  if (ratio >= 0.4) return "medium";
  return "low";
}

function normalizeSemesterValue(value) {
  if (String(value).toLowerCase() === "genap" || String(value) === "2") return "2";
  return "1";
}

function semesterValueToLabel(value) {
  return normalizeSemesterValue(value) === "2" ? "Genap" : "Ganjil";
}

const summaryConfig = [
  { key: "total_mapel", label: "Total Mapel", icon: BookOpenCheck },
  { key: "total_kelas", label: "Total Kelas", icon: School },
  { key: "total_guru", label: "Total Guru", icon: UserRoundCheck },
  { key: "guru_belum_plotting", label: "Guru Belum Plotting", icon: Users },
];

function SummaryCard({ label, value, icon, delay = 0 }) {
  const IconComponent = icon;

  return (
    <article
      className="boda-summary-card rounded-[var(--radius-boda-lg)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-elevation-1)]"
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
              {formatValue(value)}
            </p>
          </div>
        </div>

        <span className="flex items-center gap-2 text-[12px] text-[var(--color-text-low-emphasis)]">
          <IconComponent size={20} strokeWidth={1.5} aria-hidden="true" />
          <span>{label}</span>
        </span>
      </div>
    </article>
  );
}

function ActionChip({ to, icon, label, value }) {
  const IconComponent = icon;
  const content = (
    <div className="flex items-center gap-3">
      <IconComponent size={24} strokeWidth={1.5} className="text-[var(--color-text-activity)]" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--color-text-disabled)]">{label}</p>
        <p className="truncate text-[14px] text-[var(--color-text-activity)]">{value}</p>
      </div>
    </div>
  );

  return to ? (
    <Link to={to} className="boda-chip block rounded-[var(--radius-boda-md)] bg-[var(--color-surface)] px-4 py-3">
      {content}
    </Link>
  ) : (
    <div className="boda-chip rounded-[var(--radius-boda-md)] bg-[var(--color-surface)] px-4 py-3">{content}</div>
  );
}

function PanelCard({ title, subtitle, icon, children }) {
  const IconComponent = icon;

  return (
    <section className="rounded-[var(--radius-boda-lg)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-elevation-1)]">
      <div className="mb-5 space-y-1">
        <h2 className="flex items-center gap-3 text-[16px] font-medium text-[var(--color-text-high-emphasis)]">
          <IconComponent size={24} strokeWidth={1.5} aria-hidden="true" />
          <span>{title}</span>
        </h2>
        <p className="text-[12px] text-[var(--color-text-low-emphasis)]">{subtitle}</p>
      </div>
      {children}
    </section>
  );
}

function TeacherLoadList({ data }) {
  if (!data?.length) {
    return (
      <div className="rounded-[var(--radius-boda-md)] bg-[var(--color-surface-subtle)] px-4 py-8 text-center text-[14px] text-[var(--color-text-low-emphasis)]">
        Data beban mengajar belum tersedia.
      </div>
    );
  }

  const maxValue = Math.max(...data.map((item) => Number(item.value) || 0), 1);

  return (
    <div className="space-y-4">
      {data.map((item, index) => {
        const value = Number(item.value) || 0;
        const pct = maxValue > 0 ? Math.max((value / maxValue) * 100, value > 0 ? 8 : 0) : 0;
        const tone = getLoadTone(value, maxValue);

        return (
          <div key={`${item.label}-${index}`} className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 truncate text-[14px] text-[var(--color-text-high-emphasis)]">
                {formatLabel(item.label)}
              </p>
              <p className="shrink-0 text-right text-[12px] font-semibold text-[var(--color-brand-primary-500)]">
                {formatNumber(value)} mapel
              </p>
            </div>

            <div className="boda-progress-track relative" tabIndex={0}>
              <div
                className={`boda-progress-fill boda-progress-fill--${tone}`}
                style={{ width: `${pct}%` }}
              />
              <span className="boda-progress-tooltip">
                {item.label}: {formatNumber(value)} mapel
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ChecklistPanel({ items }) {
  if (!items?.length) {
    return (
      <div className="rounded-[var(--radius-boda-md)] bg-[var(--color-surface-subtle)] px-4 py-8 text-center text-[14px] text-[var(--color-text-low-emphasis)]">
        Checklist administrasi guru belum tersedia.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {items.map((item, index) => (
        <div key={`${item.label}-${index}`} className="space-y-2 rounded-[var(--radius-boda-md)] border border-[rgba(38,95,156,0.12)] px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            <span className="truncate text-[14px] text-[var(--color-text-high-emphasis)]">{item.label}</span>
            <span className="shrink-0 rounded-full px-[10px] py-[2px] text-[12px] font-semibold bg-[rgba(38,95,156,0.08)] text-[var(--color-brand-primary-500)]">
              {item.badge}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

function DashboardPage() {
  const { user: storedUser } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [tahunAjaranRows, setTahunAjaranRows] = useState([]);
  const [selectedTa, setSelectedTa] = useState("");
  const [selectedSemester, setSelectedSemester] = useState("1");
  const [filtersInitialized, setFiltersInitialized] = useState(false);

  const loadDashboard = useCallback(async (params = {}) => {
    try {
      setLoading(true);
      setMessage("");
      const res = await fetchDashboardWaka(params);
      setData(res?.data ?? null);
    } catch (err) {
      console.error(err);
      const status = err?.response?.status;
      if (status === 401) {
        setMessage("Sesi habis. Silakan login kembali.");
      } else if (status === 403) {
        setMessage("Akses ditolak untuk data dashboard.");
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
    loadDashboard();
  }, [loadDashboard]);

  const charts = data?.charts ?? {};
  const summary = data?.summary ?? {};
  const tahunAjaranAktif = data?.tahun_ajaran_aktif ?? null;
  const tahunAjaranFilter = data?.tahun_ajaran_filter ?? null;
  const displayEmail = storedUser?.email || "";

  useEffect(() => {
    if (!filtersInitialized && tahunAjaranAktif) {
      setSelectedTa(tahunAjaranAktif.TA || "");
      setSelectedSemester(normalizeSemesterValue(tahunAjaranAktif.SEMESTER));
      setFiltersInitialized(true);
    }
  }, [filtersInitialized, tahunAjaranAktif]);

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

  const resolvedTahunAjaran = useMemo(() => {
    if (!selectedTa) return null;

    return (
      tahunAjaranRows.find(
        (item) =>
          item?.TA === selectedTa &&
          semesterValueToLabel(item?.SEMESTER) === semesterValueToLabel(selectedSemester),
      ) ?? null
    );
  }, [selectedSemester, selectedTa, tahunAjaranRows]);

  const currentFilterParams = useMemo(
    () => ({
      KODE_TA:
        resolvedTahunAjaran?.KODE_TA ||
        tahunAjaranAktif?.KODE_TA ||
        undefined,
      SEMESTER: selectedSemester || undefined,
    }),
    [resolvedTahunAjaran?.KODE_TA, selectedSemester, tahunAjaranAktif?.KODE_TA],
  );

  useEffect(() => {
    if (!filtersInitialized) return;
    loadDashboard(currentFilterParams);
  }, [filtersInitialized, currentFilterParams, loadDashboard]);

  const summaryCards = useMemo(
    () => {
      const memoSummary = data?.summary ?? {};

      return summaryConfig.map((item) => ({
        ...item,
        value: memoSummary[item.key] ?? null,
      }));
    },
    [data?.summary],
  );

  const distribusiSiswaPerKelas = charts.distribusi_siswa_per_kelas ?? [];
  const bebanMengajarGuru = charts.beban_mengajar_guru ?? [];
  const kelasTerpadat = distribusiSiswaPerKelas[0] ?? null;
  const guruBebanTertinggi = bebanMengajarGuru[0] ?? null;

  const infoChips = useMemo(
    () => [
      {
        icon: School,
        label: "Kelas Terpadat",
        value: kelasTerpadat
          ? `${kelasTerpadat.label} | ${formatNumber(kelasTerpadat.value)} siswa`
          : "Belum tersedia",
      },
      {
        icon: Users,
        label: "Total Siswa Aktif",
        value: formatNumber(summary.total_siswa),
      },
      {
        icon: BookOpen,
        label: "Beban Tertinggi",
        value: guruBebanTertinggi
          ? `${formatLabel(guruBebanTertinggi.label)} | ${formatNumber(guruBebanTertinggi.value)} mapel`
          : "Belum tersedia",
      },
    ],
    [guruBebanTertinggi, kelasTerpadat, summary.total_siswa],
  );

  const checklistItems = useMemo(() => {
    const source = charts.kelengkapan_administrasi_guru ?? [];
    if (!source.length) {
      return [
        { label: "Sudah Diplotting Mapel", badge: "Data belum tersedia", tone: "pending" },
        { label: "Sudah Buat ATP", badge: "Data belum tersedia", tone: "pending" },
        { label: "Sudah Buat Lesson Plan", badge: "Data belum tersedia", tone: "pending" },
      ];
    }

    return source.map((item) => {
      const normalized = item.label.toLowerCase();
      const isPending = normalized.includes("lesson plan");

      return {
        label: item.label
          .replace("Sudah Plotting Mapel", "Sudah Diplotting Mapel")
          .replace("Sudah Buat ATP", "Sudah Buat ATP")
          .replace("Sudah Buat Lesson Plan", "Sudah Buat Lesson Plan"),
        badge: `${formatNumber(item.value)} guru`,
        tone: isPending ? "pending" : "success",
      };
    });
  }, [charts.kelengkapan_administrasi_guru]);

  return (
    <div>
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

        .boda-chip {
          border: 1px solid rgba(38, 95, 156, 0.2);
          transition: border-color 150ms ease-in-out, box-shadow 150ms ease-in-out, transform 150ms ease-in-out;
        }

        .boda-chip:hover {
          border-color: var(--color-brand-primary-500);
          transform: translateY(-1px);
        }

        .boda-progress-track {
          height: 8px;
          overflow: visible;
          border-radius: 999px;
          background: var(--color-background-default);
        }

        .boda-progress-track:focus-visible {
          outline: 3px solid rgba(237, 166, 15, 0.35);
          outline-offset: 4px;
        }

        .boda-progress-fill {
          height: 100%;
          border-radius: 999px;
          transition: width 250ms ease-out;
        }

        .boda-progress-fill--high {
          background: linear-gradient(90deg, #265f9c, #4a90d9);
        }

        .boda-progress-fill--medium {
          background: #eda60f;
        }

        .boda-progress-fill--low {
          background: #c62828;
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
            ) : (
              <DashboardFilterSection>
                <DashboardFilterGrid className="xl:max-w-[520px]">
                <DashboardFilterField label="Tahun Ajaran">
                  <DashboardSearchableSelect
                    id="filter-tahun-ajaran"
                    value={selectedTa || tahunAjaranFilter?.TA || ""}
                    onChange={setSelectedTa}
                    options={tahunAjaranOptions}
                    placeholder="Cari tahun ajaran..."
                  />
                </DashboardFilterField>

                <DashboardFilterField label="Semester">
                  <DashboardSimpleSelect
                    id="filter-semester"
                    value={selectedSemester || normalizeSemesterValue(tahunAjaranFilter?.SEMESTER)}
                    onChange={setSelectedSemester}
                    options={[
                      { value: "1", label: "Semester Ganjil" },
                      { value: "2", label: "Semester Genap" },
                    ]}
                    />
                  </DashboardFilterField>
                </DashboardFilterGrid>
              </DashboardFilterSection>
            )}

            {loading ? (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[...Array(4)].map((_, i) => (
                    <div
                      key={i}
                      className="h-32 animate-pulse rounded-[var(--radius-boda-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-elevation-1)]"
                    />
                  ))}
                </div>
                <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
                  {[...Array(6)].map((_, i) => (
                    <div
                      key={i}
                      className="h-20 animate-pulse rounded-[var(--radius-boda-md)] bg-[var(--color-surface)] shadow-[var(--shadow-elevation-1)]"
                    />
                  ))}
                </div>
                <div className="grid gap-4 xl:grid-cols-2">
                  {[...Array(2)].map((_, i) => (
                    <div
                      key={i}
                      className="h-72 animate-pulse rounded-[var(--radius-boda-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-elevation-1)]"
                    />
                  ))}
                </div>
              </div>
            ) : (
              <>
                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {summaryCards.map(({ key, ...item }, index) => (
                    <SummaryCard key={key} {...item} delay={index * 0.08} />
                  ))}
                </section>

                <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {infoChips.map((chip) => (
                    <ActionChip key={`${chip.label}-${chip.value}`} {...chip} />
                  ))}
                </section>

                <section className="grid gap-4 xl:grid-cols-2">
                  <PanelCard
                    title="Distribusi Beban Mengajar Guru"
                    subtitle="Pemantauan jumlah mata pelajaran yang diampu setiap guru."
                    icon={BookOpenCheck}
                  >
                    <TeacherLoadList data={bebanMengajarGuru} />
                  </PanelCard>

                  <PanelCard
                    title="Checklist Administrasi Guru"
                    subtitle="Ringkasan status plotting, ATP, dan lesson plan guru."
                    icon={CheckCircle2}
                  >
                    <ChecklistPanel items={checklistItems} />
                  </PanelCard>
                </section>
              </>
            )}
        </div>
      </PageContainer>
    </div>
  );
}

export default DashboardPage;
