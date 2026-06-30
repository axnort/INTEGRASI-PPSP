import { X } from 'lucide-react'

function DetailList({ items = [] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((item) => (
        <li
          key={item.label}
          className="grid grid-cols-[8px_92px_minmax(0,1fr)] items-start gap-x-2 !text-[12px] !leading-5 text-[var(--color-text-high-emphasis)] sm:grid-cols-[8px_130px_minmax(0,1fr)] sm:!text-[14px] sm:!leading-6"
        >
          <span className="mt-[7px] h-1.5 w-1.5 rounded-full bg-[var(--color-text-low-emphasis)] sm:mt-[9px]" />
          <span className="min-w-0 truncate font-body text-[var(--color-text-low-emphasis)]">
            {item.label}:
          </span>
          <span className="min-w-0 truncate font-body font-semibold text-[var(--color-text-high-emphasis)]">
            {item.value}
          </span>
        </li>
      ))}
    </ul>
  )
}

export default function DetailPresensiModal({
  isOpen = false,
  data,
  onClose,
}) {
  if (!isOpen) {
    return null
  }

  const visitor = data?.visitor ?? {}
  const visit = data?.visit ?? {}

  const visitorFields = [
    { label: 'Nama', value: visitor.nama ?? '-' },
    { label: 'NISN', value: visitor.nisn ?? '-' },
    { label: 'Role', value: visitor.role ?? '-' },
  ]

  const visitFields = [
    { label: 'ID Presensi', value: visit.idPresensi ?? '-' },
    { label: 'Tanggal Kunjungan', value: visit.tanggalKunjungan ?? '-' },
    { label: 'Jam Masuk', value: visit.jamMasuk ?? '-' },
    { label: 'Jam Keluar', value: visit.jamKeluar ?? '-' },
    { label: 'Status', value: visit.statusKunjungan ?? '-' },
    { label: 'Durasi', value: visit.durasiKunjungan ?? '-' },
  ]

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[rgba(15,23,42,0.45)] px-3 py-4 backdrop-blur-[1px] sm:px-4 sm:py-8">
      <div className="relative max-h-[calc(100vh-32px)] w-full max-w-[520px] overflow-hidden rounded-lg bg-white shadow-[0_4px_8px_rgba(0,0,0,0.15)]">
        <div className="border-b border-slate-200 bg-[#265F9C] px-4 py-3 sm:px-6">
          <div className="pr-10 !font-heading !text-[16px] !font-semibold !leading-6 !tracking-normal text-white sm:pr-12 sm:!text-[18px]">
            Detail Presensi Kunjungan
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

        <div className="max-h-[calc(100vh-145px)] overflow-y-auto px-4 pb-3 pt-4 sm:px-6 sm:pt-5">
          <section>
            <div className="!font-heading !text-[14px] !font-semibold !tracking-normal text-[var(--color-text-high-emphasis)] sm:!text-[16px]">
              Data Diri Pengunjung
            </div>
            <div className="mt-2">
              <DetailList items={visitorFields} />
            </div>
          </section>

          <section className="mt-4">
            <div className="!font-heading !text-[14px] !font-semibold !tracking-normal text-[var(--color-text-high-emphasis)] sm:!text-[16px]">
              Ringkasan Kunjungan
            </div>
            <div className="mt-2">
              <DetailList items={visitFields} />
            </div>
          </section>
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 items-center justify-center rounded border border-slate-300 bg-white px-3 font-roboto text-[12px] font-medium text-slate-700 shadow-sm transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 sm:h-10 sm:px-4 sm:text-[14px]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  )
}
