import { Download, FileText, X } from "lucide-react";
import { createPortal } from "react-dom";

export const initialBukuExportForm = {
    id_ref_koleksi: "",
    judul: "",
    pengarang: "",
    is_delete: "",
    tanggal_dari: "",
    tanggal_sampai: "",
    sort_by: "TGL_MASUK_KOLEKSI",
    sort_direction: "desc",
};

export default function BukuExportModal({
    isOpen,
    form,
    kategoriOptions = [],
    isExporting = false,
    onChange,
    onClose,
    onSubmitExcel,
    onSubmitPdf,
}) {
    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/40 px-3 py-4 sm:px-4 sm:py-6">
            <div className="flex max-h-[calc(100vh-32px)] w-full max-w-3xl flex-col overflow-hidden rounded bg-white shadow-xl">
                <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5 sm:py-4">
                    <div>
                        <h2 className="!mb-0 font-montserrat text-[16px] font-semibold leading-6 text-slate-900 sm:text-[18px]">
                            Export Data Buku
                        </h2>
                        <p className="!mb-0 mt-1 text-[12px] leading-5 text-slate-500 sm:text-[13px]">
                            Pilih filter sebelum mengunduh Excel atau PDF master buku.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isExporting}
                        className="inline-flex h-9 w-9 items-center justify-center rounded text-slate-500 hover:bg-slate-100 disabled:opacity-60"
                        aria-label="Tutup export buku"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
                    <div className="grid gap-3 md:grid-cols-2 md:gap-4">
                        <label className="block">
                            <span className="mb-1 block text-[14px] font-medium text-slate-700">Kategori</span>
                            <select
                                value={form.id_ref_koleksi}
                                onChange={(event) => onChange("id_ref_koleksi", event.target.value)}
                                className="h-10 w-full rounded border border-slate-300 bg-white px-3 !pr-10 text-[14px] outline-none focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20"
                                style={selectStyle}
                            >
                                <option value="">Semua Kategori</option>
                                {kategoriOptions.map((item) => (
                                    <option key={item.value} value={item.value}>{item.label}</option>
                                ))}
                            </select>
                        </label>

                        <label className="block">
                            <span className="mb-1 block text-[14px] font-medium text-slate-700">Status Master</span>
                            <select
                                value={form.is_delete}
                                onChange={(event) => onChange("is_delete", event.target.value)}
                                className="h-10 w-full rounded border border-slate-300 bg-white px-3 !pr-10 text-[14px] outline-none focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20"
                                style={selectStyle}
                            >
                                <option value="">Semua Status</option>
                                <option value="0">Aktif</option>
                                <option value="1">Tidak Aktif</option>
                            </select>
                        </label>

                        <label className="block">
                            <span className="mb-1 block text-[14px] font-medium text-slate-700">Judul Buku</span>
                            <input
                                type="text"
                                value={form.judul}
                                onChange={(event) => onChange("judul", event.target.value)}
                                className="h-10 w-full rounded border border-slate-300 px-3 text-[14px] outline-none focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20"
                                placeholder="Cari judul buku"
                            />
                        </label>

                        <label className="block">
                            <span className="mb-1 block text-[14px] font-medium text-slate-700">Pengarang</span>
                            <input
                                type="text"
                                value={form.pengarang}
                                onChange={(event) => onChange("pengarang", event.target.value)}
                                className="h-10 w-full rounded border border-slate-300 px-3 text-[14px] outline-none focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20"
                                placeholder="Cari pengarang"
                            />
                        </label>

                        <label className="block">
                            <span className="mb-1 block text-[14px] font-medium text-slate-700">Dari Tanggal Masuk</span>
                            <input
                                type="date"
                                value={form.tanggal_dari}
                                onChange={(event) => onChange("tanggal_dari", event.target.value)}
                                className="h-10 w-full rounded border border-slate-300 px-3 text-[14px] outline-none focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20"
                            />
                        </label>

                        <label className="block">
                            <span className="mb-1 block text-[14px] font-medium text-slate-700">Sampai Tanggal Masuk</span>
                            <input
                                type="date"
                                value={form.tanggal_sampai}
                                onChange={(event) => onChange("tanggal_sampai", event.target.value)}
                                className="h-10 w-full rounded border border-slate-300 px-3 text-[14px] outline-none focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20"
                            />
                        </label>

                        <label className="block">
                            <span className="mb-1 block text-[14px] font-medium text-slate-700">Urutkan Berdasarkan</span>
                            <select
                                value={form.sort_by}
                                onChange={(event) => onChange("sort_by", event.target.value)}
                                className="h-10 w-full rounded border border-slate-300 bg-white px-3 !pr-10 text-[14px] outline-none focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20"
                                style={selectStyle}
                            >
                                <option value="TGL_MASUK_KOLEKSI">Tanggal Masuk</option>
                                <option value="JUDUL_KOLEKSI">Judul Buku</option>
                                <option value="ISBN">ISBN</option>
                                <option value="PENGARANG">Pengarang</option>
                                <option value="PENERBIT">Penerbit</option>
                                <option value="TAHUN">Tahun Terbit</option>
                                <option value="JUMLAH_EKSEMPLAR">Jumlah Eksemplar</option>
                                <option value="NO_RAK_BUKU">No. Rak Buku</option>
                                <option value="IS_DELETE">Status Master Buku</option>
                            </select>
                        </label>

                        <label className="block">
                            <span className="mb-1 block text-[14px] font-medium text-slate-700">Urutan</span>
                            <select
                                value={form.sort_direction}
                                onChange={(event) => onChange("sort_direction", event.target.value)}
                                className="h-10 w-full rounded border border-slate-300 bg-white px-3 !pr-10 text-[14px] outline-none focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20"
                                style={selectStyle}
                            >
                                <option value="asc">Terkecil ke Terbesar</option>
                                <option value="desc">Terbesar ke Terkecil</option>
                            </select>
                        </label>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:flex sm:flex-wrap sm:justify-end sm:px-5 sm:py-4">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isExporting}
                        className="h-9 rounded border border-slate-300 bg-white px-3 text-[12px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60 sm:h-10 sm:px-4 sm:text-[14px]"
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        onClick={onSubmitPdf}
                        disabled={isExporting}
                        className="inline-flex h-9 items-center justify-center gap-2 rounded border border-slate-300 bg-white px-3 text-[12px] font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60 sm:h-10 sm:px-4 sm:text-[14px]"
                    >
                        <FileText size={18} />
                        {isExporting ? "Menyiapkan..." : "PDF Print"}
                    </button>
                    <button
                        type="button"
                        onClick={onSubmitExcel}
                        disabled={isExporting}
                        className="inline-flex h-9 items-center justify-center gap-2 rounded bg-[#265F9C] px-3 text-[12px] font-semibold text-white hover:bg-[#1f4f83] disabled:opacity-60 sm:h-10 sm:px-4 sm:text-[14px]"
                    >
                        <Download size={18} />
                        {isExporting ? "Mengunduh..." : "Export Excel"}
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
