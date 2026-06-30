import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BriefcaseBusiness,
  Building2,
  Clock3,
  RefreshCw,
  UserCheck,
  Users,
  LineChart as LineChartIcon,
  PieChart as PieChartIcon,
  BarChart as BarChartIcon,
  TrendingUp,
  MapPin,
  ListOrdered,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import { useAuth } from "@/context/AuthContext";
import PageContainer from "@/components/ui/PageContainer.jsx";
import { DashboardFilterAction, DashboardFilterField, DashboardFilterGrid, DashboardFilterSection } from "@/components/kurikulum/DashboardFilterSection.jsx";
import { fetchDashboardKoordinatorPKL } from "@/api/kurikulum/apiDashboard";

/* ─── Helpers ────────────────────────────────────────────────── */
function formatNumber(value) {
  return new Intl.NumberFormat("id-ID").format(Number(value) || 0);
}

function formatLabel(value = "") {
  const str = String(value || "");
  if (!str) return "-";
  return str.length <= 22 ? str : `${str.slice(0, 22)}...`;
}

/* ─── Palette Boda ───────────────────────────────────────────── */
const DONUT_PALETTE = [
  { solid: "#265f9c", light: "#5b9fd4" }, // brand primary 500
  { solid: "#eda60f", light: "#f5ce6a" }, // brand secondary 500
  { solid: "#1a7a6e", light: "#39c2ab" }, // teal turunan brand
  { solid: "#214f82", light: "#4a80c0" }, // brand primary 600
  { solid: "#c07c08", light: "#eda60f" }, // brand secondary 600
  { solid: "#7c5cbf", light: "#b094e8" }, // ungu aksen
];

