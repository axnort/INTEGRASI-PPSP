import {
    BookOpen,
    BookmarkCheck,
    CalendarDays,
    ExternalLink,
    FileText,
    Hash,
    Library,
    MapPin,
    Tag,
    UserRound,
    X,
} from "lucide-react";

import Button from "../../ui/Button.jsx";

export default function PemustakaCatalogDetailModal({
    item,
    isOpen,
    onClose,
    onBooking,
    onViewReport = () => {},
    isSubmitting = false,
}) {
    if (!isOpen || !item) return null;

    const isBook = item.type !== "laporan";
    const isReport = !isBook;
    const isAvailable = item.status === "Tersedia" && item.idCpKoleksi;
    const raw = item.raw ?? {};

    const detailRows = isBook
        ? [
            { icon: UserRound, label: "Penulis", value: item.author },
            { icon: Tag, label: "Kategori", value: item.category },
            { icon: BookOpen, label: "Penerbit", value: raw.penerbit },
            { icon: CalendarDays, label: "Tahun", value: raw.tahun },
            { icon: Hash, label: "ISBN", value: raw.isbn ?? item.id },
            { icon: MapPin, label: "Nomor Rak", value: item.location },
            { icon: Library, label: "Stok Tersedia", value: `${item.availableCopy} eksemplar` },
        ]
        : [
            { icon: UserRound, label: "Siswa", value: item.author },
            { icon: Tag, label: "Kategori", value: item.category },
            { icon: FileText, label: "Jenis", value: "Laporan PKL" },
            { icon: Hash, label: "ID Laporan", value: raw.id_mst_laporan ?? item.id },
            { icon: Library, label: "Stok Tersedia", value: `${item.availableCopy} eksemplar` },
        ];

    return (
        <div className="fixed inset-0 z-[1300] flex items-center justify-center bg-slate-950/55 px-3 py-4 sm:px-4">
            <div className="max-h-[calc(100vh-32px)] w-full max-w-xl overflow-hidden rounded-[8px] border border-slate-200 bg-white shadow-[0_18px_50px_rgba(15,23,42,0.28)]">
                <div className="flex items-start justify-between gap-3 bg-[#244C88] px-4 py-3 sm:gap-4 sm:py-3.5">
                    <div className="min-w-0">
                        <div className="!mb-1 !mt-0 !text-[10px] !font-semibold !leading-4 !text-white/75 sm:!text-[12px]">
                            Detail {isBook ? "Buku" : "Laporan"}
                        </div>
                        <h3 className="!mb-0 !mt-0 line-clamp-2 !font-heading !text-[16px] !font-bold !leading-snug !tracking-normal !text-white sm:!text-[18px] sm:!leading-tight">
                            {item.title}
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="!inline-flex !h-7 !w-7 !min-h-0 !shrink-0 !items-center !justify-center !rounded !border-0 !bg-transparent !p-0 !text-white/80 !shadow-none hover:!bg-white/10 hover:!text-white focus:!outline-none focus:!ring-2 focus:!ring-white/20 sm:!h-8 sm:!w-8"
                        aria-label="Tutup detail koleksi"
                    >
                        <X className="h-5 w-5 sm:h-[22px] sm:w-[22px]" strokeWidth={2.3} />
                    </button>
                </div>

                <div className="max-h-[calc(100vh-178px)] overflow-y-auto px-4 py-4">
                    <div className="grid gap-4 sm:grid-cols-[96px_1fr]">
                        <div className="mx-auto h-28 w-20 overflow-hidden rounded-[8px] border border-slate-200 bg-[#F3F7FB] shadow-sm sm:mx-0 sm:h-32 sm:w-24">
                            {item.coverUrl ? (
                                <img
                                    src={item.coverUrl}
                                    alt={item.title}
                                    className="h-full w-full object-cover"
                                    loading="lazy"
                                />
                            ) : (
                                <div className="flex h-full w-full items-center justify-center text-[#265F9C]">
                                    {isBook ? <BookOpen size={34} /> : <FileText size={34} />}
                                </div>
                            )}
                        </div>

                        <div className="min-w-0 space-y-1.5 sm:space-y-2">
                            {detailRows.map((row) => (
                                <DetailRow
                                    key={row.label}
                                    icon={row.icon}
                                    label={row.label}
                                    value={row.value}
                                />
                            ))}
                        </div>
                    </div>

                    <p className="!mb-0 !mt-3 !text-[12px] !leading-5 !text-slate-500 sm:!mt-4 sm:!text-[13px] sm:!leading-6">
                        {item.description || "Keterangan koleksi belum tersedia."}
                    </p>
                </div>

                <div className="grid grid-cols-3 gap-2 border-t border-slate-200 bg-slate-50/60 px-4 py-3 sm:flex sm:justify-end sm:gap-2.5">
                    <Button variant="outline" onClick={onClose} className="!h-8 !min-h-0 !w-full !px-2 !py-0 !text-[11px] sm:!h-9 sm:!w-auto sm:!px-4 sm:!text-[13px]">
                        Tutup
                    </Button>
                    {isReport && (
                        <Button
                            variant="outline"
                            icon={ExternalLink}
                            onClick={() => onViewReport(item)}
                            className="!h-8 !min-h-0 !w-full !gap-1 !px-2 !py-0 !text-[11px] !leading-tight [&>svg]:!h-3.5 [&>svg]:!w-3.5 sm:!h-9 sm:!w-auto sm:!gap-2 sm:!px-4 sm:!text-[13px] sm:[&>svg]:!h-[18px] sm:[&>svg]:!w-[18px]"
                        >
                            <span className="sm:hidden">Lihat</span>
                            <span className="hidden sm:inline">Lihat Laporan PKL</span>
                        </Button>
                    )}
                    <Button
                        icon={BookmarkCheck}
                        onClick={() => onBooking(item)}
                        disabled={!isAvailable || isSubmitting}
                        className="!h-8 !min-h-0 !w-full !gap-1 !px-2 !py-0 !text-[11px] !leading-tight [&>svg]:!h-3.5 [&>svg]:!w-3.5 sm:!h-9 sm:!w-auto sm:!gap-2 sm:!px-4 sm:!text-[13px] sm:[&>svg]:!h-[18px] sm:[&>svg]:!w-[18px]"
                    >
                        {isSubmitting ? "Memproses..." : "Booking"}
                    </Button>
                </div>
            </div>
        </div>
    );
}

function DetailRow({ icon, label, value }) {
    const RowIcon = icon;

    return (
        <div className="grid grid-cols-[18px_82px_1fr] items-center gap-2 !text-[12px] !leading-5 sm:grid-cols-[20px_100px_1fr] sm:gap-2.5 sm:!text-[13px]">
            <RowIcon className="h-4 w-4 text-slate-400" strokeWidth={2} />
            <div className="min-w-0 truncate text-slate-500">{label}:</div>
            <div className="min-w-0 truncate !font-semibold text-slate-800">{value || "-"}</div>
        </div>
    );
}
