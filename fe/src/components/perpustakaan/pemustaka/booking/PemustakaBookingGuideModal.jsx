import {
    BadgeCheck,
    BookMarked,
    CalendarDays,
    ClipboardCheck,
    DoorOpen,
    Hash,
    LibraryBig,
    ScanLine,
    UserCheck,
    X,
} from "lucide-react";
import { createElement } from "react";

import Button from "../../ui/Button.jsx";
import { formatDate } from "../../../../utils/perpustakaan/pemustaka/booking.js";

const steps = [
    {
        icon: DoorOpen,
        title: "Datang ke perpustakaan",
        description: "Datang pada hari booking sesuai jam layanan. Booking kedaluwarsa saat hari berganti.",
    },
    {
        icon: UserCheck,
        title: "Lakukan absensi kunjungan",
        description: "Scan kartu pelajar atau lakukan presensi kunjungan di meja perpustakaan.",
    },
    {
        icon: ScanLine,
        title: "Cari nomor copy koleksi",
        description: "Ambil koleksi dengan nomor copy yang sama seperti data booking.",
    },
    {
        icon: LibraryBig,
        title: "Bawa koleksi ke pustakawan",
        description: "Serahkan buku atau laporan kepada pustakawan untuk diproses.",
    },
    {
        icon: ClipboardCheck,
        title: "Konfirmasi peminjaman",
        description: "Pustakawan akan memvalidasi booking dan mencatat transaksi peminjaman.",
    },
    {
        icon: BadgeCheck,
        title: "Simpan informasi pengembalian",
        description: "Perhatikan tanggal harus kembali dan jaga kondisi koleksi selama dipinjam.",
    },
];

export default function PemustakaBookingGuideModal({ booking, isOpen, onClose }) {
    if (!isOpen || !booking) return null;

    return (
        <div className="fixed inset-0 z-[1300] flex items-center justify-center bg-slate-950/55 px-3 py-4 sm:px-4">
            <div className="max-h-[calc(100vh-32px)] w-full max-w-2xl overflow-hidden rounded-[8px] border border-slate-200 bg-white shadow-[0_18px_50px_rgba(15,23,42,0.28)]">
                <div className="flex items-start justify-between gap-3 bg-[#244C88] px-4 py-3 sm:gap-4 sm:px-5 sm:py-4">
                    <div className="min-w-0">
                        <div className="!mb-1 !mt-0 !text-[10px] !font-semibold !leading-4 !text-white/75 sm:!text-[12px]">Panduan Booking</div>
                        <h3 className="!mb-0 !mt-0 line-clamp-2 !font-heading !text-[16px] !font-bold !leading-snug !tracking-normal !text-white sm:!text-[19px] sm:!leading-tight">
                            {booking.title}
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="!inline-flex !h-7 !w-7 !min-h-0 !shrink-0 !items-center !justify-center !rounded !border-0 !bg-transparent !p-0 !text-white/80 !shadow-none hover:!bg-white/10 hover:!text-white focus:!outline-none focus:!ring-2 focus:!ring-white/20 sm:!h-8 sm:!w-8"
                        aria-label="Tutup panduan booking"
                    >
                        <X className="h-5 w-5 sm:h-[22px] sm:w-[22px]" strokeWidth={2.3} />
                    </button>
                </div>

                <div className="max-h-[calc(100vh-178px)] overflow-y-auto px-4 py-4 sm:px-5">
                    <div className="grid gap-4 sm:grid-cols-[190px_1fr] md:grid-cols-[220px_1fr]">
                        <div className="space-y-2 rounded border border-slate-200 bg-slate-50 p-3 sm:space-y-3 sm:p-3.5">
                            <InfoLine icon={BookMarked} label="Koleksi" value={booking.title} />
                            <InfoLine icon={Hash} label="Nomor Copy" value={booking.idCpKoleksi || "-"} />
                            <InfoLine icon={CalendarDays} label="Tanggal Booking" value={formatDate(booking.tglBooking)} />
                            <InfoLine icon={BadgeCheck} label="Status" value={booking.statusBooking} />
                        </div>

                        <div className="space-y-2 sm:space-y-2.5">
                            {steps.map((step, index) => (
                                <StepItem
                                    key={step.title}
                                    number={index + 1}
                                    icon={step.icon}
                                    title={step.title}
                                    description={step.description}
                                />
                            ))}
                        </div>
                    </div>
                </div>

                <div className="flex justify-end border-t border-slate-200 bg-slate-50/60 px-4 py-3 sm:px-5">
                    <Button variant="outline" onClick={onClose} className="!h-8 !min-h-0 !px-3 !py-0 !text-[12px] sm:!h-9 sm:!px-4 sm:!text-[13px]">
                        Tutup
                    </Button>
                </div>
            </div>
        </div>
    );
}

function InfoLine({ icon: Icon, label, value }) {
    return (
        <div className="flex gap-2.5 !text-[12px] sm:!text-[13px]">
            {createElement(Icon, {
                size: 15,
                className: "mt-0.5 shrink-0 text-[#265F9C] sm:h-4 sm:w-4",
            })}
            <div className="min-w-0">
                <div className="!text-[10px] !font-semibold uppercase !tracking-[0.3px] text-slate-400 sm:!text-[11px]">{label}</div>
                <div className="truncate !font-semibold text-slate-800">{value || "-"}</div>
            </div>
        </div>
    );
}

function StepItem({ number, icon: Icon, title, description }) {
    return (
        <div className="grid grid-cols-[24px_20px_1fr] gap-2 rounded border border-slate-200 bg-white px-2.5 py-2 sm:grid-cols-[28px_24px_1fr] sm:gap-2.5 sm:px-3 sm:py-2.5">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#EAF2FB] text-[11px] font-bold text-[#265F9C] sm:h-7 sm:w-7 sm:text-[12px]">
                {number}
            </div>
            {createElement(Icon, {
                size: 16,
                className: "mt-0.5 text-slate-400 sm:mt-1 sm:h-[17px] sm:w-[17px]",
            })}
            <div className="min-w-0">
                <div className="!text-[12px] !font-semibold !leading-4 text-slate-800 sm:!text-[13px]">{title}</div>
                <div className="!mt-0.5 !text-[11px] !leading-4 text-slate-500 sm:!text-[12px] sm:!leading-5">{description}</div>
            </div>
        </div>
    );
}
