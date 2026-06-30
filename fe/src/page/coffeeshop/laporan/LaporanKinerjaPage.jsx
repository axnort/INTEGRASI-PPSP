import { useRef, useState } from 'react'
import DataTable from '../../../components/ui/DataTable.jsx'
import Button from '../../../components/ui/Button.jsx'
import { Card, CardBody } from '../../../components/ui/Card.jsx'
import LaporanPeriodFilter from './components/LaporanPeriodFilter.jsx'
import { useLaporanData } from './components/useLaporanData.js'
import { fetchKinerjaSiswa, fetchPresensiSiswa } from './laporanService.js'

const TABS = [
  { key: 'presensi', label: 'Presensi Siswa' },
  { key: 'kinerja', label: 'Kinerja Siswa' },
]

const printContent = (printRef, title) => {
  const content = printRef.current
  if (!content) return

  const iframe = document.createElement('iframe')
  iframe.style.display = 'none'
  document.body.appendChild(iframe)
  const printDocument = iframe.contentWindow.document

  printDocument.write(`
    <!doctype html>
    <html>
      <head>
        <title>${title}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; color: #1f2937; }
          .print-header { display: block !important; text-align: center; margin-bottom: 20px; }
          .print-header h2 { margin: 0 0 4px; font-size: 18px; }
          .print-header p { margin: 0; color: #64748b; font-size: 12px; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border-bottom: 1px solid #e5e7eb; padding: 8px 10px; font-size: 12px; }
          th { background: #f1f5f9; text-align: left; }
          .text-center { text-align: center; }
          .text-end { text-align: right; }
        </style>
      </head>
      <body>${content.innerHTML}</body>
    </html>
  `)
  printDocument.close()

  setTimeout(() => {
    iframe.contentWindow.focus()
    iframe.contentWindow.print()
    document.body.removeChild(iframe)
  }, 250)
}

