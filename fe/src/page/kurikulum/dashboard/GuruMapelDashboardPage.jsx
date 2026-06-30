import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  ClipboardList,
  FileText,
  ListChecks,
  RefreshCw,
  UsersRound,
  PieChart,
  TrendingUp,
  BarChart3,
  Layers,
  Sparkles,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart as RPieChart,
  Pie,
  AreaChart,
  Area,
} from "recharts";

import { useAuth } from "@/context/AuthContext";
import PageContainer from "@/components/ui/PageContainer.jsx";
import {
  DashboardFilterField,
  DashboardFilterGrid,
  DashboardFilterSection,
  DashboardSearchableSelect,
  DashboardSimpleSelect,
} from "@/components/kurikulum/DashboardFilterSection.jsx";
import { fetchDashboardGuruMapel } from "@/api/kurikulum/apiDashboard";
import { fetchTahunAjaran } from "@/api/kurikulum/apiTahunAjaran.js";

function formatNumber(value) {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatValue(value) {
  if (value === null || value === undefined) return "-";
  return formatNumber(value);
}

function normalizeSemesterValue(value) {
  if (String(value).toLowerCase() === "genap" || String(value) === "2") return "2";
  return "1";
}

function semesterValueToLabel(value) {
  return normalizeSemesterValue(value) === "2" ? "Genap" : "Ganjil";
}


/* -- Palette & Color Tokens ────────────────────────────────────────────── */
const DONUT_PALETTE = [
  { solid: "#265f9c", light: "#5b9fd4" }, // brand primary 500
  { solid: "#eda60f", light: "#f5ce6a" }, // brand secondary 500
  { solid: "#1a7a6e", light: "#39c2ab" }, // teal
  { solid: "#7c5cbf", light: "#b094e8" }, // purple
];

const NILAI_STATUS_COLORS = {
  tinggi: "#265f9c",
  sedang: "#eda60f",
  rendah: "#c62828",
};

const summaryConfig = [
  { key: "total_mapel_diampu", label: "Mapel Diampu", icon: BookOpen },
  { key: "total_atp", label: "Total ATP", icon: ListChecks },
  { key: "total_lesson_plan", label: "Lesson Plan", icon: ClipboardList },
  { key: "total_kelas_terlibat", label: "Kelas Terlibat", icon: UsersRound },
];

/* ── UI Components ─────────────────────────────────────────────────────── */
function SummaryCard({ label, value, icon, delay = 0 }) {
  const IconComponent = icon;

  return (
    <article
      className="boda-summary-card rounded-[var(--radius-boda-lg)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-elevation-1)]"
      style={{ animationDelay: `${delay}s` }}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-3">
          <div className="boda-icon-box">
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
        <span className="flex items-center gap-2 text-[12px] text-[var(--color-text-low-emphasis)] opacity-40">
          <IconComponent size={20} strokeWidth={1.5} />
        </span>
      </div>
    </article>
  );
}

function PanelCard({ title, subtitle, icon, children }) {
  const IconComponent = icon;

  return (
    <section className="rounded-[var(--radius-boda-lg)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-elevation-1)]">
      <div className="mb-5 space-y-1">
        <h2 className="flex items-center gap-3 text-[16px] font-medium text-[var(--color-text-high-emphasis)]">
          {IconComponent && <IconComponent size={24} strokeWidth={1.5} className="text-[var(--color-brand-primary-500)]" />}
          <span>{title}</span>
        </h2>
        <p className="text-[12px] text-[var(--color-text-low-emphasis)]">{subtitle}</p>
      </div>
      {children}
    </section>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex min-h-[220px] items-center justify-center rounded-[var(--radius-boda-md)] border border-dashed border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-4 py-8 text-center text-[13px] text-[var(--color-text-low-emphasis)]">
      {message}
    </div>
  );
}

/* ── Visualizations ────────────────────────────────────────────────────── */

// 1. Rata-Rata Nilai per Kelas
function NilaiTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload || {};
  return (
    <div className="rounded-[var(--radius-boda-md)] border border-[var(--color-border-subtle)] bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-bold text-[var(--color-text-high-emphasis)]">{label}</p>
      <p className="mt-1 text-[var(--color-text-low-emphasis)]">
        Rata-rata: <span className="font-semibold text-[var(--color-text-high-emphasis)]">{formatNumber(row.value)}</span>
      </p>
      <p className="text-[var(--color-text-low-emphasis)]">Siswa dinilai: {formatNumber(row.total_siswa_dinilai)}</p>
    </div>
  );
}

