import { Barcode, Plus, Save, Trash2, X } from "lucide-react";
import { createPortal } from "react-dom";

import { copyLaporanStatusOptions } from "../../../../utils/perpustakaan/laporan/laporan.js";

export default function LaporanCopyModal({
    isOpen,
    laporan,
    copyList = [],
    form,
    errorMessage,
    isSubmitting = false,
    onChange,
    onClose,
    laporanStatusValue,
    onLaporanStatusChange,
    onStatusChange,
    onSaveStatus,
    hasStatusChanges = false,
    onDeleteCopy,
}) {
    if (!isOpen || !laporan) return null;

    const jumlahCopy = Number(form.jumlahCopy || 0);
    const hasCopyToAdd = Number.isInteger(jumlahCopy) && jumlahCopy > 0;

    return createPortal(
        <div className="laporan-modal fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[rgba(15,23,42,0.45)] px-3 py-4 backdrop-blur-[1px] sm:px-4 sm:py-8">
            <style>{modalTextOverrides}</style>
            <div className="relative flex max-h-[calc(100vh-32px)] w-full max-w-[760px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_4px_8px_rgba(0,0,0,0.15)]">
                <div className="border-b border-slate-200 bg-[#265F9C] px-4 py-3 sm:px-6">
                    <div className="pr-10 !font-heading !text-[16px] !font-semibold !leading-6 !tracking-normal text-white sm:pr-12 sm:!text-[18px]">Kelola Copy Laporan</div>
                    <p className="!mb-0 !mt-0.5 pr-10 !text-[11px] !leading-4 text-white/75 sm:pr-12 sm:!text-[12px] sm:!leading-5">{laporan.title || laporan.reportId}</p>
                </div>

                <button type="button" onClick={onClose} disabled={isSubmitting} className="absolute right-3 top-2 inline-flex h-8 w-8 items-center justify-center rounded text-white transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/40 disabled:cursor-not-allowed disabled:opacity-60 sm:right-4 sm:h-9 sm:w-9" aria-label="Tutup modal">
                    <X size={20} strokeWidth={2} />
                </button>

                <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
                    {errorMessage ? (
                        <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-700">
                            {errorMessage}
                        </div>
                    ) : null}

                    <div className="mb-4 grid gap-3 rounded border border-slate-200 bg-slate-50 px-3 py-3 md:grid-cols-[1fr_220px] sm:px-4">
                        <div>
                            <span className="mb-1 block text-[13px] font-semibold text-slate-800">Judul Laporan</span>
                            <input type="text" value={laporan.title || "-"} disabled className={inputClassName} readOnly />
                        </div>

                        <div>
                            <span className="mb-1 block text-[13px] font-semibold text-slate-800">Status Koleksi</span>
                            <select value={laporanStatusValue} onChange={(event) => onLaporanStatusChange(event.target.value)} disabled={isSubmitting} className={`${inputClassName} !pr-10`} style={selectStyle}>
                                <option value="0">Aktif</option>
                                <option value="1">Tidak Aktif</option>
                            </select>
                        </div>
                    </div>

                    <div className="mb-4 grid gap-3 rounded border border-slate-200 bg-slate-50 px-3 py-3 md:grid-cols-[1fr_160px_auto] sm:px-4">
                        <div>
                            <span className="mb-1 block text-[13px] font-semibold text-slate-800">Status Copy</span>
                            <input type="text" value="Tersedia" disabled className={inputClassName} readOnly />
                        </div>

                        <div>
                            <span className="mb-1 block text-[13px] font-semibold text-slate-800">Jumlah</span>
                            <input type="number" min="1" value={form.jumlahCopy} onChange={(event) => onChange("jumlahCopy", event.target.value)} disabled={isSubmitting} className={inputClassName} />
                        </div>
                        <button type="button" onClick={onSaveStatus} disabled={isSubmitting || !hasCopyToAdd} className="inline-flex h-9 items-center justify-center gap-2 self-end rounded bg-[#265F9C] px-3 text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#1f4f83] focus:outline-none focus:ring-2 focus:ring-[#265F9C]/30 disabled:cursor-not-allowed disabled:opacity-60 sm:h-10 sm:px-4 sm:text-[14px]">
                            <Plus size={16} strokeWidth={2.2} />
                            {isSubmitting ? "Menyimpan..." : "Tambah"}
                        </button>
                    </div>

                    <div className="overflow-x-auto rounded border border-slate-200">
                        <table className="min-w-[560px] w-full text-left text-[13px] sm:text-[14px]">
                            <thead className="bg-slate-50 text-[12px] uppercase text-slate-500">
                                <tr>
                                    <th className="px-3 py-2">No</th>
                                    <th className="px-3 py-2">ID Copy</th>
                                    <th className="px-3 py-2">Status</th>
                                    <th className="px-3 py-2 text-center">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {copyList.length > 0 ? copyList.map((item, index) => (
                                    <tr key={item.idCpKoleksi} className="border-t border-slate-100">
                                        <td className="px-3 py-2 text-slate-600">{index + 1}</td>
                                        <td className="px-3 py-2 font-semibold text-slate-800">{item.idCpKoleksi || "-"}</td>
                                        <td className="px-3 py-2">
                                            <select
                                                value={item.statusBuku || "Tersedia"}
                                                onChange={(event) => onStatusChange(item, event.target.value)}
                                                disabled={isSubmitting}
                                                className="h-8 min-w-32 rounded border border-slate-200 bg-white px-2 !pr-8 text-[12px] font-semibold text-slate-700 outline-none transition focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20 disabled:cursor-not-allowed disabled:bg-slate-100"
                                                style={selectStyleSmall}
                                                aria-label={`Status copy ${item.idCpKoleksi}`}
                                            >
                                                {copyLaporanStatusOptions.map((status) => (
                                                    <option key={status} value={status}>{status}</option>
                                                ))}
                                            </select>
                                        </td>
                                        <td className="px-3 py-2">
                                            <div className="flex justify-center gap-2">
                                                <button type="button" onClick={() => onDeleteCopy(item)} disabled={isSubmitting} className="inline-flex h-8 items-center justify-center gap-1.5 rounded border border-red-100 bg-white px-2.5 text-[12px] font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60" aria-label="Hapus copy" title="Hapus copy">
                                                    <Trash2 size={14} color="#dc2626" stroke="#dc2626" strokeWidth={2.2} className="laporan-copy-action-icon" />
                                                    <span>Hapus</span>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan={4} className="px-3 py-5 text-center text-slate-500">
                                            <Barcode className="mx-auto mb-2 text-slate-300" size={22} />
                                            Belum ada copy laporan.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:flex sm:justify-end sm:px-6">
                    <button type="button" onClick={onClose} disabled={isSubmitting} className="inline-flex h-8 items-center justify-center rounded border border-slate-300 bg-white px-3 text-[12px] font-medium text-slate-700 shadow-sm transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 disabled:cursor-not-allowed disabled:opacity-60 sm:h-10 sm:px-4 sm:text-[14px]">
                        Tutup
                    </button>
                    <button type="button" onClick={onSaveStatus} disabled={isSubmitting || (!hasStatusChanges && !hasCopyToAdd)} className="inline-flex h-8 items-center justify-center gap-2 rounded bg-[#265F9C] px-3 text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#1f4f83] focus:outline-none focus:ring-2 focus:ring-[#265F9C]/30 disabled:cursor-not-allowed disabled:opacity-60 sm:h-10 sm:px-4 sm:text-[14px]">
                        <Save size={16} strokeWidth={2.2} />
                        {isSubmitting ? "Menyimpan..." : "Simpan"}
                    </button>
                </div>
            </div>
        </div>,
        document.body,
    );
}

const inputClassName = "h-10 w-full rounded border border-slate-300 bg-white px-3 text-[14px] text-slate-900 outline-none transition focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20 disabled:cursor-not-allowed disabled:border-[#d7dee8] disabled:!bg-[#eef2f6] disabled:text-slate-700";
const selectStyle = {
    backgroundPosition: "right 0.75rem center",
    backgroundSize: "16px 12px",
    cursor: "pointer",
};
const selectStyleSmall = {
    backgroundPosition: "right 0.6rem center",
    backgroundSize: "14px 10px",
    cursor: "pointer",
};

const modalTextOverrides = `
  body.large-text .laporan-modal p,
  body.large-text .laporan-modal span,
  body.large-text .laporan-modal input,
  body.large-text .laporan-modal select,
  body.large-text .laporan-modal button {
    font-size: 14px !important;
  }
  .laporan-modal .laporan-copy-action-icon {
    display: block !important;
    opacity: 1 !important;
    visibility: visible !important;
  }
`;