function TabSwitcher({ activeTab, onChange }) {
  return (
    <div className="btn-group" role="group" aria-label="Tab laporan kinerja">
      {TABS.map((tab) => (
        <button
          key={tab.key}
          type="button"
          className={`btn ${activeTab === tab.key ? 'btn-primary' : 'btn-outline-primary'}`}
          onClick={() => onChange(tab.key)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}

function MetricCard({ label, value, icon, colorClass = 'text-primary' }) {
  return (
    <div className="col-12 col-md-4">
      <Card className="shadow-sm border-0 h-100">
        <CardBody className="p-3">
          <div className="d-flex align-items-center justify-content-between">
            <div>
              <div className="text-muted small">{label}</div>
              <div className={`h4 mb-0 fw-bold ${colorClass}`}>{value}</div>
            </div>
            <i className={`bi ${icon} fs-3 ${colorClass} opacity-75`}></i>
          </div>
        </CardBody>
      </Card>
    </div>
  )
}

function PresensiContent({ data, loading, error, periodLabel, printRef }) {
  const summary = data?.summary ?? {}
  const statusSummary = summary.status_summary ?? {}
  const rows = (data?.data ?? []).map((item, index) => ({
    ...item,
    id: item.id_siswa_tetap ?? index,
    no: index + 1,
    hadir: item.status_summary?.HADIR ?? 0,
    terlambat: item.status_summary?.TERLAMBAT ?? 0,
    izin: item.status_summary?.IZIN ?? 0,
    sakit: item.status_summary?.SAKIT ?? 0,
    tidak_hadir: item.status_summary?.['TIDAK HADIR'] ?? 0,
  }))

  const columns = [
    { key: 'no', label: 'No', align: 'center', sortable: false },
    {
      key: 'nama_siswa',
      label: 'Nama Siswa',
      render: (value) => <span className="fw-semibold text-dark">{value ?? '-'}</span>,
    },
    { key: 'nisn_siswa', label: 'NISN' },
    { key: 'kelas', label: 'Kelas' },
    { key: 'total_jadwal', label: 'Total Jadwal', align: 'center' },
    { key: 'hadir', label: 'Hadir', align: 'center' },
    { key: 'terlambat', label: 'Terlambat', align: 'center' },
    { key: 'izin', label: 'Izin', align: 'center' },
    { key: 'sakit', label: 'Sakit', align: 'center' },
    { key: 'tidak_hadir', label: 'Tidak Hadir', align: 'center' },
    {
      key: 'persentase_kehadiran',
      label: '% Kehadiran',
      align: 'center',
      render: (value) => <span className="fw-bold text-primary">{value ?? 0}%</span>,
    },
  ]

  return (
    <div className="d-flex flex-column gap-3" ref={printRef}>
      <div className="print-header d-none">
        <h2>LAPORAN PRESENSI SISWA</h2>
        <p>BOP'S COFFEE & EATERY - Periode: {periodLabel}</p>
      </div>
      <div className="row g-3">
        <MetricCard label="Total Siswa" value={summary.total_siswa ?? 0} icon="bi-people" />
        <MetricCard label="Total Jadwal" value={summary.total_jadwal ?? 0} icon="bi-calendar-check" colorClass="text-info" />
        <MetricCard label="Hadir" value={statusSummary.HADIR ?? 0} icon="bi-check2-circle" colorClass="text-success" />
      </div>
      {error ? <div className="alert alert-danger">{error}</div> : null}
      <DataTable
        columns={columns}
        data={rows}
        loading={loading}
        emptyText="Tidak ada data presensi untuk periode ini."
        skeletonRows={5}
      />
    </div>
  )
}

function KinerjaContent({ data, loading, error, periodLabel, printRef }) {
  const summary = data?.summary ?? {}
  const rows = (data?.data ?? []).map((item, index) => ({
    ...item,
    id: item.id_siswa_tetap ?? index,
    no: index + 1,
  }))

  const columns = [
    { key: 'no', label: 'No', align: 'center', sortable: false },
    {
      key: 'nama_siswa',
      label: 'Nama Siswa',
      render: (value) => <span className="fw-semibold text-dark">{value ?? '-'}</span>,
    },
    { key: 'nisn_siswa', label: 'NISN' },
    { key: 'total_penilaian', label: 'Total Penilaian', align: 'center' },
    {
      key: 'rata_rata_nilai',
      label: 'Rata-rata',
      align: 'center',
      render: (value) => <span className="fw-bold text-primary">{value ?? 0}</span>,
    },
    { key: 'nilai_terendah', label: 'Terendah', align: 'center' },
    { key: 'nilai_tertinggi', label: 'Tertinggi', align: 'center' },
    { key: 'total_terverifikasi', label: 'Terverifikasi', align: 'center' },
  ]

  return (
    <div className="d-flex flex-column gap-3" ref={printRef}>
      <div className="print-header d-none">
        <h2>LAPORAN KINERJA SISWA</h2>
        <p>BOP'S COFFEE & EATERY - Periode: {periodLabel}</p>
      </div>
      <div className="row g-3">
        <MetricCard label="Total Siswa Dinilai" value={summary.total_siswa ?? 0} icon="bi-people" />
        <MetricCard label="Total Penilaian" value={summary.total_penilaian ?? 0} icon="bi-clipboard-check" colorClass="text-info" />
        <MetricCard label="Rata-rata Keseluruhan" value={summary.rata_rata_keseluruhan ?? 0} icon="bi-star" colorClass="text-warning" />
      </div>
      {error ? <div className="alert alert-danger">{error}</div> : null}
      <DataTable
        columns={columns}
        data={rows}
        loading={loading}
        emptyText="Tidak ada data kinerja untuk periode ini."
        skeletonRows={5}
      />
    </div>
  )
}

function LaporanKinerjaPage() {
  const [activeTab, setActiveTab] = useState('presensi')
  const printRef = useRef(null)
  const presensi = useLaporanData(fetchPresensiSiswa)
  const kinerja = useLaporanData(fetchKinerjaSiswa)
  const current = activeTab === 'presensi' ? presensi : kinerja
  const periodLabel = current.data?.period?.label ?? '-'

  return (
    <div className="d-flex flex-column gap-3">
      <Card className="shadow-sm border-0">
        <CardBody className="p-4">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
            <div>
              <div className="text-muted small fw-bold text-uppercase mb-1">Laporan Kinerja Siswa</div>
              <h4 className="mb-1 fw-bold text-dark">
                {activeTab === 'presensi' ? 'Presensi Siswa' : 'Kinerja Siswa'}
              </h4>
              <p className="mb-0 text-muted">Periode: {periodLabel}</p>
            </div>
            <Button onClick={() => printContent(printRef, `Laporan Kinerja Siswa - ${periodLabel}`)} className="d-inline-flex align-items-center gap-2">
              <i className="bi bi-printer"></i>
              Export PDF
            </Button>
          </div>
        </CardBody>
      </Card>

      <TabSwitcher activeTab={activeTab} onChange={setActiveTab} />
      <LaporanPeriodFilter
        periodType={current.periodType}
        onPeriodTypeChange={current.setPeriodType}
        year={current.year}
        onYearChange={current.setYear}
        month={current.month}
        onMonthChange={current.setMonth}
        week={current.week}
        onWeekChange={current.setWeek}
        semester={current.semester}
        onSemesterChange={current.setSemester}
      />
      {activeTab === 'presensi' ? (
        <PresensiContent
          data={presensi.data}
          loading={presensi.loading}
          error={presensi.error}
          periodLabel={periodLabel}
          printRef={printRef}
        />
      ) : (
        <KinerjaContent
          data={kinerja.data}
          loading={kinerja.loading}
          error={kinerja.error}
          periodLabel={periodLabel}
          printRef={printRef}
        />
      )}
    </div>
  )
}

export default LaporanKinerjaPage
