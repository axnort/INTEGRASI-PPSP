import { useRef, useState } from 'react'
import DataTable from '../../../components/ui/DataTable.jsx'
import Button from '../../../components/ui/Button.jsx'
import { Card, CardBody } from '../../../components/ui/Card.jsx'
import LaporanPeriodFilter from './components/LaporanPeriodFilter.jsx'
import { useLaporanData } from './components/useLaporanData.js'
import { fetchArusKas, fetchLabaRugi } from './laporanService.js'

const TABS = [
  { key: 'arus-kas', label: 'Arus Kas' },
  { key: 'laba-rugi', label: 'Laba Rugi' },
]

const formatRupiah = (num) => {
  if (num == null || Number.isNaN(Number(num))) return 'Rp 0'
  return `Rp ${Number(num).toLocaleString('id-ID')}`
}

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

function PageHeader({ activeTab, periodLabel, onPrint }) {
  return (
    <Card className="shadow-sm border-0">
      <CardBody className="p-4">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
          <div>
            <div className="text-muted small fw-bold text-uppercase mb-1">Laporan Keuangan</div>
            <h4 className="mb-1 fw-bold text-dark">
              {activeTab === 'arus-kas' ? 'Arus Kas' : 'Laba Rugi'}
            </h4>
            <p className="mb-0 text-muted">Periode: {periodLabel}</p>
          </div>
          <Button onClick={onPrint} className="d-inline-flex align-items-center gap-2">
            <i className="bi bi-printer"></i>
            Export PDF
          </Button>
        </div>
      </CardBody>
    </Card>
  )
}

function TabSwitcher({ activeTab, onChange }) {
  return (
    <div className="btn-group" role="group" aria-label="Tab laporan keuangan">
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

function ArusKasContent({ data, loading, error, periodLabel, printRef }) {
  const summary = data?.summary ?? {}
  const rows = (data?.transactions ?? []).map((item, index) => ({
    ...item,
    id: item.id ?? index,
    no: index + 1,
  }))

  if (rows.length) {
    rows.push({
      id: 'total',
      no: '',
      tanggal: '',
      keterangan: 'Total',
      pemasukan: summary.kas_masuk,
      pengeluaran: summary.kas_keluar,
      isSummary: true,
    })
    rows.push({
      id: 'saldo',
      no: '',
      tanggal: '',
      keterangan: 'Saldo akhir',
      pemasukan: '',
      pengeluaran: summary.kas_bersih,
      isSummary: true,
    })
  }

  const columns = [
    { key: 'no', label: 'No', align: 'center', sortable: false },
    { key: 'tanggal', label: 'Tanggal' },
    {
      key: 'keterangan',
      label: 'Keterangan',
      render: (value, row) => <span className={row.isSummary ? 'fw-bold' : ''}>{value}</span>,
    },
    {
      key: 'pemasukan',
      label: 'Pemasukan',
      align: 'right',
      render: (value, row) => <span className={row.isSummary ? 'fw-bold' : ''}>{value ? formatRupiah(value) : ''}</span>,
    },
    {
      key: 'pengeluaran',
      label: 'Pengeluaran',
      align: 'right',
      render: (value, row) => <span className={row.isSummary ? 'fw-bold' : ''}>{value ? formatRupiah(value) : ''}</span>,
    },
  ]

  return (
    <div ref={printRef}>
      <div className="print-header d-none">
        <h2>LAPORAN ARUS KAS</h2>
        <p>BOP'S COFFEE & EATERY - Periode: {periodLabel}</p>
      </div>
      {error ? <div className="alert alert-danger">{error}</div> : null}
      <DataTable
        columns={columns}
        data={rows}
        loading={loading}
        emptyText="Tidak ada data arus kas untuk periode ini."
        skeletonRows={5}
      />
    </div>
  )
}

function LabaRugiContent({ data, loading, error, periodLabel, printRef }) {
  const summary = data?.summary ?? {}
  const rows = [
    { id: 'pendapatan', komponen: 'Pendapatan Penjualan', jumlah: summary.pendapatan_penjualan, keterangan: `${summary.jumlah_transaksi_penjualan ?? 0} transaksi` },
    { id: 'diskon', komponen: 'Potongan Diskon', jumlah: summary.potongan_diskon, keterangan: 'Potongan promo atau diskon' },
    { id: 'hpp', komponen: 'HPP Penjualan', jumlah: summary.hpp_penjualan, keterangan: 'Biaya bahan baku per menu' },
    { id: 'laba-kotor', komponen: 'Laba Kotor', jumlah: summary.laba_kotor, keterangan: 'Pendapatan dikurangi HPP', isSummary: true },
    { id: 'operasional', komponen: 'Pengeluaran Operasional', jumlah: summary.pengeluaran_operasional, keterangan: 'Biaya operasional non bahan baku' },
    { id: 'beban', komponen: 'Total Beban', jumlah: summary.total_beban_laba_rugi, keterangan: 'HPP ditambah operasional' },
    { id: 'laba-bersih', komponen: 'Laba Bersih', jumlah: summary.laba_bersih, keterangan: 'Pendapatan dikurangi total beban', isSummary: true },
  ].map((item, index) => ({ ...item, no: index + 1 }))

  const columns = [
    { key: 'no', label: 'No', align: 'center', sortable: false },
    {
      key: 'komponen',
      label: 'Komponen',
      render: (value, row) => <span className={row.isSummary ? 'fw-bold' : ''}>{value}</span>,
    },
    {
      key: 'jumlah',
      label: 'Jumlah',
      align: 'right',
      render: (value, row) => <span className={row.isSummary ? 'fw-bold text-primary' : 'fw-semibold'}>{formatRupiah(value)}</span>,
    },
    { key: 'keterangan', label: 'Keterangan' },
  ]

  return (
    <div ref={printRef}>
      <div className="print-header d-none">
        <h2>LAPORAN LABA RUGI</h2>
        <p>BOP'S COFFEE & EATERY - Periode: {periodLabel}</p>
      </div>
      {error ? <div className="alert alert-danger">{error}</div> : null}
      <DataTable
        columns={columns}
        data={rows}
        loading={loading}
        emptyText="Tidak ada data laba rugi untuk periode ini."
        skeletonRows={7}
      />
    </div>
  )
}

function LaporanKeuanganPage() {
  const [activeTab, setActiveTab] = useState('arus-kas')
  const printRef = useRef(null)
  const arusKas = useLaporanData(fetchArusKas)
  const labaRugi = useLaporanData(fetchLabaRugi)
  const current = activeTab === 'arus-kas' ? arusKas : labaRugi
  const periodLabel = current.data?.period?.label ?? '-'

  return (
    <div className="d-flex flex-column gap-3">
      <PageHeader
        activeTab={activeTab}
        periodLabel={periodLabel}
        onPrint={() => printContent(printRef, `Laporan Keuangan - ${periodLabel}`)}
      />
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
      {activeTab === 'arus-kas' ? (
        <ArusKasContent
          data={arusKas.data}
          loading={arusKas.loading}
          error={arusKas.error}
          periodLabel={periodLabel}
          printRef={printRef}
        />
      ) : (
        <LabaRugiContent
          data={labaRugi.data}
          loading={labaRugi.loading}
          error={labaRugi.error}
          periodLabel={periodLabel}
          printRef={printRef}
        />
      )}
    </div>
  )
}

export default LaporanKeuanganPage
