import { BookOpen, BookmarkCheck, CheckCircle2, Clock3, ExternalLink, FileText, Info } from "lucide-react";

import Button from "../../ui/Button.jsx";

function StatusBadge({ status }) {
    const isAvailable = status === "Tersedia";

    return (
        <span className={`inline-flex min-h-[19px] items-center justify-center gap-1 rounded-[6px] px-1.5 py-0.5 text-[8px] font-semibold leading-none sm:min-h-[24px] sm:px-2.5 sm:py-1 sm:text-[11px] ${
            isAvailable ? "bg-[#2F855A] text-white" : "bg-[#C2410C] text-white"
        }`}>
            {isAvailable ? <CheckCircle2 className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> : <Clock3 className="h-2.5 w-2.5 sm:h-3 sm:w-3" />}
            {status || "-"}
        </span>
    );
}

function CatalogSkeleton() {
    return (
        <div className="overflow-hidden rounded border border-slate-200 bg-white">
            <div className="aspect-[3/4] bg-slate-200" />
            <div className="space-y-2 p-2.5 sm:space-y-2.5 sm:p-3.5">
                <div className="h-4 w-20 rounded bg-slate-200" />
                <div className="h-5 w-4/5 rounded bg-slate-200" />
                <div className="h-4 w-1/2 rounded bg-slate-200" />
                <div className="grid grid-cols-2 gap-1.5 pt-2 sm:gap-2 sm:pt-3">
                    <div className="h-8 rounded bg-slate-200 sm:h-9" />
                    <div className="h-8 rounded bg-slate-200 sm:h-9" />
                </div>
            </div>
        </div>
    );
}