/* ─── Summary Card (Boda Style) ─────────────────────────────── */
function SummaryCard({ label, value, icon: IconComponent, delay = 0 }) {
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

/* ─── Panel Card (Boda Style) ────────────────────────────────── */
function PanelCard({ title, subtitle, icon: IconComponent, children, extra }) {
  return (
    <section className="rounded-[var(--radius-boda-lg)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-elevation-1)]">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="flex items-center gap-3 text-[16px] font-medium text-[var(--color-text-high-emphasis)]">
            <IconComponent size={24} strokeWidth={1.5} aria-hidden="true" />
            <span>{title}</span>
          </h2>
          <p className="text-[12px] text-[var(--color-text-low-emphasis)]">{subtitle}</p>
        </div>
        {extra}
      </div>
      {children}
    </section>
  );
}

/* ─── Horizontal Bar Chart (Boda Style) ─────────────────────── */
function HorizontalBarChart({ data }) {
  if (!data?.length) {
    return (
      <div className="rounded-[var(--radius-boda-md)] bg-[var(--color-surface-subtle)] px-4 py-8 text-center text-[14px] text-[var(--color-text-low-emphasis)]">
        Data belum tersedia.
      </div>
    );
  }

  const maxValue = Math.max(...data.map((item) => Number(item.value) || 0), 1);

  return (
    <div className="max-h-[320px] overflow-y-auto pr-1 space-y-4">
      {data.map((item, index) => {
        const value = Number(item.value) || 0;
        const width = maxValue > 0 ? (value / maxValue) * 100 : 0;
        const palette = DONUT_PALETTE[index % DONUT_PALETTE.length];

        return (
          <div key={`${item.label}-${index}`} className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="inline-block h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: palette.solid }}
                />
                <p className="truncate text-[14px] text-[var(--color-text-high-emphasis)]">
                  {formatLabel(item.label)}
                </p>
              </div>
              <span className="shrink-0 text-right text-[12px] font-semibold" style={{ color: palette.solid }}>
                {formatNumber(value)}
              </span>
            </div>
            <div className="boda-progress-track relative">
              <div
                className="boda-progress-fill"
                style={{
                  width: `${width}%`,
                  background: `linear-gradient(90deg, ${palette.light}, ${palette.solid})`,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Donut Chart (Boda Style) ──────────────────────────────── */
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

function DonutChart({ data }) {
  const filtered = (data || []).filter((item) => Number(item.value || 0) > 0);
  const total = filtered.reduce((sum, item) => sum + (Number(item.value) || 0), 0);

  if (!filtered.length || total === 0) {
    return (
      <div className="rounded-[var(--radius-boda-md)] bg-[var(--color-surface-subtle)] px-4 py-8 text-center text-[14px] text-[var(--color-text-low-emphasis)]">
        Data belum tersedia.
      </div>
    );
  }

  const CX = 50, CY = 50, R_OUT = 42, R_IN = 24, GAP = 1.2;
  let currentDeg = 0;

  const slices = filtered.map((item, index) => {
    const value = Number(item.value) || 0;
    const pct = value / total;
    const sweep = pct * 360;
    const start = currentDeg + GAP / 2;
    const end = currentDeg + sweep - GAP / 2;
    currentDeg += sweep;
    const palette = DONUT_PALETTE[index % DONUT_PALETTE.length];
    return { index, item, value, pct, start, end, palette, gradId: `donut-grad-${index}` };
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-center">
        <svg viewBox="0 0 100 100" className="h-56 w-full max-w-[220px] drop-shadow-sm">
          <defs>
            {slices.map(({ gradId, palette }) => (
              <radialGradient key={gradId} id={gradId} cx="35%" cy="35%" r="65%">
                <stop offset="0%" stopColor={palette.light} />
                <stop offset="100%" stopColor={palette.solid} />
              </radialGradient>
            ))}
          </defs>
          {slices.map(({ index, start, end, gradId }) => (
            <path key={index} d={describeArc(CX, CY, R_OUT, R_IN, start, end)} fill={`url(#${gradId})`} />
          ))}
          <text x={CX} y={CY - 4} textAnchor="middle" fontSize="9" fontWeight="700" fill="#265f9c" fontFamily="var(--font-heading)">
            {formatNumber(total)}
          </text>
          <text x={CX} y={CY + 7} textAnchor="middle" fontSize="4.5" fill="#7a93b4" fontFamily="var(--font-body)">
            Total Mitra
          </text>
        </svg>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {slices.map(({ index, item, value, pct, palette }) => (
          <div key={`${item.label}-${index}`} className="space-y-1.5 rounded-xl border border-[rgba(38,95,156,0.1)] p-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: palette.solid }} />
                <p className="truncate text-[12px] font-medium text-[var(--color-text-high-emphasis)]">{item.label}</p>
              </div>
              <span className="text-[12px] font-bold" style={{ color: palette.solid }}>{formatNumber(value)}</span>
            </div>
            <div className="h-[4px] overflow-hidden rounded-full bg-[var(--color-background-default)]">
              <div className="h-full rounded-full" style={{ width: `${pct * 100}%`, background: palette.solid }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Line Chart (Boda Style Wrap) ─────────────────────────── */
function TrendLineChart({ data }) {
  if (!data?.length) {
    return (
      <div className="rounded-[var(--radius-boda-md)] bg-[var(--color-surface-subtle)] px-4 py-8 text-center text-[14px] text-[var(--color-text-low-emphasis)]">
        Belum ada tren pendaftaran PKL.
      </div>
    );
  }

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(38,95,156,0.1)" />
          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--color-text-low-emphasis)" }} />
          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--color-text-low-emphasis)" }} />
          <Tooltip
            contentStyle={{ borderRadius: "12px", border: "none", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}
            itemStyle={{ fontSize: "12px", fontWeight: "bold" }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke="#265f9c"
            strokeWidth={3}
            dot={{ r: 4, fill: "#265f9c", strokeWidth: 2, stroke: "#fff" }}
            activeDot={{ r: 6, strokeWidth: 0 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ─── Table Top Mitra (Boda Style) ─────────────────────────── */
function TopMitraTable({ rows }) {
  if (!rows?.length) {
    return (
      <div className="rounded-[var(--radius-boda-md)] bg-[var(--color-surface-subtle)] px-4 py-8 text-center text-[14px] text-[var(--color-text-low-emphasis)]">
        Data top mitra belum tersedia.
      </div>
    );
  }

  return (
    <div className="max-h-[320px] overflow-y-auto pr-1">
      <div className="overflow-x-auto">
      <table className="w-full min-w-[320px]">
        <thead>
          <tr className="border-b border-[var(--color-border-subtle)]">
            <th className="px-3 py-2 text-left text-[12px] font-bold uppercase tracking-wider text-[var(--color-text-low-emphasis)]">Mitra</th>
            <th className="px-3 py-2 text-right text-[12px] font-bold uppercase tracking-wider text-[var(--color-text-low-emphasis)]">Total Siswa</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={`${row.label}-${index}`} className="border-b border-[rgba(38,95,156,0.05)] hover:bg-[rgba(38,95,156,0.02)]">
              <td className="px-3 py-3 text-[14px] text-[var(--color-text-high-emphasis)]">{formatLabel(row.label)}</td>
              <td className="px-3 py-3 text-right">
                <span className="rounded-full bg-[rgba(38,95,156,0.1)] px-3 py-1 text-[13px] font-bold text-[var(--color-brand-primary-600)]">
                  {formatNumber(row.value)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);
}

/* ─── Main Page ─────────────────────────────────────────────── */
function DashboardPage() {
  const { user: storedUser } = useAuth();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  /* Filter States */
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const loadDashboard = useCallback(async (params = {}) => {
    try {
      setLoading(true);
      setErrorMessage("");
      const response = await fetchDashboardKoordinatorPKL(params);
      setDashboard(response?.data ?? null);
    } catch (error) {
      setDashboard(null);
      setErrorMessage(error?.response?.data?.message || "Gagal mengambil data dashboard PKL.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Load when dates change (with debouncing ideally, but direct is fine for simple inputs)
  const handleFilterDate = () => {
    loadDashboard({
      start_date: startDate,
      end_date: endDate,
    });
  };

  const summary = useMemo(() => dashboard?.summary ?? {}, [dashboard]);
  const charts = useMemo(() => dashboard?.charts ?? {}, [dashboard]);
  const meta = useMemo(() => dashboard?.meta ?? {}, [dashboard]);
  const progress = useMemo(() => dashboard?.progress ?? {}, [dashboard]);

  const summaryCardsConfig = [
    { label: "Total Mitra", value: summary.total_mitra, icon: Building2 },
    { label: "Mitra Aktif", value: summary.mitra_aktif, icon: BriefcaseBusiness },
    { label: "Pengajuan Mitra", value: summary.mitra_pengajuan, icon: Clock3 },
    { label: "Tidak Relevan", value: summary.mitra_tidak_relevan, icon: AlertCircle },
    { label: "Siswa PKL", value: summary.total_siswa_pkl, icon: UserCheck },
    { label: "Belum PKL", value: summary.siswa_belum_pkl, icon: Users },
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
          border-radius: 999px;
          background: var(--color-background-default);
        }

        .boda-progress-fill {
          height: 100%;
          border-radius: 999px;
          transition: width 250ms ease-out;
        }

        @keyframes bodaFadeUp {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <PageContainer>
        <div className="space-y-6 p-4 md:p-6">
            {errorMessage ? (
              <div className="flex items-center justify-between gap-3 rounded-[var(--radius-boda-md)] border border-[rgba(198,40,40,0.2)] bg-[rgba(198,40,40,0.06)] px-4 py-3 text-[14px] text-[var(--color-error)]">
                <span>{errorMessage}</span>
                <button
                  type="button"
                  onClick={() => loadDashboard()}
                  className="inline-flex items-center gap-2 rounded-[var(--radius-boda-md)] bg-[rgba(198,40,40,0.1)] px-3 py-2 text-[12px] font-medium transition hover:bg-[rgba(198,40,40,0.15)]"
                >
                  <RefreshCw size={16} strokeWidth={1.5} />
                  <span>Coba lagi</span>
                </button>
              </div>
            ) : null}

            {loading && !dashboard ? (
              <div className="space-y-6 animate-pulse">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="h-32 rounded-[var(--radius-boda-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-elevation-1)]" />
                  ))}
                </div>
              </div>
            ) : dashboard ? (
              <>
                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {summaryCardsConfig.map((card, index) => (
                    <SummaryCard key={card.label} {...card} delay={index * 0.05} />
                  ))}
                </section>

                <div className="grid gap-6 xl:grid-cols-2">
                  <PanelCard
                    title="Tren Pendaftaran PKL"
                    subtitle="Jumlah pendaftaran berdasarkan periode mulai PKL."
                    icon={TrendingUp}
                    extra={
                      <DashboardFilterSection className="bg-transparent p-0 shadow-none">
                        <DashboardFilterGrid className="md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] xl:max-w-none">
                          <DashboardFilterField label="Tanggal Mulai">
                            <input
                              type="date"
                              value={startDate}
                              onChange={(e) => setStartDate(e.target.value)}
                              className="h-[42px] w-full rounded-[var(--radius-boda-md)] border border-[rgba(38,95,156,0.18)] bg-[var(--color-surface)] px-3 text-[12px] text-[var(--color-text-high-emphasis)] shadow-[var(--shadow-elevation-1)]"
                            />
                          </DashboardFilterField>
                          <DashboardFilterField label="Tanggal Akhir">
                            <input
                              type="date"
                              value={endDate}
                              onChange={(e) => setEndDate(e.target.value)}
                              className="h-[42px] w-full rounded-[var(--radius-boda-md)] border border-[rgba(38,95,156,0.18)] bg-[var(--color-surface)] px-3 text-[12px] text-[var(--color-text-high-emphasis)] shadow-[var(--shadow-elevation-1)]"
                            />
                          </DashboardFilterField>
                          <DashboardFilterAction>
                            <button
                              onClick={handleFilterDate}
                              className="h-[42px] rounded-[var(--radius-boda-md)] bg-[var(--color-brand-primary-500)] px-4 text-[12px] font-semibold text-white transition hover:bg-[var(--color-brand-primary-600)]"
                            >
                              Filter
                            </button>
                          </DashboardFilterAction>
                        </DashboardFilterGrid>
                      </DashboardFilterSection>
                    }
                  >
                    <TrendLineChart data={charts.trend_pkl} />
                  </PanelCard>

                  <PanelCard
                    title="Status Mitra"
                    subtitle="Sebaran status mitra PKL saat ini."
                    icon={PieChartIcon}
                  >
                    <DonutChart data={charts.status_mitra} />
                  </PanelCard>
                </div>

                <div className="grid gap-6 xl:grid-cols-2">
                  <PanelCard
                    title="Distribusi Jarak"
                    subtitle="Sebaran mitra berdasarkan estimasi jarak lokasi."
                    icon={MapPin}
                  >
                    <HorizontalBarChart data={charts.distribusi_jarak} />
                  </PanelCard>

                  <PanelCard
                    title="Top Mitra"
                    subtitle="Mitra dengan penempatan siswa terbanyak."
                    icon={ListOrdered}
                  >
                    <TopMitraTable rows={charts.top_mitra} />
                  </PanelCard>
                </div>

              </>
            ) : null}
        </div>
      </PageContainer>
    </div>
  );
}

export default DashboardPage;
