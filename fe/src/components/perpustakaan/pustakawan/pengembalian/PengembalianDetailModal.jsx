import { BookOpen, Copy, FileText, X } from "lucide-react";
import { createPortal } from "react-dom";
import { createElement, useLayoutEffect, useRef } from "react";

import { formatVisitDate } from "../../../../utils/perpustakaan/presensi/presensi.js";

export default function PengembalianDetailModal({ isOpen, row, onClose }) {
    const contentRef = useRef(null);

    useLayoutEffect(() => {
        if (isOpen && contentRef.current) {
            contentRef.current.scrollTop = 0;
        }
    }, [isOpen, row?.idPeminjaman]);

    if (!isOpen || !row) return null;

    const identityLabel = row.tipePeminjam === "Guru" ? "NIP" : "NISN";
    const identityValue = row.tipePeminjam === "Guru" ? row.nip : row.nisn;
    return createPortal(
        <div className="pengembalian-modal fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[rgba(15,23,42,0.45)] px-3 py-4 backdrop-blur-[1px] sm:px-4 sm:py-8">
            <style>{modalTextOverrides}</style>
            <div className="relative flex max-h-[calc(100vh-32px)] w-full max-w-[620px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_4px_8px_rgba(0,0,0,0.15)]">
                <div className="border-b border-slate-200 bg-[#265F9C] px-4 py-3 sm:px-6">
                    <div className="pr-10 !font-heading !text-[16px] !font-semibold !leading-6 !tracking-normal text-white sm:pr-12 sm:!text-[18px]">
                        Detail Pengembalian
                    </div>
                    <p className="!mb-0 !mt-0.5 pr-10 !text-[11px] !leading-4 text-white/75 sm:pr-12 sm:!text-[12px] sm:!leading-5">
                        Ringkasan peminjaman aktif yang akan dikembalikan.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    className="absolute right-3 top-2 inline-flex h-8 w-8 items-center justify-center rounded text-white transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/40 sm:right-4 sm:h-9 sm:w-9"
                    aria-label="Tutup modal"
                >
                    <X size={20} strokeWidth={2} />
                </button>

                <div ref={contentRef} className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
                    <section>
                        <SectionTitle>Data Anggota</SectionTitle>
                        <DetailList
                            items={[
                                { label: "Nama", value: row.memberName },
                                { label: identityLabel, value: identityValue },
                                { label: "Peminjam", value: row.tipePeminjam },
                                { label: "ID Peminjaman", value: row.idPeminjaman },
                            ]}
                        />
                    </section>

                    <section className="mt-4 border-t border-slate-200 pt-4">
                        <SectionTitle>Ringkasan Transaksi</SectionTitle>
                        <DetailList
                            items={[
                                { label: "Tanggal Pinjam", value: formatVisitDate(row.borrowDate) },
                                { label: "Jatuh Tempo", value: formatVisitDate(row.dueDate) },
                                { label: "Tanggal Kembali", value: formatVisitDate(row.returnDate) },
                                { label: "Status", value: row.statusLabel },
                                { label: "Kondisi Buku", value: row.kondisiBuku },
                                { label: "Denda", value: formatCurrency(row.denda) },
                                { label: "Keterangan", value: row.keterangan },
                            ]}
                        />
                    </section>

                    <section className="mt-4 border-t border-slate-200 pt-4">
                        <SectionTitle>Koleksi</SectionTitle>
                        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 sm:px-4 sm:py-3">
                            <div className="flex items-start gap-2.5 sm:gap-3">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-[#265F9C] text-white">
                                    {row.collectionType === "laporan" ? (
                                        <FileText size={18} strokeWidth={2.2} />
                                    ) : (
                                        <BookOpen size={18} strokeWidth={2.2} />
                                    )}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="text-[14px] font-semibold leading-5 text-slate-800">
                                        {row.judulBuku || "-"}
                                    </div>
                                    <div className="mt-2 grid gap-2 text-[12px] leading-5 text-slate-600 sm:grid-cols-2">
                                        <CollectionMeta icon={Copy} label="ID Copy" value={row.idCopy} />
                                        {row.collectionType === "laporan" ? (
                                            <CollectionMeta icon={FileText} label="ID MST Laporan" value={row.idLaporan} />
                                        ) : (
                                            <CollectionMeta icon={BookOpen} label="ISBN" value={row.isbn} />
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>
                </div>

                <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-4 py-3 sm:px-6">
                    <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex h-8 items-center justify-center rounded border border-slate-300 bg-white px-3 text-[12px] font-medium text-slate-700 shadow-sm transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 sm:h-10 sm:px-4 sm:text-[14px]"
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
        <div className="mb-2 !font-heading !text-[14px] !font-semibold !leading-5 !tracking-normal text-slate-900 sm:!text-[16px] sm:!leading-6">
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
                    className="grid grid-cols-[8px_100px_minmax(0,1fr)] items-start gap-x-2 !text-[12px] !leading-5 sm:grid-cols-[8px_135px_minmax(0,1fr)] sm:!text-[14px] sm:!leading-6"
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

function formatCurrency(value) {
    const amount = Number(value || 0);

    if (!Number.isFinite(amount) || amount <= 0) return "Rp 0";

    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(amount);
}

const modalTextOverrides = `
  body.large-text .pengembalian-modal p,
  body.large-text .pengembalian-modal span,
  body.large-text .pengembalian-modal label,
  body.large-text .pengembalian-modal input,
  body.large-text .pengembalian-modal textarea,
  body.large-text .pengembalian-modal button {
    font-size: 14px !important;
  }
`;
