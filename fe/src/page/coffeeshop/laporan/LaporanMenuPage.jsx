import { useRef, useState } from 'react'
import DataTable from '../../../components/ui/DataTable.jsx'
import Button from '../../../components/ui/Button.jsx'
import { Card, CardBody } from '../../../components/ui/Card.jsx'
import LaporanPeriodFilter from './components/LaporanPeriodFilter.jsx'
import { useLaporanData } from './components/useLaporanData.js'
import { fetchMenuKurangLaku, fetchMenuPalingLaris } from './laporanService.js'

const TABS = [
  { key: 'laris', label: 'Menu Paling Laris' },
  { key: 'kurang-laku', label: 'Menu Kurang Laku' },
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

function TabSwitcher({ activeTab, onChange }) {
  return (
    <div className="btn-group" role="group" aria-label="Tab laporan penjualan">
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

function SummaryCards({ items }) {
  const totalQty = items.reduce((sum, item) => sum + Number(item.qty_terjual ?? 0), 0)
  const totalPenjualan = items.reduce((sum, item) => sum + Number(item.total_penjualan ?? 0), 0)

  return (
    <div className="row g-3">
      <div className="col-12 col-md-4">
        <Card className="shadow-sm border-0 h-100">
          <CardBody className="p-3">
            <div className="text-muted small">Jumlah Menu</div>
            <div className="h4 mb-0 fw-bold text-dark">{items.length}</div>
          </CardBody>
        </Card>
      </div>
      <div className="col-12 col-md-4">
        <Card className="shadow-sm border-0 h-100">
          <CardBody className="p-3">
            <div className="text-muted small">Total Qty Terjual</div>
            <div className="h4 mb-0 fw-bold text-success">{totalQty}</div>
          </CardBody>
        </Card>
      </div>
      <div className="col-12 col-md-4">
        <Card className="shadow-sm border-0 h-100">
          <CardBody className="p-3">
            <div className="text-muted small">Total Penjualan</div>
            <div className="h4 mb-0 fw-bold text-primary">{formatRupiah(totalPenjualan)}</div>
          </CardBody>
        </Card>
      </div>
    </div>
  )
}

function MenuTableContent({ data, loading, error, periodLabel, printRef, variant }) {
  const items = data?.data ?? []
  const rows = items.map((item, index) => ({
    ...item,
    id: item.menu_id ?? index,
    no: index + 1,
  }))

  const columns = [
    { key: 'no', label: 'No', align: 'center', sortable: false },
    {
      key: 'nama_menu',
      label: 'Nama Menu',
      render: (value) => <span className="fw-semibold text-dark">{value ?? '-'}</span>,
    },
    {
      key: 'kategori_menu',
      label: 'Kategori',
      render: (value) => <span className="badge bg-light text-primary border">{value ?? '-'}</span>,
    },
    {
      key: 'qty_terjual',
      label: 'Qty Terjual',
      align: 'center',
      render: (value) => <span className="fw-bold">{value ?? 0}</span>,
    },
    {
      key: 'total_penjualan',
      label: 'Total Penjualan',
      align: 'right',
      render: (value) => <span className="fw-semibold">{formatRupiah(value)}</span>,
    },
    {
      key: 'total_hpp',
      label: 'Total HPP',
      align: 'right',
      render: (value) => formatRupiah(value),
    },
    {
      key: 'total_laba_kotor',
      label: 'Laba Kotor',
      align: 'right',
      render: (value) => (
        <span className={Number(value ?? 0) >= 0 ? 'fw-semibold text-success' : 'fw-semibold text-danger'}>
          {formatRupiah(value)}
        </span>
      ),
    },
  ]

  return (
    <div className="d-flex flex-column gap-3" ref={printRef}>
      <div className="print-header d-none">
        <h2>{variant === 'laris' ? 'LAPORAN MENU PALING LARIS' : 'LAPORAN MENU KURANG LAKU'}</h2>
        <p>BOP'S COFFEE & EATERY - Periode: {periodLabel}</p>
      </div>
      <SummaryCards items={items} />
      {error ? <div className="alert alert-danger">{error}</div> : null}
      <DataTable
        columns={columns}
        data={rows}
        loading={loading}
        emptyText="Tidak ada data menu untuk periode ini."
        skeletonRows={5}
      />
    </div>
  )
}

function LaporanMenuPage() {
  const [activeTab, setActiveTab] = useState('laris')
  const printRef = useRef(null)
  const laris = useLaporanData(fetchMenuPalingLaris, { limit: 20 })
  const kurangLaku = useLaporanData(fetchMenuKurangLaku, { limit: 20 })
  const current = activeTab === 'laris' ? laris : kurangLaku
  const periodLabel = current.data?.period?.label ?? '-'

  return (
    <div className="d-flex flex-column gap-3">
      <Card className="shadow-sm border-0">
        <CardBody className="p-4">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
            <div>
              <div className="text-muted small fw-bold text-uppercase mb-1">Laporan Penjualan</div>
              <h4 className="mb-1 fw-bold text-dark">
                {activeTab === 'laris' ? 'Menu Paling Laris' : 'Menu Kurang Laku'}
              </h4>
              <p className="mb-0 text-muted">Periode: {periodLabel}</p>
            </div>
            <Button onClick={() => printContent(printRef, `Laporan Penjualan - ${periodLabel}`)} className="d-inline-flex align-items-center gap-2">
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
      <MenuTableContent
        data={current.data}
        loading={current.loading}
        error={current.error}
        periodLabel={periodLabel}
        printRef={printRef}
        variant={activeTab}
      />
    </div>
  )
}

export default LaporanMenuPage
