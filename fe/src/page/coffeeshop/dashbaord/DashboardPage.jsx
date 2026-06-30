import { useEffect, useMemo, useState } from 'react'
import {
  CashflowAreaChart,
  ChartCard,
  EmptyChartState,
  HorizontalBarChart,
  StatCard,
} from '../../../components/dashboard/index.js'
import { Card, CardBody } from '../../../components/ui/Card.jsx'
import LaporanPeriodFilter from '../laporan/components/LaporanPeriodFilter.jsx'
import {
  fetchArusKas,
  fetchKinerjaSiswa,
  fetchLabaRugi,
  fetchMenuKurangLaku,
  fetchMenuPalingLaris,
  fetchPresensiSiswa,
} from '../laporan/laporanService.js'

const formatRupiah = (num) => {
  if (num == null || Number.isNaN(Number(num))) return 'Rp 0'
  return `Rp ${Number(num).toLocaleString('id-ID')}`
}

const getCurrentWeekOfMonth = (date) => Math.max(1, Math.ceil(date.getDate() / 7))

const getErrorMessage = (err) =>
  err?.response?.data?.message || err?.message || 'Gagal memuat data dashboard.'

function DashboardPage() {
  const now = useMemo(() => new Date(), [])
  const [periodType, setPeriodType] = useState('monthly')
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [week, setWeek] = useState(getCurrentWeekOfMonth(now))
  const [semester, setSemester] = useState(now.getMonth() + 1 <= 6 ? 1 : 2)
  const [data, setData] = useState({
    arusKas: null,
    labaRugi: null,
    menuLaris: null,
    menuKurangLaku: null,
    presensi: null,
    kinerja: null,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const filters = useMemo(
    () => ({ periodType, year, month, week, semester }),
    [month, periodType, semester, week, year],
  )

  useEffect(() => {
    let active = true

    async function loadDashboard() {
      setLoading(true)
      setError('')

      try {
        const [
          arusKas,
          labaRugi,
          menuLaris,
          menuKurangLaku,
          presensi,
          kinerja,
        ] = await Promise.all([
          fetchArusKas(filters),
          fetchLabaRugi(filters),
          fetchMenuPalingLaris({ ...filters, limit: 5 }),
          fetchMenuKurangLaku({ ...filters, limit: 5 }),
          fetchPresensiSiswa(filters),
          fetchKinerjaSiswa(filters),
        ])

        if (!active) return

        setData({
          arusKas,
          labaRugi,
          menuLaris,
          menuKurangLaku,
          presensi,
          kinerja,
        })
      } catch (err) {
        if (active) setError(getErrorMessage(err))
      } finally {
        if (active) setLoading(false)
      }
    }

    loadDashboard()

    return () => {
      active = false
    }
  }, [filters])

  const summary = {
    kasMasuk: data.arusKas?.summary?.kas_masuk ?? 0,
    kasKeluar: data.arusKas?.summary?.kas_keluar ?? 0,
    kasBersih: data.arusKas?.summary?.kas_bersih ?? 0,
    labaBersih: data.labaRugi?.summary?.laba_bersih ?? 0,
    totalSiswa: data.presensi?.summary?.total_siswa ?? 0,
    rataKinerja: data.kinerja?.summary?.rata_rata_keseluruhan ?? 0,
  }

  const periodLabel =
    data.arusKas?.period?.label
    || data.labaRugi?.period?.label
    || data.menuLaris?.period?.label
    || '-'

  const cashflowChartData = [
    {
      month: periodLabel === '-' ? 'Periode' : periodLabel,
      income: summary.kasMasuk,
      expense: summary.kasKeluar,
    },
  ]

  const menuLarisChartData = (data.menuLaris?.data ?? []).map((item) => ({
    label: item.nama_menu ?? '-',
    value: Number(item.total_penjualan ?? 0),
  }))

  const menuKurangChartData = (data.menuKurangLaku?.data ?? []).map((item) => ({
    label: item.nama_menu ?? '-',
    value: Number(item.total_penjualan ?? 0),
  }))

  const statusSummary = data.presensi?.summary?.status_summary ?? {}
  const kinerjaRows = (data.kinerja?.data ?? []).slice(0, 5)

  return (
    <div className="d-flex flex-column gap-4">
      <Card className="shadow-sm border-0">
        <CardBody className="p-4">
          <div className="d-flex flex-column flex-lg-row justify-content-between gap-3">
            <div>
              <div className="text-muted small fw-bold text-uppercase mb-1">Dashboard Coffee Shop</div>
              <h4 className="mb-1 fw-bold text-dark">Ringkasan Operasional</h4>
              <p className="mb-0 text-muted">Periode: {periodLabel}</p>
            </div>
            <div className="d-flex align-items-center gap-2 text-primary">
              <i className="bi bi-cup-hot fs-3"></i>
              <span className="fw-semibold">BOP'S Coffee & Eatery</span>
            </div>
          </div>
        </CardBody>
      </Card>

      <LaporanPeriodFilter
        periodType={periodType}
        onPeriodTypeChange={setPeriodType}
        year={year}
        onYearChange={setYear}
        month={month}
        onMonthChange={setMonth}
        week={week}
        onWeekChange={setWeek}
        semester={semester}
        onSemesterChange={setSemester}
      />

      {error ? (
        <div className="alert alert-danger d-flex align-items-center gap-2 mb-0">
          <i className="bi bi-exclamation-circle"></i>
          <span>{error}</span>
        </div>
      ) : null}

      <div className="row g-3">
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            title="Kas Masuk"
            value={loading ? 'Memuat...' : formatRupiah(summary.kasMasuk)}
            subtitle="Total pemasukan periode ini"
            icon="bi-arrow-up-right"
            textColorClass="text-success"
            topBorderColor="#10b981"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            title="Kas Keluar"
            value={loading ? 'Memuat...' : formatRupiah(summary.kasKeluar)}
            subtitle="Total pengeluaran periode ini"
            icon="bi-arrow-down-right"
            textColorClass="text-danger"
            topBorderColor="#ef4444"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            title="Saldo Bersih"
            value={loading ? 'Memuat...' : formatRupiah(summary.kasBersih)}
            subtitle="Kas masuk dikurangi kas keluar"
            textColorClass={summary.kasBersih >= 0 ? 'text-primary' : 'text-danger'}
            topBorderColor="#2f67a6"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            title="Laba Bersih"
            value={loading ? 'Memuat...' : formatRupiah(summary.labaBersih)}
            subtitle="Pendapatan dikurangi total beban"
            textColorClass={summary.labaBersih >= 0 ? 'text-success' : 'text-danger'}
            topBorderColor={summary.labaBersih >= 0 ? '#10b981' : '#ef4444'}
          />
        </div>
      </div>

      <div className="row g-4">
        <div className="col-12 col-xl-7">
          <ChartCard title="Arus Kas" height={300}>
            {loading ? (
              <EmptyChartState message="Memuat data arus kas..." />
            ) : summary.kasMasuk || summary.kasKeluar ? (
              <CashflowAreaChart data={cashflowChartData} formatRupiah={formatRupiah} />
            ) : (
              <EmptyChartState />
            )}
          </ChartCard>
        </div>
        <div className="col-12 col-xl-5">
          <Card className="shadow-sm border-0 h-100">
            <CardBody className="p-4">
              <h6 className="fw-bold text-dark mb-3">Presensi Siswa</h6>
              <div className="row g-3">
                <div className="col-6">
                  <div className="rounded-3 bg-light p-3">
                    <div className="text-muted small">Total Siswa</div>
                    <div className="h4 mb-0 fw-bold text-dark">{loading ? '-' : summary.totalSiswa}</div>
                  </div>
                </div>
                <div className="col-6">
                  <div className="rounded-3 bg-light p-3">
                    <div className="text-muted small">Rata-rata Kinerja</div>
                    <div className="h4 mb-0 fw-bold text-primary">{loading ? '-' : summary.rataKinerja}</div>
                  </div>
                </div>
                {['HADIR', 'TERLAMBAT', 'IZIN', 'SAKIT', 'TIDAK HADIR'].map((status) => (
                  <div key={status} className="col-12">
                    <div className="d-flex justify-content-between border-bottom py-2">
                      <span className="text-muted">{status}</span>
                      <span className="fw-semibold text-dark">{loading ? '-' : statusSummary[status] ?? 0}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-12 col-xl-6">
          <ChartCard title="Menu Paling Laris" height={350}>
            {loading ? (
              <EmptyChartState message="Memuat data penjualan..." />
            ) : menuLarisChartData.length ? (
              <HorizontalBarChart data={menuLarisChartData} formatRupiah={formatRupiah} />
            ) : (
              <EmptyChartState />
            )}
          </ChartCard>
        </div>
        <div className="col-12 col-xl-6">
          <ChartCard title="Menu Kurang Laku" height={350}>
            {loading ? (
              <EmptyChartState message="Memuat data penjualan..." />
            ) : menuKurangChartData.length ? (
              <HorizontalBarChart data={menuKurangChartData} formatRupiah={formatRupiah} />
            ) : (
              <EmptyChartState />
            )}
          </ChartCard>
        </div>
      </div>

      <Card className="shadow-sm border-0">
        <CardBody className="p-4">
          <h6 className="fw-bold text-dark mb-3">Kinerja Siswa Teratas</h6>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Nama Siswa</th>
                  <th className="text-center">Total Penilaian</th>
                  <th className="text-center">Rata-rata</th>
                  <th className="text-center">Terverifikasi</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="4" className="text-center text-muted py-4">Memuat data...</td>
                  </tr>
                ) : kinerjaRows.length ? (
                  kinerjaRows.map((item, index) => (
                    <tr key={item.id_siswa_tetap ?? index}>
                      <td className="fw-semibold">{item.nama_siswa ?? '-'}</td>
                      <td className="text-center">{item.total_penilaian ?? 0}</td>
                      <td className="text-center fw-bold text-primary">{item.rata_rata_nilai ?? 0}</td>
                      <td className="text-center">{item.total_terverifikasi ?? 0}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="text-center text-muted py-4">
                      Belum ada data kinerja untuk periode ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>
    </div>
  )
}

export default DashboardPage
