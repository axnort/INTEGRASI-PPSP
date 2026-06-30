import { useEffect, useState } from "react";
import { BarChart3, Calendar, Download, FileText, Users, X } from "lucide-react";

const reportOptions = [
  {
    id: "guru",
    title: "Laporan Peminjaman Guru",
    desc: "Rekap peminjaman buku khusus guru sesuai periode yang dipilih.",
    icon: FileText,
  },
  {
    id: "kelas",
    title: "Laporan Peminjaman Berdasarkan Kelas",
    desc: "Statistik peminjaman buku yang dikelompokkan menurut kelas.",
    icon: Users,
  },
  {
    id: "statistik_bulanan",
    title: "Laporan Statistik Peminjaman Bulanan",
    desc: "Grafik dan tabel statistik peminjaman buku bulanan.",
    icon: BarChart3,
  },
];

const monthOptions = [
  { value: "1", label: "Januari" },
  { value: "2", label: "Februari" },
  { value: "3", label: "Maret" },
  { value: "4", label: "April" },
  { value: "5", label: "Mei" },
  { value: "6", label: "Juni" },
  { value: "7", label: "Juli" },
  { value: "8", label: "Agustus" },
  { value: "9", label: "September" },
  { value: "10", label: "Oktober" },
  { value: "11", label: "November" },
  { value: "12", label: "Desember" },
];

function getCurrentMonth() {
  return String(new Date().getMonth() + 1);
}

function getCurrentYear() {
  return String(new Date().getFullYear());
}

function getReportPeriod(rows, reportType, fallbackMonth, fallbackYear) {
  const filteredRows = rows.filter((row) => {
    if (reportType === "guru") {
      return row?.tipePeminjam === "Guru";
    }

    if (reportType === "kelas") {
      return row?.tipePeminjam === "Siswa";
    }

    return true;
  });

  const latestDate = filteredRows.reduce((latest, row) => {
    if (!row?.borrowDate) {
      return latest;
    }

    const date = new Date(row.borrowDate);

    if (Number.isNaN(date.getTime())) {
      return latest;
    }

    return !latest || date.getTime() > latest.getTime() ? date : latest;
  }, null);

  if (!latestDate) {
    return {
      month: fallbackMonth || getCurrentMonth(),
      year: fallbackYear || getCurrentYear(),
    };
  }

  return {
    month: String(latestDate.getMonth() + 1),
    year: String(latestDate.getFullYear()),
  };
}

export default function PeminjamanDownloadModal({
  isOpen = false,
  onClose,
  onDownload,
  rows = [],
  initialMonth = getCurrentMonth(),
  initialYear = getCurrentYear(),
}) {
  const [reportType, setReportType] = useState("guru");
  const [month, setMonth] = useState(initialMonth);
  const [year, setYear] = useState(initialYear);
  const [isDownloading, setIsDownloading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!isOpen) return;

    const period = getReportPeriod(rows, reportType, initialMonth, initialYear);

    setMonth(period.month);
    setYear(period.year);
    setErrorMessage("");
  }, [initialMonth, initialYear, isOpen, reportType, rows]);

  if (!isOpen) {
    return null;
  }

  const handleDownload = async () => {
    setErrorMessage("");
    setIsDownloading(true);

    try {
      await onDownload?.({
        jenis_laporan: reportType,
        bulan: month,
        tahun: year,
      });
      onClose?.();
    } catch (error) {
      setErrorMessage(error.message || "Gagal mengunduh laporan peminjaman.");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[rgba(15,23,42,0.45)] px-3 py-4 backdrop-blur-[1px] sm:px-4 sm:py-6">
      <div className="relative flex max-h-[calc(100vh-32px)] w-full max-w-[560px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_16px_44px_rgba(15,23,42,0.22)]">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 sm:right-5 sm:top-5 sm:h-9 sm:w-9"
          aria-label="Tutup modal"
        >
          <X size={21} strokeWidth={2} />
        </button>

        <div className="border-b border-slate-100 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center gap-3 pr-12">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[#E8F1FB] text-[#265F9C]">
              <FileText size={18} strokeWidth={2} />
            </span>
            <div>
              <div className="!font-heading !text-[16px] !font-semibold !leading-6 !tracking-normal text-slate-950 sm:!text-[20px] sm:!leading-7">
                Unduh Laporan Peminjaman
              </div>
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          <div>
            <p className="mb-2 text-[13px] font-semibold text-slate-700">
              Pilih Jenis Laporan
            </p>
            <div className="space-y-2">
              {reportOptions.map((report) => {
                const Icon = report.icon;
                const isSelected = reportType === report.id;

                return (
                  <button
                    key={report.id}
                    type="button"
                    onClick={() => setReportType(report.id)}
                    className={`flex min-h-[68px] w-full !justify-start gap-2.5 rounded-lg border px-3 py-2.5 text-left transition sm:min-h-[74px] sm:gap-3 sm:px-4 sm:py-3 ${
                      isSelected
                        ? "border-[#BDD4EC] bg-[#F3F7FB]"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded sm:h-10 sm:w-10 ${
                        isSelected ? "bg-[#265F9C] text-white" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={2} />
                    </span>
                    <span className="min-w-0 flex-1 self-center">
                      <span className="block !font-heading !text-[12px] !font-semibold !leading-4 !tracking-normal text-slate-950 sm:!text-[15px] sm:!leading-5">
                        {report.title}
                      </span>
                      <span className="mt-0.5 block text-[11px] font-medium leading-4 text-slate-500 sm:text-[12px] sm:leading-5">
                        {report.desc}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6">
            <p className="mb-2 text-[13px] font-semibold text-slate-700">
              Pilih Periode Laporan
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3">
              <label className="relative block">
                <Calendar
                  size={17}
                  strokeWidth={2}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <select
                  value={month}
                  onChange={(event) => setMonth(event.target.value)}
                  className="h-10 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-10 pr-4 font-roboto text-[13px] font-medium text-slate-700 outline-none transition focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20 sm:h-11 sm:pl-11 sm:text-[14px]"
                >
                  {monthOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="relative block">
                <Calendar
                  size={17}
                  strokeWidth={2}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <select
                  value={year}
                  onChange={(event) => setYear(event.target.value)}
                  className="h-10 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-10 pr-4 font-roboto text-[13px] font-medium text-slate-700 outline-none transition focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20 sm:h-11 sm:pl-11 sm:text-[14px]"
                >
                  {Array.from({ length: 5 }, (_, index) => new Date().getFullYear() - index).map((optionYear) => (
                    <option key={optionYear} value={optionYear}>
                      {optionYear}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <p className="mt-3 text-[13px] leading-5 text-slate-500">
              Data laporan akan difilter berdasarkan bulan dan tahun yang dipilih.
            </p>
          </div>

          {errorMessage ? (
            <div className="mt-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-700">
              {errorMessage}
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-slate-100 bg-slate-50 px-4 py-3 sm:gap-3 sm:px-6 sm:py-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 items-center justify-center rounded bg-white px-3 font-roboto text-[12px] font-semibold text-slate-600 shadow-sm transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 sm:h-10 sm:px-4 sm:text-[14px]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={isDownloading}
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded bg-[#265F9C] px-3 font-roboto text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#1f4f83] focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 disabled:cursor-not-allowed disabled:opacity-55 sm:h-10 sm:gap-2 sm:px-4 sm:text-[14px]"
          >
            {isDownloading ? null : <Download size={19} strokeWidth={2} />}
            {isDownloading ? "Mengunduh..." : "Unduh PDF"}
          </button>
        </div>
      </div>
    </div>
  );
}
