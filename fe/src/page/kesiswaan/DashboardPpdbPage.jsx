import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import FormSelect from "../../components/ui/FormSelect.jsx";
import {
    ChartCard,
    EmptyChart,
    MetricCard,
    formatNumber,
} from "../../components/kesiswaan/ActorModuleUi.jsx";
import { getDashboardPpdb } from "../../api/kesiswaan/ppdb-api.js";
import { useAlert } from "../../hooks/useAlert.js";

const COLORS = ["#2e7d32", "#c62828", "#eda60f", "#265f9c", "#6f42c1"];
const GENDER_COLORS = ["#265f9c", "#eda60f"];

const DashboardPpdbPage = () => {
    const alert = useAlert();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [filters, setFilters] = useState({ kode_ta: "all", jalur: "all", pilihan_prodi: "all" });

    const params = useMemo(() => filters, [filters]);
    const load = useCallback(async () => {
        setLoading(true);
        try {
            setData(await getDashboardPpdb(params));
        } catch (error) {
            alert.error(error.message || "Dashboard PPDB gagal dimuat.");
        } finally {
            setLoading(false);
        }
    }, [alert, params]);

    useEffect(() => { load(); }, [load]);

    const summary = data?.summary || {};
    const years = (data?.tahun_ajaran || []).map((item) => ({
        value: item.KODE_TA,
        label: `${item.TA}${item.SEMESTER ? ` - ${item.SEMESTER}` : ""}`,
    }));
    const jalur = [...new Set((data?.per_jalur || []).map((item) => item.NAMA_JALUR))].filter(Boolean);
    const prodi = [...new Set((data?.per_jurusan || []).map((item) => item.PILIHAN_PRODI))].filter(Boolean);
    const statusData = (data?.status_penerimaan || []).map((item) => ({ name: item.STATUS, value: item.total }));
    const jurusanMap = new Map();
    (data?.per_jurusan || []).forEach((item) => {
        const row = jurusanMap.get(item.PILIHAN_PRODI) || { name: item.PILIHAN_PRODI };
        row[item.STATUS] = item.total;
        jurusanMap.set(item.PILIHAN_PRODI, row);
    });
    const jalurMap = new Map();
    (data?.per_jalur || []).forEach((item) => {
        const row = jalurMap.get(item.NAMA_JALUR) || { name: item.NAMA_JALUR };
        row[item.STATUS] = item.total;
        jalurMap.set(item.NAMA_JALUR, row);
    });
    const trendData = (data?.tren_bulanan || []).map((item) => ({
        name: item.tahun_ajaran,
        pendaftar: item.total,
    }));
    const asalSekolahData = (data?.asal_sekolah || []).map((item) => ({
        name: item.ASAL_SEKOLAH,
        total: item.total,
    }));
    const genderData = (data?.sebaran_gender || []).map((item) => ({
        name: item.label,
        total: item.total,
    }));
    const agamaData = (data?.sebaran_agama || []).map((item) => ({
        name: item.AGAMA_CALON,
        total: item.total,
    }));
    const nilaiData = (data?.rata_nilai || []).map((item) => ({
        name: item.PILIHAN_PRODI,
        "B. Indonesia": item.avg_indo,
        "B. Inggris": item.avg_ing,
        Matematika: item.avg_mtk,
        IPA: item.avg_ipa,
    }));

    return (
        <div className="d-flex flex-column gap-3">
            <style>{`
                .ppdb-filter-grid {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    gap: 1rem;
                    align-items: end;
                }

                .ppdb-metric-grid {
                    display: grid;
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: .75rem;
                }

                .ppdb-chart-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 1rem;
                }

                .ppdb-filter-grid > *,
                .ppdb-metric-grid > *,
                .ppdb-chart-grid > * {
                    min-width: 0;
                }

                @media (max-width: 991.98px) {
                    .ppdb-filter-grid,
                    .ppdb-metric-grid,
                    .ppdb-chart-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }
                }

                @media (max-width: 575.98px) {
                    .ppdb-filter-grid,
                    .ppdb-metric-grid,
                    .ppdb-chart-grid {
                        grid-template-columns: 1fr;
                    }
                }
            `}</style>
            <div className="card shadow-sm border-0"><div className="card-body">
                <div className="ppdb-filter-grid">
                    <div>
                        <FormSelect label="Tahun Ajaran" value={filters.kode_ta} placeholder={null}
                            options={[{ value: "all", label: "Semua tahun ajaran" }, ...years]}
                            wrapperClassName="mb-0" onChange={(e) => setFilters((v) => ({ ...v, kode_ta: e.target.value }))} />
                    </div>
                    <div>
                        <FormSelect label="Jalur" value={filters.jalur} placeholder={null}
                            options={[{ value: "all", label: "Semua jalur" }, ...jalur.map((value) => ({ value, label: value }))]}
                            wrapperClassName="mb-0" onChange={(e) => setFilters((v) => ({ ...v, jalur: e.target.value }))} />
                    </div>
                    <div>
                        <FormSelect label="Program Keahlian" value={filters.pilihan_prodi} placeholder={null}
                            options={[{ value: "all", label: "Semua program keahlian" }, ...prodi.map((value) => ({ value, label: value }))]}
                            wrapperClassName="mb-0" onChange={(e) => setFilters((v) => ({ ...v, pilihan_prodi: e.target.value }))} />
                    </div>
                </div>
            </div></div>

            <div className="ppdb-metric-grid">
                {[
                    ["Total Pendaftar", summary.total, "Calon siswa terdaftar", "bi-people", "neutral"],
                    ["Diterima", summary.diterima, "Status akhir diterima", "bi-person-check", "success"],
                    ["Tidak Diterima", summary.ditolak, "Status akhir tidak diterima", "bi-person-x", "danger"],
                    ["Dalam Proses", summary.proses, "Menunggu tahapan berikutnya", "bi-hourglass-split", "warning"],
                ].map(([label, value, helper, icon, tone]) => (
                    <div key={label}>
                        <MetricCard label={label} value={formatNumber(value)} helper={helper} icon={icon} tone={tone} />
                    </div>
                ))}
            </div>

            <div className="ppdb-chart-grid">
                <div>
                    <ChartCard title="Status Penerimaan" subtitle="Komposisi hasil seleksi calon siswa.">
                        {loading ? <EmptyChart loading /> : statusData.some((item) => item.value) ? (
                            <ResponsiveContainer>
                                <PieChart><Pie data={statusData} dataKey="value" nameKey="name" innerRadius={65} outerRadius={100}>
                                    {statusData.map((item, index) => <Cell key={item.name} fill={COLORS[index]} />)}
                                </Pie><Tooltip /><Legend /></PieChart>
                            </ResponsiveContainer>
                        ) : <EmptyChart />}
                    </ChartCard>
                </div>
                <div>
                    <ChartCard title="Pendaftar per Program Keahlian" subtitle="Perbandingan status pendaftar per pilihan program.">
                        {loading ? <EmptyChart loading /> : jurusanMap.size ? (
                            <ResponsiveContainer>
                                <BarChart data={[...jurusanMap.values()]}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip /><Legend />
                                    <Bar dataKey="Diterima" fill={COLORS[0]} />
                                    <Bar dataKey="Tidak Diterima" fill={COLORS[1]} />
                                    <Bar dataKey="Proses" fill={COLORS[2]} />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : <EmptyChart />}
                    </ChartCard>
                </div>
            </div>

            <div className="ppdb-chart-grid">
                <div>
                    <ChartCard title="Tren Pendaftaran" subtitle="Jumlah pendaftar per tahun ajaran.">
                        {loading ? <EmptyChart loading /> : trendData.length ? (
                            <ResponsiveContainer>
                                <AreaChart data={trendData}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="name" />
                                    <YAxis allowDecimals={false} />
                                    <Tooltip />
                                    <Area
                                        type="monotone"
                                        dataKey="pendaftar"
                                        name="Pendaftar"
                                        stroke={COLORS[3]}
                                        fill={COLORS[3]}
                                        fillOpacity={0.16}
                                        strokeWidth={2}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        ) : <EmptyChart />}
                    </ChartCard>
                </div>

                <div>
                    <ChartCard title="Jalur Pendaftaran" subtitle="Sebaran status berdasarkan jalur.">
                        {loading ? <EmptyChart loading /> : jalurMap.size ? (
                            <ResponsiveContainer>
                                <BarChart data={[...jalurMap.values()]}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="name" />
                                    <YAxis allowDecimals={false} />
                                    <Tooltip />
                                    <Legend />
                                    <Bar dataKey="Diterima" fill={COLORS[0]} />
                                    <Bar dataKey="Tidak Diterima" fill={COLORS[1]} />
                                    <Bar dataKey="Proses" fill={COLORS[2]} />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : <EmptyChart />}
                    </ChartCard>
                </div>
            </div>

            <div className="ppdb-chart-grid">
                <div>
                    <ChartCard title="Asal Sekolah" subtitle="Top asal sekolah calon siswa.">
                        {loading ? <EmptyChart loading /> : asalSekolahData.length ? (
                            <ResponsiveContainer>
                                <BarChart
                                    data={asalSekolahData}
                                    layout="vertical"
                                    margin={{ top: 5, right: 16, bottom: 5, left: 0 }}
                                >
                                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                    <XAxis type="number" allowDecimals={false} />
                                    <YAxis type="category" dataKey="name" width={95} tick={{ fontSize: 11 }} />
                                    <Tooltip />
                                    <Bar dataKey="total" name="Pendaftar" fill={COLORS[3]} />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : <EmptyChart />}
                    </ChartCard>
                </div>

                <div>
                    <ChartCard title="Gender" subtitle="Sebaran jenis kelamin calon siswa.">
                        {loading ? <EmptyChart loading /> : genderData.some((item) => item.total) ? (
                            <ResponsiveContainer>
                                <PieChart>
                                    <Pie data={genderData} dataKey="total" nameKey="name" innerRadius={65} outerRadius={100}>
                                        {genderData.map((item, index) => (
                                            <Cell key={item.name} fill={GENDER_COLORS[index % GENDER_COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : <EmptyChart />}
                    </ChartCard>
                </div>
            </div>

            <div className="ppdb-chart-grid">
                <div>
                    <ChartCard title="Agama" subtitle="Sebaran agama calon siswa.">
                        {loading ? <EmptyChart loading /> : agamaData.length ? (
                            <ResponsiveContainer>
                                <BarChart data={agamaData}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="name" />
                                    <YAxis allowDecimals={false} />
                                    <Tooltip />
                                    <Bar dataKey="total" name="Jumlah" fill={COLORS[3]} />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : <EmptyChart />}
                    </ChartCard>
                </div>

                <div>
                    <ChartCard title="Rata-rata Nilai per Program Keahlian" subtitle="Perbandingan nilai calon siswa.">
                        {loading ? <EmptyChart loading /> : nilaiData.length ? (
                            <ResponsiveContainer>
                                <BarChart data={nilaiData}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="name" />
                                    <YAxis domain={[0, 100]} />
                                    <Tooltip />
                                    <Legend />
                                    <Bar dataKey="B. Indonesia" fill={COLORS[3]} />
                                    <Bar dataKey="B. Inggris" fill={COLORS[0]} />
                                    <Bar dataKey="Matematika" fill={COLORS[2]} />
                                    <Bar dataKey="IPA" fill={COLORS[1]} />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : <EmptyChart />}
                    </ChartCard>
                </div>
            </div>
        </div>
    );
};

export default DashboardPpdbPage;