// 1. Nilai Per Kelas
function NilaiPerKelasChart({ data }) {
  if (!data?.length) return <EmptyState message="Belum ada data nilai per kelas pada periode ini." />;

  // Definisi Gradasi berdasarkan status (Tinggi, Sedang, Rendah) - Disamakan dengan Donut Chart
  const STATUS_GRADIENTS = {
    tinggi: { id: "barGradHigh", start: "#265f9c", end: "#4285f4" }, // Biru Royal
    sedang: { id: "barGradMedium", start: "#eda60f", end: "#ffca28" }, // Oranye Amber
    rendah: { id: "barGradLow", start: "#c62828", end: "#ef5350" }, // Merah Rose
  };

  return (
    <div className="h-[280px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 10, left: -20, bottom: 0 }}>
          <defs>
            {Object.values(STATUS_GRADIENTS).map((g) => (
              <linearGradient key={g.id} id={g.id} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={g.end} stopOpacity={1} />
                <stop offset="100%" stopColor={g.start} stopOpacity={1} />
              </linearGradient>
            ))}
            <filter id="barShadow">
              <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.15" />
            </filter>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" vertical={false} />
          <XAxis 
            dataKey="label" 
            tick={{ fontSize: 11, fontWeight: '600', fill: 'var(--color-text-low-emphasis)' }} 
            tickLine={false} 
            axisLine={{ stroke: "#e2e8f0" }} 
          />
          <YAxis 
            domain={[0, 100]} 
            tick={{ fontSize: 11, fill: 'var(--color-text-low-emphasis)' }} 
            tickLine={false} 
            axisLine={false} 
          />
          <Tooltip 
            content={<NilaiTooltip />} 
            cursor={{ fill: 'rgba(38, 95, 156, 0.04)' }}
          />
          <Bar 
            dataKey="value" 
            radius={[8, 8, 0, 0]} 
            maxBarSize={42}
            filter="url(#barShadow)"
          >
            {data.map((entry, index) => {
              const grad = STATUS_GRADIENTS[entry.status] || STATUS_GRADIENTS.sedang;
              return (
                <Cell 
                  key={`cell-${index}`} 
                  fill={`url(#${grad.id})`}
                  className="transition-all duration-300 hover:brightness-110 cursor-pointer" 
                />
              );
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// 2. Sebaran Kategori KKM Siswa
function KategoriKkmChart({ data }) {
  const total = useMemo(() => data?.reduce((acc, curr) => acc + (curr.value || 0), 0) || 0, [data]);
  if (!total) return <EmptyState message="Belum ada pencatatan nilai KKM pada periode ini." />;

  // Definisi Gradasi untuk masing-masing kategori
  const GRADIENTS = [
    { id: "gradHigh", start: "#265f9c", end: "#4285f4" },
    { id: "gradMedium", start: "#eda60f", end: "#ffca28" },
    { id: "gradLow", start: "#c62828", end: "#ef5350" },
  ];

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 h-[280px]">
      <div className="w-full sm:w-1/2 h-[220px] relative flex items-center justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <RPieChart>
            <defs>
              {GRADIENTS.map((g) => (
                <linearGradient key={g.id} id={g.id} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={g.start} />
                  <stop offset="100%" stopColor={g.end} />
                </linearGradient>
              ))}
              <filter id="shadow">
                <feDropShadow dx="0" dy="1" stdDeviation="2" floodOpacity="0.1" />
              </filter>
            </defs>
            <Pie
              data={data}
              dataKey="value"
              nameKey="label"
              cx="50%"
              cy="50%"
              innerRadius={62}
              outerRadius={88}
              paddingAngle={4}
              stroke="none"
              filter="url(#shadow)"
            >
              {data.map((entry, index) => (
                <Cell 
                  key={`pie-${index}`} 
                  fill={`url(#${GRADIENTS[index % GRADIENTS.length].id})`} 
                  className="transition-all duration-300 hover:opacity-80 cursor-pointer"
                />
              ))}
            </Pie>
            <Tooltip 
              contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 8px 16px rgba(0,0,0,0.1)' }}
              itemStyle={{ fontSize: '12px', fontWeight: '600' }}
              formatter={(val) => [`${val} Siswa`, "Jumlah"]} 
            />
          </RPieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
          <div className="bg-white/50 backdrop-blur-sm rounded-full w-[100px] h-[100px] flex flex-col items-center justify-center shadow-inner">
            <span className="text-[10px] uppercase font-bold tracking-wider text-[var(--color-text-low-emphasis)]">Total</span>
            <span className="text-3xl font-extrabold text-[var(--color-brand-primary-500)]">{formatNumber(total)}</span>
          </div>
        </div>
      </div>
      <div className="w-full sm:w-1/2 space-y-3 px-4">
        {data.map((entry, index) => {
          const pct = ((entry.value / total) * 100).toFixed(1);
          const grad = GRADIENTS[index % GRADIENTS.length];
          return (
            <div key={`legend-${index}`} className="group relative bg-[var(--color-background-default)] rounded-[var(--radius-boda-md)] p-2.5 border border-transparent hover:border-[rgba(38,95,156,0.1)] transition-all duration-200">
              <div className="flex items-center justify-between text-xs mb-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-3.5 h-3.5 rounded-full shadow-sm" style={{ background: `linear-gradient(to bottom, ${grad.start}, ${grad.end})` }} />
                  <span className="text-[var(--color-text-high-emphasis)] font-semibold">{entry.label}</span>
                </div>
                <span className="font-bold text-[14px]" style={{ color: grad.start }}>{formatNumber(entry.value)}</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden mt-1.5">
                <div 
                  className="h-full rounded-full transition-all duration-1000 ease-out" 
                  style={{ width: `${pct}%`, background: `linear-gradient(to right, ${grad.start}, ${grad.end})` }}
                />
              </div>
              <div className="flex justify-end mt-1">
                <span className="text-[10px] font-bold text-[var(--color-text-low-emphasis)]">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}



// 4. Status Lesson Plan per Mapel
function StackedLpPerMapelChart({ data }) {
  if (!data?.length) return <EmptyState message="Belum ada sebaran status lesson plan per mata pelajaran." />;

  return (
    <div className="h-[280px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="gradDisetujui" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2ecc71" stopOpacity={1} />
              <stop offset="100%" stopColor="#1a7a6e" stopOpacity={1} />
            </linearGradient>
            <linearGradient id="gradRevisi" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ef5350" stopOpacity={1} />
              <stop offset="100%" stopColor="#c62828" stopOpacity={1} />
            </linearGradient>
            <linearGradient id="gradDraft" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f1f5f9" stopOpacity={1} />
              <stop offset="100%" stopColor="#cbd5e1" stopOpacity={1} />
            </linearGradient>
            <filter id="stackShadow">
              <feDropShadow dx="0" dy="1" stdDeviation="2" floodOpacity="0.1" />
            </filter>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" vertical={false} />
          <XAxis 
            dataKey="label" 
            tick={{ fontSize: 10, fontWeight: '500' }} 
            tickLine={false} 
            axisLine={{ stroke: "#e2e8f0" }} 
          />
          <YAxis 
            tick={{ fontSize: 10 }} 
            tickLine={false} 
            axisLine={false} 
            allowDecimals={false} 
          />
          <Tooltip 
            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 8px 16px rgba(0,0,0,0.1)' }}
          />
          <Legend 
            verticalAlign="top" 
            align="right" 
            iconType="circle"
            wrapperStyle={{ fontSize: "11px", paddingBottom: "15px", fontWeight: '600' }} 
          />
          <Bar dataKey="disetujui" name="Validated" stackId="a" fill="url(#gradDisetujui)" filter="url(#stackShadow)" maxBarSize={40} />
          <Bar dataKey="revisi" name="Revisi" stackId="a" fill="url(#gradRevisi)" filter="url(#stackShadow)" maxBarSize={40} />
          <Bar dataKey="draft" name="Draft" stackId="a" fill="url(#gradDraft)" filter="url(#stackShadow)" radius={[6, 6, 0, 0]} maxBarSize={40} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// 5. Tren Aktivitas Lesson Plan
function TrendLpChart({ data }) {
  if (!data?.length) return <EmptyState message="Belum ada riwayat pembuatan lesson plan pada periode ini." />;

  return (
    <div className="h-[280px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 15, right: 15, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#265f9c" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#265f9c" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} tickLine={false} axisLine={{ stroke: "#e2e8f0" }} />
          <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
          <Tooltip />
          <Area type="monotone" dataKey="value" stroke="#265f9c" strokeWidth={2.5} fillOpacity={1} fill="url(#trendGradient)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ── Main Dashboard Page ───────────────────────────────────────────────── */
function DashboardPage() {
  const { user: storedUser } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const [tahunAjaranRows, setTahunAjaranRows] = useState([]);
  const [selectedTa, setSelectedTa] = useState("");
  const [selectedSemester, setSelectedSemester] = useState("1");
  const [filtersInitialized, setFiltersInitialized] = useState(false);

  const loadDashboard = useCallback(async (params = {}) => {
    try {
      setLoading(true);
      setMessage("");
      const res = await fetchDashboardGuruMapel(params);
      setData(res?.data ?? null);
    } catch (err) {
      console.error(err);
      setMessage("Gagal memuat data dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const res = await fetchTahunAjaran({ per_page: 100 });
        setTahunAjaranRows(Array.isArray(res?.data) ? res.data : []);
      } catch (err) { console.error(err); }
      loadDashboard();
    };
    init();
  }, [loadDashboard]);

  const charts = data?.charts ?? {};
  const summary = data?.summary ?? {};
  const tahunAjaranFilter = data?.tahun_ajaran_filter ?? null;
  const tahunAjaranAktif = data?.tahun_ajaran_aktif ?? null;
  const meta = data?.meta ?? { teacher: { name: "-" }, subject: { name: "Semua Mapel" } };

  const displayName = storedUser?.nama || meta.teacher?.name || "GURU MAPEL";
  const displayEmail = storedUser?.email || "guru@example.com";

  // Inisialisasi filter: prioritaskan tahunAjaranAktif dari server (IS_CURRENT=1)
  useEffect(() => {
    if (filtersInitialized) return;
    // Tunggu sampai response awal server datang dan ada data tahun ajaran
    if (!tahunAjaranAktif || tahunAjaranRows.length === 0) return;

    // Gunakan data aktif dari server (IS_CURRENT = 1)
    const taToSet = tahunAjaranAktif.TA;
    const semToSet = normalizeSemesterValue(tahunAjaranAktif.SEMESTER);

    setSelectedTa(taToSet);
    setSelectedSemester(semToSet);
    setFiltersInitialized(true);
  }, [filtersInitialized, tahunAjaranAktif, tahunAjaranRows]);

  // Fallback: Jika server tidak mengembalikan tahunAjaranAktif, gunakan baris pertama
  useEffect(() => {
    if (filtersInitialized) return;
    if (tahunAjaranRows.length === 0) return;
    // Tunggu beberapa saat untuk memastikan server sudah menjawab
    const timer = setTimeout(() => {
      if (!filtersInitialized) {
        setSelectedTa(tahunAjaranRows[0].TA);
        setSelectedSemester(normalizeSemesterValue(tahunAjaranRows[0].SEMESTER));
        setFiltersInitialized(true);
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [filtersInitialized, tahunAjaranRows]);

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

  const tahunAjaranOptions = useMemo(() => {
    const seen = new Set();
    return tahunAjaranRows.filter(i => i.TA && !seen.has(i.TA) && seen.add(i.TA)).map(i => ({ label: i.TA, value: i.TA }));
  }, [tahunAjaranRows]);

  const summaryCards = useMemo(() => summaryConfig.map(i => ({ ...i, value: summary[i.key] })), [summary]);

  return (
    <div className="min-h-screen bg-[var(--color-background-default)] text-[var(--color-text-high-emphasis)]">
      <style>{`
        .font-heading { font-family: var(--font-heading); }
        .font-body    { font-family: var(--font-body); }

        /* Summary card style */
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
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <PageContainer>
        <div className="p-4 md:p-6 space-y-6">
            <DashboardFilterSection>
              <DashboardFilterGrid className="xl:max-w-[520px]">
                <DashboardFilterField label="Tahun Ajaran">
                <DashboardSearchableSelect
                  id="ta-select"
                  value={selectedTa}
                  onChange={setSelectedTa}
                  options={tahunAjaranOptions}
                  placeholder="Cari tahun ajaran..."
                />
              </DashboardFilterField>

                <DashboardFilterField label="Semester">
                <DashboardSimpleSelect
                  id="semester-select"
                  value={selectedSemester}
                  onChange={setSelectedSemester}
                  options={[
                    { label: "Semester Ganjil", value: "1" },
                    { label: "Semester Genap", value: "2" },
                    ]}
                    placeholder="Pilih semester..."
                  />
                </DashboardFilterField>
              </DashboardFilterGrid>
            </DashboardFilterSection>

            {loading ? (
              <div className="space-y-6 animate-pulse">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[...Array(4)].map((_, i) => <div key={i} className="h-28 rounded-[var(--radius-boda-lg)] bg-[var(--color-surface)]" />)}
                </div>
                <div className="h-64 rounded-[var(--radius-boda-lg)] bg-[var(--color-surface)]" />
              </div>
            ) : (
              <>
                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {summaryCards.map((c, i) => <SummaryCard key={i} {...c} delay={i * 0.08} />)}
                </section>

                <div className="grid gap-6 lg:grid-cols-2">
                  <PanelCard title="Rata-Rata Nilai per Kelas" subtitle="Komparasi standing rata-rata nilai siswa pada kelas yang diampu." icon={BarChart3}>
                    <NilaiPerKelasChart data={charts.nilai_per_kelas} />
                  </PanelCard>
                  <PanelCard title="Sebaran Kategori KKM Siswa" subtitle="Proporsi akumulatif capaian nilai akhir siswa di atas atau di bawah KKM." icon={PieChart}>
                    <KategoriKkmChart data={charts.kategori_kkm_siswa} />
                  </PanelCard>
                  <PanelCard title="Status Penyusunan Lesson Plan per Mapel" subtitle="Sebaran kesiapan dan validasi perangkat ajar per mata pelajaran." icon={Sparkles}>
                    <StackedLpPerMapelChart data={charts.status_lp_per_mapel} />
                  </PanelCard>
                  <PanelCard title="Tren Aktivitas Pembuatan Lesson Plan Bulanan" subtitle="Pertumbuhan rekapitulasi lesson plan yang disusun sepanjang semester aktif." icon={TrendingUp}>
                    <TrendLpChart data={charts.trend_lesson_plan} />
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
