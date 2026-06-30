import { BookOpen, Calendar, Hash, LibraryBig, X } from "lucide-react";
import { createElement } from "react";
import { createPortal } from "react-dom";
import { formatTanggalMasukKoleksi } from "../../../../utils/perpustakaan/buku/buku.js";

export default function BukuDetailModal({ isOpen, row, copyList = [], onClose }) {
    if (!isOpen || !row) return null;

    return createPortal(
        <div className="buku-modal fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[rgba(15,23,42,0.45)] px-3 py-4 backdrop-blur-[1px] sm:px-4 sm:py-8">
            <style>{modalTextOverrides}</style>
            <div className="relative flex max-h-[calc(100vh-32px)] w-full max-w-[620px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_4px_8px_rgba(0,0,0,0.15)]">
                <div className="border-b border-slate-200 bg-[#265F9C] px-4 py-3 sm:px-6">
                    <div className="pr-10 !font-heading !text-[16px] !font-semibold !leading-6 !tracking-normal text-white sm:pr-12 sm:!text-[18px]">Detail Buku</div>
                    <p className="!mb-0 !mt-0.5 pr-10 !text-[11px] !leading-4 text-white/75 sm:pr-12 sm:!text-[12px] sm:!leading-5">Ringkasan koleksi buku yang dipilih.</p>
                </div>

                <button type="button" onClick={onClose} className="absolute right-3 top-2 inline-flex h-8 w-8 items-center justify-center rounded text-white transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/40 sm:right-4 sm:h-9 sm:w-9" aria-label="Tutup modal">
                    <X size={20} strokeWidth={2} />
                </button>

                <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
                    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                        <div className="flex h-32 w-24 shrink-0 items-center justify-center overflow-hidden rounded border border-slate-200 bg-slate-100 text-center text-[11px] font-semibold text-slate-400 sm:h-36 sm:w-28 sm:text-[12px]">
                            {row.coverUrl ? (
                                <img src={row.coverUrl} alt={row.judulKoleksi || "Cover buku"} className="h-full w-full object-cover" />
                            ) : (
                                "Tidak ada cover"
                            )}
                        </div>

                        <div className="min-w-0 flex-1">
                            <div className="!font-heading !text-[16px] !font-semibold !leading-6 !tracking-normal text-slate-900 sm:!text-[20px] sm:!leading-7">{row.judulKoleksi || "-"}</div>
                            <p className="!mb-0 mt-1 text-[12px] text-slate-500 sm:text-[14px]">{row.pengarang || "Pengarang belum diisi"}</p>
                            <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                <Meta icon={Hash} label="ISBN" value={row.isbn} />
                                <Meta icon={LibraryBig} label="Kategori" value={row.kategoriDeskripsiLabel || row.kategoriLabel} alignTop />
                                <Meta icon={Calendar} label="Tahun" value={row.tahun} />
                                <Meta icon={BookOpen} label="Stok" value={`${row.availableCopy}/${row.jumlahEksemplar}`} />
                            </div>
                        </div>
                    </div>

                    <section className="mt-4 border-t border-slate-200 pt-4">
                        <div className="mb-2 !font-heading !text-[14px] !font-semibold !leading-5 !tracking-normal text-slate-900 sm:!text-[16px] sm:!leading-6">Informasi Lain</div>
                        <DetailList
                            items={[
                                { label: "Penerbit", value: row.penerbit },
                                { label: "Tanggal Masuk", value: formatTanggalMasukKoleksi(row.tglMasukKoleksi) },
                                { label: "No Rak", value: row.noRakBuku },
                                { label: "Ukuran", value: row.ukuranBuku },
                                { label: "Jumlah Halaman", value: row.jumlahHalaman },
                                { label: "Bibliografi", value: row.bibliografi },
                                { label: "Indeks Awal/Akhir", value: row.indeksAwalAkhir },
                                { label: "Keterangan", value: row.keteranganBuku },
                                { label: "Status", value: row.statusLabel },
                            ]}
                        />
                    </section>

                    <section className="mt-4 border-t border-slate-200 pt-4">
                        <div className="mb-2 !font-heading !text-[14px] !font-semibold !leading-5 !tracking-normal text-slate-900 sm:!text-[16px] sm:!leading-6">Copy Buku</div>
                        <div className="overflow-x-auto rounded border border-slate-200">
                            <table className="min-w-[420px] w-full text-left text-[13px] sm:text-[14px]">
                                <thead className="bg-slate-50 text-[12px] uppercase text-slate-500">
                                    <tr>
                                        <th className="px-3 py-2">No</th>
                                        <th className="px-3 py-2">ID Copy</th>
                                        <th className="px-3 py-2">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {copyList.length > 0 ? copyList.map((item, index) => (
                                        <tr key={item.idCpKoleksi || index} className="border-t border-slate-100">
                                            <td className="px-3 py-2 text-slate-600">{index + 1}</td>
                                            <td className="px-3 py-2 font-semibold text-slate-800">{item.idCpKoleksi || "-"}</td>
                                            <td className="px-3 py-2 font-semibold text-slate-800">{item.statusBuku || "-"}</td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan={3} className="px-3 py-5 text-center text-slate-500">
                                                Belum ada copy buku.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </div>

                <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-4 py-3 sm:px-6">
                    <button type="button" onClick={onClose} className="inline-flex h-8 items-center justify-center rounded bg-[#265F9C] px-3 text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#1f4f83] focus:outline-none focus:ring-2 focus:ring-[#265F9C]/30 sm:h-10 sm:px-4 sm:text-[14px]">
                        Kembali
                    </button>
                </div>
            </div>
        </div>,
        document.body,
    );
}

function Meta({ icon, label, value, alignTop = false }) {
    return (
        <div className={`grid min-w-0 grid-cols-[14px_auto_minmax(0,1fr)] gap-2 rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[12px] leading-5 ${alignTop ? "items-start" : "items-center"}`}>
            {createElement(icon, { size: 14, className: `${alignTop ? "mt-[3px]" : ""} shrink-0 text-[#265F9C]`, strokeWidth: 2.2 })}
            <span className="shrink-0 text-slate-500">{label}:</span>
            <span className="min-w-0 break-words font-semibold text-slate-800">{value || "-"}</span>
        </div>
    );
}

function DetailList({ items }) {
    return (
        <ul className="space-y-1.5">
            {items.map((item) => (
                <li key={item.label} className="grid grid-cols-[8px_100px_minmax(0,1fr)] items-start gap-x-2 text-[12px] leading-5 sm:grid-cols-[8px_135px_minmax(0,1fr)] sm:text-[14px] sm:leading-6">
                    <span className="mt-[9px] h-1.5 w-1.5 rounded-full bg-slate-400" />
                    <span className="text-slate-500">{item.label}:</span>
                    <span className="break-words font-semibold text-slate-800">{item.value || "-"}</span>
                </li>
            ))}
        </ul>
    );
}

const modalTextOverrides = `
  body.large-text .buku-modal p,
  body.large-text .buku-modal span,
  body.large-text .buku-modal button {
    font-size: 14px !important;
  }
`;
