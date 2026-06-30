import { useCallback, useEffect, useMemo, useState } from "react";
import PageContainer from "@/components/ui/PageContainer.jsx";
import {
  DashboardFilterField,
  DashboardFilterGrid,
  DashboardFilterSection,
  DashboardSearchableSelect,
  DashboardSimpleSelect,
} from "@/components/kurikulum/DashboardFilterSection.jsx";
import { fetchDashboardKepsek } from "@/api/kurikulum/apiDashboard";
import { fetchTahunAjaran } from "@/api/kurikulum/apiTahunAjaran.js";
import {
  BookOpenCheck,
  FilePenLine,
  Users,
  UserCheck,
  RefreshCw,
} from "lucide-react";

function normalizeSemesterValue(value) {
  if (String(value).toLowerCase() === "genap" || String(value) === "2") return "2";
  return "1";
}

function semesterValueToLabel(value) {
  return normalizeSemesterValue(value) === "2" ? "Genap" : "Ganjil";
}

function formatNumber(value) {
  return new Intl.NumberFormat("id-ID").format(Number(value) || 0);
}

function formatLabel(label = "") {
  if (label.length <= 22) return label;
  return `${label.slice(0, 22)}…`;
}

/* ─── Summary Card ─────────────────────────────────────────── */
function SummaryCard({ label, value, icon: IconComponent, subtitle, delay = 0 }) {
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
              {formatNumber(value)}
            </p>
            {subtitle ? (
              <p className="text-[12px] text-[var(--color-text-low-emphasis)]">{subtitle}</p>
            ) : null}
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

/* ─── Panel / Chart Card ───────────────────────────────────── */
function PanelCard({ title, subtitle, icon: IconComponent, children }) {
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

/* ─── Horizontal Bar Chart ─────────────────────────────────── */
function HorizontalBarChart({ data, helper }) {
  if (!data || !data.length) {
    return (
      <div className="rounded-[var(--radius-boda-md)] bg-[var(--color-surface-subtle)] px-4 py-8 text-center text-[14px] text-[var(--color-text-low-emphasis)]">
        Data belum tersedia.
      </div>
    );
  }

  const maxValue = Math.max(...data.map((item) => Number(item.value) || 0), 1);

  return (
    <div className="space-y-4">
      {data.map((item, index) => {
        const value = Number(item.value) || 0;
        const width =
          maxValue > 0 ? Math.max((value / maxValue) * 100, value > 0 ? 6 : 0) : 0;

        const ratio = value / maxValue;
        const fillClass =
          ratio >= 0.75
            ? "boda-progress-fill--high"
            : ratio >= 0.4
              ? "boda-progress-fill--medium"
              : "boda-progress-fill--low";

        return (
          <div key={`${item.label}-${index}`} className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[14px] text-[var(--color-text-high-emphasis)]">
                  {formatLabel(item.label)}
                </p>
                {helper ? (
                  <p className="text-[12px] text-[var(--color-text-low-emphasis)]">
                    {helper(item)}
                  </p>
                ) : null}
              </div>
              <span className="shrink-0 text-right text-[12px] text-[var(--color-text-low-emphasis)]">
                {formatNumber(value)}
              </span>
            </div>

            <div
              className="boda-progress-track relative"
              tabIndex={0}
              aria-label={`${item.label}: ${formatNumber(value)}`}
            >
              <div className={`boda-progress-fill ${fillClass}`} style={{ width: `${width}%` }} />
              <span className="boda-progress-tooltip">
                {item.label}: {formatNumber(value)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Donut Chart ───────────────────────────────────────────── */
/**
 * Palette on-brand: biru primer, emas sekunder, dan turunannya.
 * Setiap entri memiliki warna utama (solid) dan warna terang (light)
 * untuk efek radialGradient agar slice terlihat berdimensi.
 */
const DONUT_PALETTE = [
  { solid: "#265f9c", light: "#5b9fd4" }, // brand primary 500
  { solid: "#eda60f", light: "#f5ce6a" }, // brand secondary 500
  { solid: "#1a7a6e", light: "#39c2ab" }, // teal turunan brand
  { solid: "#214f82", light: "#4a80c0" }, // brand primary 600
  { solid: "#c07c08", light: "#eda60f" }, // brand secondary 600 (lebih tua)
  { solid: "#7c5cbf", light: "#b094e8" }, // ungu aksen
];

function polarToXY(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx, cy, outerR, innerR, startDeg, endDeg) {
  const outer1 = polarToXY(cx, cy, outerR, startDeg);
  const outer2 = polarToXY(cx, cy, outerR, endDeg);
  const inner1 = polarToXY(cx, cy, innerR, endDeg);
  const inner2 = polarToXY(cx, cy, innerR, startDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return [
    `M ${outer1.x} ${outer1.y}`,
    `A ${outerR} ${outerR} 0 ${large} 1 ${outer2.x} ${outer2.y}`,
    `L ${inner1.x} ${inner1.y}`,
    `A ${innerR} ${innerR} 0 ${large} 0 ${inner2.x} ${inner2.y}`,
    "Z",
  ].join(" ");
}

function PieChart({ data }) {
  if (!data || !data.length) {
    return (
      <div className="rounded-[var(--radius-boda-md)] bg-[var(--color-surface-subtle)] px-4 py-8 text-center text-[14px] text-[var(--color-text-low-emphasis)]">
        Data belum tersedia.
      </div>
    );
  }

  const total = data.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
  if (total === 0) {
    return (
      <div className="rounded-[var(--radius-boda-md)] bg-[var(--color-surface-subtle)] px-4 py-8 text-center text-[14px] text-[var(--color-text-low-emphasis)]">
        Data belum tersedia.
      </div>
    );
  }

  /* Bangun slice donut */
  const CX = 50, CY = 50, R_OUT = 42, R_IN = 24;
  const GAP = 1.2; // derajat gap antar slice
  let currentDeg = 0;

  const slices = data.map((item, index) => {
    const value = Number(item.value) || 0;
    const pct = value / total;
    const sweep = pct * 360;
    const start = currentDeg + GAP / 2;
    const end = currentDeg + sweep - GAP / 2;
    currentDeg += sweep;

    const palette = DONUT_PALETTE[index % DONUT_PALETTE.length];
    const gradId = `donut-grad-${index}`;

    return { index, item, value, pct, start, end, palette, gradId };
  });

  return (
    <div className="space-y-5">
      {/* Donut SVG */}
      <div className="flex justify-center">
        <svg viewBox="0 0 100 100" className="h-56 w-full max-w-[220px] drop-shadow-sm">
          <defs>
            {slices.map(({ gradId, palette }) => (
              <radialGradient
                key={gradId}
                id={gradId}
                cx="35%"
                cy="35%"
                r="65%"
              >
                <stop offset="0%" stopColor={palette.light} />
                <stop offset="100%" stopColor={palette.solid} />
              </radialGradient>
            ))}
          </defs>

          {/* Slice paths */}
          {slices.map(({ index, start, end, gradId }) => (
            <path
              key={index}
              d={describeArc(CX, CY, R_OUT, R_IN, start, end)}
              fill={`url(#${gradId})`}
              style={{ filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.18))" }}
            />
          ))}

          {/* Teks total di tengah */}
          <text
            x={CX}
            y={CY - 4}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="9"
            fontWeight="700"
            fill="#265f9c"
            fontFamily="var(--font-heading, sans-serif)"
          >
            {formatNumber(total)}
          </text>
          <text
            x={CX}
            y={CY + 7}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="4.5"
            fill="#7a93b4"
            fontFamily="var(--font-body, sans-serif)"
          >
            Total
          </text>
        </svg>
      </div>

      {/* Legend */}
      <div className="space-y-3">
        {slices.map(({ index, item, value, pct, palette }) => {
          const percentage = (pct * 100).toFixed(1);
          return (
            <div key={`${item.label}-${index}`} className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="inline-block h-3 w-3 shrink-0 rounded-full"
                    style={{
                      background: `linear-gradient(135deg, ${palette.light}, ${palette.solid})`,
                      boxShadow: `0 1px 4px ${palette.solid}66`,
                    }}
                  />
                  <p className="truncate text-[13px] font-medium text-[var(--color-text-high-emphasis)]">
                    {item.label}
                  </p>
                </div>
                <span className="shrink-0 text-[12px] font-semibold text-[var(--color-text-low-emphasis)]">
                  {formatNumber(value)}{" "}
                  <span style={{ color: palette.solid }}>({percentage}%)</span>
                </span>
              </div>
              {/* Mini percentage bar */}
              <div className="h-[5px] overflow-hidden rounded-full bg-[var(--color-background-default)]">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${pct * 100}%`,
                    background: `linear-gradient(90deg, ${palette.light}, ${palette.solid})`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Page ─────────────────────────────────────────────────── */
const DashboardPage = () => {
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
      const res = await fetchDashboardKepsek(params);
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

  const summary = useMemo(() => data?.summary ?? {}, [data]);
  const charts = useMemo(() => data?.charts ?? {}, [data]);
  const tahunAjaranAktif = data?.tahun_ajaran_aktif ?? null;
  const tahunAjaranFilter = data?.tahun_ajaran_filter ?? null;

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
        tahunAjaranFilter?.KODE_TA ||
        tahunAjaranAktif?.KODE_TA ||
        undefined,
      SEMESTER: selectedSemester || undefined,
    }),
    [resolvedTahunAjaran?.KODE_TA, selectedSemester, tahunAjaranFilter?.KODE_TA, tahunAjaranAktif?.KODE_TA],
  );

  useEffect(() => {
    if (!filtersInitialized) return;
    loadDashboard(currentFilterParams);
  }, [filtersInitialized, currentFilterParams, loadDashboard]);

  const summaryCards = useMemo(
    () => [
      {
        label: "Lesson Plan Belum Validasi",
        value: summary.lesson_plan_draft ?? 0,
        subtitle: "Draft yang perlu ditinjau",
        icon: FilePenLine,
      },
      {
        label: "Total Karyawan",
        value: summary.total_guru_aktif ?? 0,
        subtitle: "Karyawan aktif sekolah",
        icon: Users,
      },
      {
        label: "Total Siswa Aktif",
        value: summary.total_siswa_aktif ?? 0,
        subtitle: "Tahun ajaran berjalan",
        icon: UserCheck,
      },
    ],
    [summary],
  );

  return (
    <div className="min-h-screen bg-[var(--color-background-default)] text-[var(--color-text-high-emphasis)]">
      {/* ── Shared CSS tokens (sama persis dengan WakaKurikulumDashboardPage) ── */}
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

        /* Progress bar */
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
        .boda-progress-fill--high   { background: linear-gradient(90deg, #265f9c, #4a90d9); }
        .boda-progress-fill--medium { background: #eda60f; }
        .boda-progress-fill--low    { background: #c62828; }

        .boda-progress-tooltip {
          position: absolute;
          left: 0;
          bottom: calc(100% + 8px);
          z-index: 1;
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
        .boda-progress-track:hover  .boda-progress-tooltip,
        .boda-progress-track:focus-within .boda-progress-tooltip {
          opacity: 1;
          transform: translateY(0);
        }

        @keyframes bodaFadeUp {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <PageContainer>
        <div className="space-y-6 bg-[var(--color-background-default)] p-4 md:p-6">
          {/* Error banner */}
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

          <DashboardFilterSection>
            <DashboardFilterGrid>
              <DashboardFilterField label="Tahun Ajaran">
                <DashboardSearchableSelect
                  id="filter-tahun-ajaran"
                  value={selectedTa || tahunAjaranFilter?.TA || tahunAjaranAktif?.TA || ""}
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
                    {
                      value: "1",
                      label: "Semester Ganjil",
                    },
                    {
                      value: "2",
                      label: "Semester Genap",
                    },
                  ]}
                  placeholder="Pilih semester..."
                />
              </DashboardFilterField>
            </DashboardFilterGrid>
          </DashboardFilterSection>

          {loading ? (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {[...Array(3)].map((_, i) => (
                    <div
                      key={i}
                      className="h-32 animate-pulse rounded-[var(--radius-boda-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-elevation-1)]"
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
                {/* Summary Cards */}
                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {summaryCards.map(({ label, ...item }, index) => (
                    <SummaryCard key={label} label={label} {...item} delay={index * 0.08} />
                  ))}
                </section>

                {/* Chart Cards */}
                <section className="grid gap-4 xl:grid-cols-2">
                  <PanelCard
                    title="Distribusi Siswa per Jurusan"
                    subtitle="Sebaran siswa berdasarkan program keahlian/jurusan."
                    icon={UserCheck}
                  >
                    <PieChart data={charts.distribusi_siswa_per_jurusan} />
                  </PanelCard>

                  <PanelCard
                    title="Rasio Jenis Kelamin Siswa"
                    subtitle="Perbandingan siswa laki-laki dan perempuan."
                    icon={Users}
                  >
                    <PieChart data={charts.rasio_gender_siswa} />
                  </PanelCard>
                </section>
              </>
            )}
        </div>
      </PageContainer>
    </div>
  );
};

export default DashboardPage;
