import { useState } from 'react'
import { BarChart3, Calendar, Download, FileText, Users, X } from 'lucide-react'

const reportOptions = [
  {
    id: 'hari',
    title: 'Distribusi Kunjungan Per Hari',
    desc: 'Laporan detail kunjungan seluruh siswa pada tanggal tertentu.',
    icon: Calendar,
  },
  {
    id: 'kelas',
    title: 'Distribusi Kunjungan Per Kelas',
    desc: 'Statistik kunjungan yang dikelompokkan berdasarkan kelas.',
    icon: Users,
  },
  {
    id: 'rekap',
    title: 'Rekapitulasi Kunjungan Bulanan',
    desc: 'Ringkasan jumlah kunjungan per bulan dalam satu tahun.',
    icon: BarChart3,
  },
]

function getTodayDate() {
  return new Date().toISOString().split('T')[0]
}

function getKelasId(kelas) {
  return kelas.ID_KELAS ?? kelas.id_kelas ?? ''
}

function getKelasLabel(kelas) {
  return kelas.KODE_KELAS ?? kelas.kode_kelas ?? '-'
}

export default function DownloadKunjunganModal({
  isOpen = false,
  onClose,
  onDownloadHari,
  onDownloadKelas,
  onDownloadRekap,
  selectedDate = '',
  selectedKelas = '',
  kelasList = [],
}) {
  const [reportType, setReportType] = useState('hari')
  const [localDate, setLocalDate] = useState(selectedDate || getTodayDate())
  const [localKelas, setLocalKelas] = useState(selectedKelas)
  const [localTahun, setLocalTahun] = useState(String(new Date().getFullYear()))
  const [isDownloading, setIsDownloading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  if (!isOpen) {
    return null
  }

  async function handleDownload() {
    setErrorMessage('')
    setIsDownloading(true)

    try {
      if (reportType === 'hari') {
        await onDownloadHari?.(localDate)
      } else if (reportType === 'kelas') {
        await onDownloadKelas?.(localDate, localKelas)
      } else {
        await onDownloadRekap?.(localTahun)
      }

      onClose?.()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Gagal mengunduh laporan.')
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[rgba(15,23,42,0.45)] px-3 py-4 backdrop-blur-[1px] sm:px-4 sm:py-8">
      <div className="relative max-h-[calc(100vh-32px)] w-full max-w-[540px] overflow-hidden rounded-lg bg-white shadow-[0_4px_8px_rgba(0,0,0,0.15)]">
        <div className="border-b border-slate-200 bg-[#265F9C] px-4 py-3 sm:px-6">
          <div className="pr-10 !font-heading !text-[16px] !font-semibold !leading-6 !tracking-normal text-white sm:pr-12 sm:!text-[18px]">
            Unduh Laporan Kunjungan
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-2 inline-flex h-8 w-8 items-center justify-center rounded text-white transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/40 sm:right-4 sm:h-9 sm:w-9"
          aria-label="Tutup modal"
        >
          <X size={20} strokeWidth={2} />
        </button>

        <div className="max-h-[calc(100vh-145px)] overflow-y-auto px-4 pb-4 pt-4 sm:px-6 sm:pb-6 sm:pt-5">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-[#E8F1FB] text-[#265F9C] sm:h-10 sm:w-10">
              <FileText className="h-5 w-5 sm:h-[21px] sm:w-[21px]" strokeWidth={2} />
            </span>
            <div>
              <p className="!mb-0 !text-[12px] !leading-5 text-slate-600 sm:!text-[14px]">
                Pilih jenis laporan dan periode data kunjungan perpustakaan.
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2.5 sm:mt-5 sm:space-y-3">
            {reportOptions.map((report) => {
              const Icon = report.icon
              const isSelected = reportType === report.id

              return (
                <button
                  key={report.id}
                  type="button"
                  onClick={() => setReportType(report.id)}
                  className={`flex w-full !justify-start items-start gap-2.5 rounded border p-2.5 text-left font-roboto transition sm:gap-3 sm:p-3 ${
                    isSelected
                      ? 'border-[#265F9C] bg-[#F3F7FB] ring-2 ring-[#265F9C]/15'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded sm:h-10 sm:w-10 ${
                      isSelected ? 'bg-[#265F9C] text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block !font-heading !text-[12px] !font-semibold !tracking-normal text-slate-900 sm:!text-[14px]">
                      {report.title}
                    </span>
                    <span className="mt-1 block !text-[11px] !leading-4 text-slate-600 sm:!text-[14px] sm:!leading-5">
                      {report.desc}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>

          <div className="mt-4 space-y-3 sm:mt-5 sm:space-y-4">
            {reportType !== 'rekap' ? (
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium text-slate-900 sm:mb-2 sm:text-[14px]">
                  Pilih Tanggal
                </span>
                <input
                  type="date"
                  value={localDate}
                  onChange={(event) => setLocalDate(event.target.value)}
                  className="h-9 w-full rounded border border-slate-300 bg-white px-3 font-roboto text-[13px] text-slate-900 outline-none transition focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20 sm:h-10 sm:text-[14px]"
                />
              </label>
            ) : null}

            {reportType === 'kelas' ? (
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium text-slate-900 sm:mb-2 sm:text-[14px]">
                  Filter Kelas
                </span>
                <select
                  value={localKelas}
                  onChange={(event) => setLocalKelas(event.target.value)}
                  className="h-9 w-full rounded border border-slate-300 bg-white px-3 font-roboto text-[13px] text-slate-900 outline-none transition focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20 sm:h-10 sm:text-[14px]"
                >
                  <option value="">Semua Kelas</option>
                  {kelasList.map((kelas) => (
                    <option key={getKelasId(kelas)} value={getKelasId(kelas)}>
                      {getKelasLabel(kelas)}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            {reportType === 'rekap' ? (
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium text-slate-900 sm:mb-2 sm:text-[14px]">
                  Pilih Tahun
                </span>
                <select
                  value={localTahun}
                  onChange={(event) => setLocalTahun(event.target.value)}
                  className="h-9 w-full rounded border border-slate-300 bg-white px-3 font-roboto text-[13px] text-slate-900 outline-none transition focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20 sm:h-10 sm:text-[14px]"
                >
                  {Array.from({ length: 5 }, (_, index) => new Date().getFullYear() - index).map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            {errorMessage ? (
              <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700 sm:px-4 sm:py-3 sm:text-[14px]">
                {errorMessage}
              </div>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:flex sm:flex-row sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 items-center justify-center rounded border border-slate-300 bg-white px-3 font-roboto text-[12px] font-medium text-slate-700 shadow-sm transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 sm:h-10 sm:px-4 sm:text-[14px]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={isDownloading}
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded bg-[#265F9C] px-3 font-roboto text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#1f4f83] focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 disabled:cursor-not-allowed disabled:opacity-55 sm:h-10 sm:min-w-[150px] sm:gap-2 sm:px-4 sm:text-[14px]"
          >
            {isDownloading ? null : <Download size={19} strokeWidth={2} />}
            {isDownloading ? 'Mengunduh...' : 'Unduh PDF'}
          </button>
        </div>
      </div>
    </div>
  )
}
