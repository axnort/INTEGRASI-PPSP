import { Download, FileSpreadsheet, Upload, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useRef } from "react";

export default function BukuImportModal({
    isOpen,
    file,
    errorMessage = "",
    isSubmitting = false,
    isDownloadingTemplate = false,
    onChangeFile,
    onClose,
    onSubmit,
    onDownloadTemplate,
}) {
    const inputRef = useRef(null);

    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/40 px-3 py-4 sm:px-4 sm:py-6">
            <div className="flex max-h-[calc(100vh-32px)] w-full max-w-3xl flex-col overflow-hidden rounded bg-white shadow-xl">
                <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-8 sm:py-6">
                    <div>
                        <h2 className="!mb-0 font-montserrat text-[16px] font-semibold leading-6 text-slate-900 sm:text-[18px]">
                            Import Excel Buku
                        </h2>
                        <p className="!mb-0 mt-1 text-[12px] leading-5 text-slate-500 sm:text-[13px]">
                            Unggah file Excel untuk menambahkan data buku secara massal.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="inline-flex h-9 w-9 items-center justify-center rounded text-slate-500 hover:bg-slate-100 disabled:opacity-60"
                        aria-label="Tutup import buku"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-8 sm:py-6">
                    <div className="mx-auto w-full max-w-[640px] space-y-4">
                        <div className="flex flex-col gap-3 rounded border border-slate-200 bg-slate-50 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
                            <div className="flex items-center gap-3">
                                <div className="inline-flex h-10 w-10 items-center justify-center rounded bg-[#265F9C]/10 text-[#265F9C]">
                                    <FileSpreadsheet size={20} />
                                </div>
                                <div className="space-y-0.5">
                                    <p className="text-[13px] font-semibold leading-5 text-slate-900">Template Import</p>
                                    <p className="text-[12px] leading-5 text-slate-500">Gunakan template agar kolom sesuai format.</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={onDownloadTemplate}
                                disabled={isDownloadingTemplate}
                                className="inline-flex h-9 w-full items-center justify-center gap-2 rounded border border-slate-300 bg-white px-4 text-[13px] font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60 sm:w-auto"
                            >
                                <Download size={17} />
                                {isDownloadingTemplate ? "Mengunduh..." : "Download"}
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={() => inputRef.current?.click()}
                            className="group flex min-h-[190px] w-full flex-col items-center justify-center rounded border border-slate-200 bg-slate-50 px-4 py-6 text-center shadow-sm transition hover:border-[#265F9C]/40 hover:bg-[#265F9C]/5 sm:min-h-[230px] sm:px-5 sm:py-8"
                        >
                            <span className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded bg-[#265F9C]/10 text-[#265F9C]">
                                <Upload size={25} />
                            </span>
                            <span className="max-w-full truncate text-[14px] font-semibold leading-5 text-slate-900">
                                {file?.name || "Pilih file Excel buku"}
                            </span>
                            <span className="mt-1 text-[12px] leading-5 text-slate-500">Format .xlsx, .xls, atau .csv. Template menjaga nol depan seperti 031.</span>
                            <span className="mt-8 inline-flex h-9 items-center justify-center rounded border border-slate-300 bg-white px-4 text-[13px] font-semibold text-slate-700 shadow-sm group-hover:border-[#265F9C] group-hover:text-[#265F9C]">
                                Pilih File
                            </span>
                        </button>

                        <input
                            ref={inputRef}
                            type="file"
                            accept=".xlsx,.xls,.csv"
                            className="hidden"
                            onChange={(event) => onChangeFile(event.target.files?.[0] ?? null)}
                        />

                        {errorMessage ? (
                            <div className="whitespace-pre-line rounded border border-red-200 bg-red-50 px-4 py-3 text-[13px] leading-6 text-red-700">
                                {errorMessage}
                            </div>
                        ) : null}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:flex sm:justify-end sm:px-8 sm:py-4">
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
                        <Upload size={18} />
                        {isSubmitting ? "Mengimpor..." : "Import Data"}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
