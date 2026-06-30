import { Barcode, CalendarDays, X } from "lucide-react";
import { createPortal } from "react-dom";

export const initialBukuBarcodeForm = {
    tanggalDari: "",
    tanggalSampai: "",
    sortBy: "judul",
    sortDirection: "asc",
};

export default function BukuBarcodeModal({
    isOpen,
    form = initialBukuBarcodeForm,
    isSubmitting = false,
    errorMessage = "",
    onChange,
    onClose,
    onSubmit,
}) {
    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/40 px-3 py-4 sm:px-4 sm:py-6">
            <div className="flex max-h-[calc(100vh-32px)] w-full max-w-2xl flex-col overflow-hidden rounded bg-white shadow-xl">
                <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5 sm:py-4">
                    <div>
                        <h2 className="!mb-0 font-montserrat text-[16px] font-semibold leading-6 text-slate-900 sm:text-[18px]">
                            Cetak Barcode Buku
                        </h2>
                        <p className="!mb-0 mt-1 text-[12px] leading-5 text-slate-500 sm:text-[13px]">
                            Cetak barcode copy buku berdasarkan rentang tanggal masuk koleksi.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="inline-flex h-9 w-9 items-center justify-center rounded text-slate-500 hover:bg-slate-100 disabled:opacity-60"
                        aria-label="Tutup cetak barcode"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5">
                    <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2.5 sm:px-4">
                        <div className="flex items-center gap-3">
                            <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded bg-[#265F9C]/10 text-[#265F9C]">
                                <CalendarDays size={18} />
                            </div>
                            <div className="space-y-0.5">
                                <p className="text-[13px] font-semibold leading-5 text-slate-900">Rentang Tanggal Masuk Koleksi</p>
                                <p className="text-[12px] leading-5 text-slate-500">
                                    Semua copy dari buku yang tanggal masuknya berada di rentang ini akan dicetak.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
                        <label className="block">
                            <span className="mb-1 block text-[14px] font-medium text-slate-700">Tanggal Awal</span>
                            <input
                                type="date"
                                value={form.tanggalDari}
                                onChange={(event) => onChange("tanggalDari", event.target.value)}
                                className="h-10 w-full rounded border border-slate-300 px-3 text-[14px] outline-none focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20"
                            />
                        </label>

                        <label className="block">
                            <span className="mb-1 block text-[14px] font-medium text-slate-700">Tanggal Akhir</span>
                            <input
                                type="date"
                                value={form.tanggalSampai}
                                onChange={(event) => onChange("tanggalSampai", event.target.value)}
                                className="h-10 w-full rounded border border-slate-300 px-3 text-[14px] outline-none focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20"
                            />
                        </label>

                        <label className="block">
                            <span className="mb-1 block text-[14px] font-medium text-slate-700">Urutkan Berdasarkan</span>
                            <select
                                value={form.sortBy}
                                onChange={(event) => onChange("sortBy", event.target.value)}
                                className="h-10 w-full rounded border border-slate-300 bg-white px-3 !pr-10 text-[14px] outline-none focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20"
                                style={selectStyle}
                            >
                                <option value="judul">Judul Buku</option>
                                <option value="copy_id">ID Copy</option>
                                <option value="isbn">ISBN</option>
                                <option value="rak">No Rak</option>
                                <option value="status">Status Copy</option>
                            </select>
                        </label>

                        <label className="block">
                            <span className="mb-1 block text-[14px] font-medium text-slate-700">Urutan</span>
                            <select
                                value={form.sortDirection}
                                onChange={(event) => onChange("sortDirection", event.target.value)}
                                className="h-10 w-full rounded border border-slate-300 bg-white px-3 !pr-10 text-[14px] outline-none focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20"
                                style={selectStyle}
                            >
                                <option value="asc">Terkecil / A-Z</option>
                                <option value="desc">Terbesar / Z-A</option>
                            </select>
                        </label>
                    </div>

                    {errorMessage ? (
                        <div className="rounded border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-700">
                            {errorMessage}
                        </div>
                    ) : null}
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:flex sm:justify-end sm:px-5 sm:py-4">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="h-9 rounded border border-slate-300 bg-white px-3 text-[12px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60 sm:h-10 sm:px-4 sm:text-[14px]"
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        onClick={onSubmit}
                        disabled={isSubmitting}
                        className="inline-flex h-9 items-center justify-center gap-2 rounded bg-[#265F9C] px-3 text-[12px] font-semibold text-white hover:bg-[#1f4f83] disabled:opacity-60 sm:h-10 sm:px-4 sm:text-[14px]"
                    >
                        <Barcode size={18} />
                        {isSubmitting ? "Menyiapkan..." : "Cetak Barcode"}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}

const selectStyle = {
    backgroundPosition: "right 0.75rem center",
    backgroundSize: "16px 12px",
    cursor: "pointer",
};
