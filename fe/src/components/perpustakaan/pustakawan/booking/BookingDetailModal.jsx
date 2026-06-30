import { BookOpen, Copy, FileText, X } from "lucide-react";
import { createElement, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";

import { formatBookingDate } from "../../../../utils/perpustakaan/booking/booking.js";

export default function BookingDetailModal({ isOpen, row, onClose }) {
    const contentRef = useRef(null);

    useLayoutEffect(() => {
        if (isOpen && contentRef.current) {
            contentRef.current.scrollTop = 0;
        }
    }, [isOpen, row?.idBooking]);

    if (!isOpen || !row) return null;

    return createPortal(
        <div className="booking-modal fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[rgba(15,23,42,0.45)] px-4 py-8 backdrop-blur-[1px]">
            <style>{modalTextOverrides}</style>
            <div className="relative flex max-h-[calc(100vh-4rem)] w-full max-w-[620px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_4px_8px_rgba(0,0,0,0.15)]">
                <div className="border-b border-slate-200 bg-[#265F9C] px-6 py-3">
                    <div className="pr-12 font-heading text-[18px] font-semibold leading-6 text-white">
                        Detail Booking
                    </div>
                    <p className="mt-0.5 pr-12 text-[12px] leading-5 text-white/75">
                        Ringkasan booking koleksi yang dipilih.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    className="absolute right-4 top-2 inline-flex h-9 w-9 items-center justify-center rounded text-white transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/40"
                    aria-label="Tutup modal"
                >
                    <X size={20} strokeWidth={2} />
                </button>

                <div ref={contentRef} className="flex-1 overflow-y-auto px-6 py-4">
                    <section>
                        <SectionTitle>Data Anggota</SectionTitle>
                        <DetailList
                            items={[
                                { label: "Nama", value: row.memberName },
                                { label: "NISN", value: row.nisn },
                                { label: "No HP", value: row.noHp },
                                { label: "ID Booking", value: row.idBooking },
                            ]}
                        />
                    </section>

                    <section className="mt-4 border-t border-slate-200 pt-4">
                        <SectionTitle>Ringkasan Booking</SectionTitle>
                        <DetailList
                            items={[
                                { label: "Tanggal Booking", value: formatBookingDate(row.bookingDate) },
                                { label: "Waktu Ambil", value: formatBookingDate(row.pickupDate) },
                                { label: "Status", value: row.statusLabel },
                            ]}
                        />
                    </section>

                    <section className="mt-4 border-t border-slate-200 pt-4">
                        <SectionTitle>Koleksi Dibooking</SectionTitle>
                        <div className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-[#265F9C] text-white">
                                {row.collectionType === "laporan" ? (
                                    <FileText size={18} strokeWidth={2.2} />
                                ) : (
                                    <BookOpen size={18} strokeWidth={2.2} />
                                )}
                            </span>

                            <div className="min-w-0 flex-1">
                                <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                                    <div className="text-[14px] font-semibold leading-5 text-slate-800">
                                        {row.judulKoleksi || "-"}
                                    </div>
                                    <span className="inline-flex w-fit shrink-0 items-center rounded bg-white px-2 py-1 text-[11px] font-semibold leading-none text-[#265F9C] ring-1 ring-blue-100">
                                        {row.collectionType === "laporan" ? "Laporan PKL" : "Buku"}
                                    </span>
                                </div>

                                <div className="mt-2 grid gap-2 text-[12px] leading-5 text-slate-600 sm:grid-cols-2">
                                    <CollectionMeta icon={Copy} label="ID Copy" value={row.idCopy} />
                                    {row.collectionType === "laporan" ? (
                                        <CollectionMeta icon={FileText} label="ID Laporan" value={row.idLaporan} />
                                    ) : (
                                        <CollectionMeta icon={BookOpen} label="ISBN" value={row.isbn} />
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>
                </div>

                <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-6 py-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex h-10 items-center justify-center rounded border border-slate-300 bg-white px-4 text-[14px] font-medium text-slate-700 shadow-sm transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20"
                    >
                        Tutup
                    </button>
                </div>
            </div>
        </div>,
        document.body,
    );
}

function CollectionMeta({ icon, label, value }) {
    return (
        <div className="flex min-w-0 items-center gap-2 rounded border border-slate-200 bg-white px-2.5 py-1.5">
            {createElement(icon, {
                size: 14,
                className: "shrink-0 text-[#265F9C]",
                strokeWidth: 2.2,
            })}
            <span className="shrink-0 text-slate-500">{label}:</span>
            <span className="min-w-0 break-words font-semibold text-slate-800">
                {value || "-"}
            </span>
        </div>
    );
}

function SectionTitle({ children }) {
    return (
        <div className="mb-2 font-heading text-[16px] font-semibold leading-6 text-slate-900">
            {children}
        </div>
    );
}

function DetailList({ items }) {
    return (
        <ul className="space-y-1.5">
            {items.map((item) => (
                <li
                    key={item.label}
                    className="grid grid-cols-[8px_135px_minmax(0,1fr)] items-start gap-x-2 text-[14px] leading-6"
                >
                    <span className="mt-[9px] h-1.5 w-1.5 rounded-full bg-slate-400" />
                    <span className="text-slate-500">{item.label}:</span>
                    <span className="break-words font-semibold text-slate-800">
                        {item.value || "-"}
                    </span>
                </li>
            ))}
        </ul>
    );
}

const modalTextOverrides = `
  body.large-text .booking-modal p,
  body.large-text .booking-modal span,
  body.large-text .booking-modal label,
  body.large-text .booking-modal input,
  body.large-text .booking-modal textarea,
  body.large-text .booking-modal button {
    font-size: 14px !important;
  }
`;