function CatalogCard({ item, onDetail, onBooking, onViewReport }) {
    const isAvailable = item.status === "Tersedia" && item.idCpKoleksi;
    const isReport = item.type === "laporan";

    return (
        <article className="flex h-full flex-col overflow-hidden rounded border border-slate-200 bg-white shadow-sm transition hover:border-[#B8CCE2] hover:shadow-md">
            <div className="relative aspect-[3/4.35] overflow-hidden bg-slate-100 sm:aspect-[3/4]">
                {item.coverUrl ? (
                    <img
                        src={item.coverUrl}
                        alt={item.title}
                        className="h-full w-full object-cover"
                        loading="lazy"
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[#F3F7FB] text-[#265F9C]">
                        {isReport ? <FileText className="h-8 w-8 sm:h-10 sm:w-10" /> : <BookOpen className="h-8 w-8 sm:h-10 sm:w-10" />}
                    </div>
                )}
                <div className="absolute right-1.5 top-1.5 sm:right-2.5 sm:top-2.5">
                    <StatusBadge status={item.status} />
                </div>
            </div>

            <div className="flex flex-1 flex-col p-2 sm:p-3.5">
                <span className="mb-0.5 w-fit max-w-full truncate rounded bg-[#EAF2FB] px-1.5 py-0.5 text-[7px] font-semibold leading-none text-[#265F9C] sm:mb-2.5 sm:px-2.5 sm:py-1 sm:text-[10px]">
                    {item.category}
                </span>
                <h3 className="!mb-0.5 !mt-0 line-clamp-2 min-h-0 font-heading !text-[8px] font-bold !leading-[1.15] text-slate-900 sm:!mb-1 sm:min-h-0 sm:!text-[13px] sm:!leading-snug md:!text-[14px]">
                    {item.title}
                </h3>
                <p className="!mb-1 !mt-0 min-h-0 truncate text-[8px] italic !leading-tight text-slate-500 sm:!mb-1 sm:min-h-0 sm:text-[11px]">{item.author || "-"}</p>
                <div className="!mb-1 !mt-0 flex items-center justify-between gap-2 text-[8px] !leading-tight text-slate-500 sm:!mb-2 sm:gap-3 sm:text-[11px]">
                    <span className="truncate">{item.location || "-"}</span>
                    <span className="shrink-0">{item.availableCopy}/{item.totalCopy}</span>
                </div>
                <div className="grid grid-cols-2 gap-1 sm:mt-auto sm:gap-2.5">
                    <Button
                        variant="outline"
                        icon={Info}
                        onClick={() => onDetail(item)}
                        className="!h-7 !min-h-0 !gap-1 !rounded-[6px] !px-1.5 !py-0 !text-[9px] !font-semibold !leading-none [&>svg]:!h-3 [&>svg]:!w-3 sm:!h-8 sm:!gap-1 sm:!px-2.5 sm:!text-[12px] sm:[&>svg]:!h-[18px] sm:[&>svg]:!w-[18px]"
                    >
                        Detail
                    </Button>
                    <Button
                        icon={BookmarkCheck}
                        onClick={() => onBooking(item)}
                        disabled={!isAvailable}
                        className="!h-7 !min-h-0 !gap-1 !rounded-[6px] !px-1.5 !py-0 !text-[9px] !font-semibold !leading-none [&>svg]:!h-3 [&>svg]:!w-3 sm:!h-8 sm:!gap-1 sm:!px-2.5 sm:!text-[12px] sm:[&>svg]:!h-[18px] sm:[&>svg]:!w-[18px]"
                    >
                        Booking
                    </Button>
                    {isReport && (
                        <Button
                            variant="outline"
                            icon={ExternalLink}
                            onClick={() => onViewReport(item)}
                            className="col-span-2 !h-7 !min-h-0 !gap-1 !rounded-[6px] !px-1.5 !py-0 !text-[9px] !font-semibold !leading-none [&>svg]:!h-3 [&>svg]:!w-3 sm:!h-8 sm:!gap-1 sm:!px-2.5 sm:!text-[12px] sm:[&>svg]:!h-[18px] sm:[&>svg]:!w-[18px]"
                        >
                            <span className="sm:hidden">Lihat</span>
                            <span className="hidden sm:inline">Lihat Laporan PKL</span>
                        </Button>
                    )}
                </div>
            </div>
        </article>
    );
}

export default function PemustakaCatalogGrid({
    items = [],
    isLoading = false,
    meta,
    onPageChange,
    onDetail,
    onBooking,
    onViewReport = () => {},
}) {
    const pages = meta
        ? Array.from({ length: Math.max(0, meta.last_page) }, (_, index) => index + 1)
            .filter((page) => Math.abs(page - meta.current_page) <= 2 || page === 1 || page === meta.last_page)
        : [];

    return (
        <div className="space-y-4">
            {isLoading ? (
                <div className="grid grid-cols-2 gap-3 min-[420px]:gap-4 md:grid-cols-3 xl:grid-cols-4">
                    {Array.from({ length: 8 }, (_, index) => (
                        <CatalogSkeleton key={index} />
                    ))}
                </div>
            ) : items.length > 0 ? (
                <div className="grid grid-cols-2 gap-3 min-[420px]:gap-4 md:grid-cols-3 xl:grid-cols-4">
                    {items.map((item) => (
                        <CatalogCard
                            key={`${item.type}-${item.id}`}
                            item={item}
                            onDetail={onDetail}
                            onBooking={onBooking}
                            onViewReport={onViewReport}
                        />
                    ))}
                </div>
            ) : (
                <div className="rounded border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-[14px] text-slate-500">
                    Tidak ada koleksi yang sesuai dengan filter.
                </div>
            )}

            {meta && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                    <div className="text-[12px] font-medium text-slate-600 sm:text-[14px]">
                        Menampilkan <strong className="text-slate-900">{meta.total > 0 ? (meta.current_page - 1) * meta.per_page + 1 : 0}</strong>
                        {" "}sampai <strong className="text-slate-900">{Math.min(meta.current_page * meta.per_page, meta.total)}</strong>
                        {" "}dari <strong className="text-slate-900">{meta.total}</strong> koleksi
                    </div>
                    <div className="ml-auto flex items-center gap-1 sm:gap-2">
                        <button
                            type="button"
                            onClick={() => onPageChange(meta.current_page - 1)}
                            disabled={meta.current_page <= 1}
                            className="h-8 w-8 rounded border-0 bg-transparent text-[13px] text-slate-500 hover:bg-slate-100 hover:text-[#265F9C] disabled:opacity-40 sm:h-9 sm:w-9 sm:text-[14px]"
                        >
                            &lt;
                        </button>
                        {pages.map((page, index) => {
                            const previousPage = pages[index - 1];
                            const showGap = previousPage && page - previousPage > 1;

                            return (
                                <span key={page} className="flex items-center gap-2">
                                    {showGap && <span className="text-slate-400">...</span>}
                                    <button
                                        type="button"
                                        onClick={() => onPageChange(page)}
                                        className={`h-8 min-w-8 rounded border-0 px-2 text-[13px] font-semibold sm:h-9 sm:min-w-9 sm:text-[14px] ${
                                            meta.current_page === page
                                                ? "bg-[#265F9C] text-white"
                                                : "text-slate-700 hover:bg-slate-100"
                                        }`}
                                    >
                                        {page}
                                    </button>
                                </span>
                            );
                        })}
                        <button
                            type="button"
                            onClick={() => onPageChange(meta.current_page + 1)}
                            disabled={meta.current_page >= meta.last_page}
                            className="h-8 w-8 rounded border-0 bg-transparent text-[13px] text-slate-500 hover:bg-slate-100 hover:text-[#265F9C] disabled:opacity-40 sm:h-9 sm:w-9 sm:text-[14px]"
                        >
                            &gt;
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
