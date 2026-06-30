import { Barcode, Plus, Save, Trash2, X } from "lucide-react";
import { createPortal } from "react-dom";

import { copyStatusOptions } from "../../../../utils/perpustakaan/buku/buku.js";

export default function BukuCopyModal({
    isOpen,
    buku,
    copyList = [],
    form,
    errorMessage,
    isSubmitting = false,
    onChange,
    onClose,
    onSubmit,
    onStatusChange,
    onSaveStatus,
    hasStatusChanges = false,
    onDeleteCopy,
}) {
    if (!isOpen || !buku) return null;

    return createPortal(
        <div className="buku-modal fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[rgba(15,23,42,0.45)] px-3 py-4 backdrop-blur-[1px] sm:px-4 sm:py-8">
            <style>{modalTextOverrides}</style>
            <div className="relative flex max-h-[calc(100vh-32px)] w-full max-w-[760px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_4px_8px_rgba(0,0,0,0.15)]">
                <div className="border-b border-slate-200 bg-[#265F9C] px-4 py-3 sm:px-6">
                    <div className="pr-10 !font-heading !text-[16px] !font-semibold !leading-6 !tracking-normal text-white sm:pr-12 sm:!text-[18px]">Kelola Copy Buku</div>
                    <p className="!mb-0 !mt-0.5 pr-10 !text-[11px] !leading-4 text-white/75 sm:pr-12 sm:!text-[12px] sm:!leading-5">{buku.judulKoleksi || buku.isbn}</p>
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

                    <form onSubmit={onSubmit} className="mb-4 grid gap-3 rounded border border-slate-200 bg-slate-50 px-3 py-3 md:grid-cols-[1fr_140px_auto] sm:px-4">
                        <div>
                            <span className="mb-1 block text-[13px] font-semibold text-slate-800">Status Copy</span>
                            <input type="text" value="Tersedia" disabled className={inputClassName} readOnly />
                        </div>

                        <div>
                            <span className="mb-1 block text-[13px] font-semibold text-slate-800">Jumlah</span>
                            <input type="number" min="1" value={form.jumlahCopy} onChange={(event) => onChange("jumlahCopy", event.target.value)} disabled={isSubmitting} className={inputClassName} />
                        </div>

                        <button type="submit" disabled={isSubmitting} className="inline-flex h-9 items-center justify-center gap-2 self-end rounded bg-[#265F9C] px-3 text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#1f4f83] focus:outline-none focus:ring-2 focus:ring-[#265F9C]/30 disabled:cursor-not-allowed disabled:opacity-70 sm:h-10 sm:px-4 sm:text-[14px]">
                            <Plus size={16} strokeWidth={2.2} />
                            {isSubmitting ? "Menyimpan..." : "Tambah"}
                        </button>
                    </form>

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
                                                disabled={isSubmitting || item.isPemusnahanLocked || item.isTransactionLocked}
                                                className="h-8 min-w-32 rounded border border-slate-200 bg-white px-2 !pr-8 text-[12px] font-semibold text-slate-700 outline-none transition focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20 disabled:cursor-not-allowed disabled:bg-slate-100"
                                                style={{
                                                    backgroundPosition: "right 0.6rem center",
                                                    backgroundSize: "14px 10px",
                                                    cursor: "pointer",
                                                }}
                                                aria-label={`Status copy ${item.idCpKoleksi}`}
                                                title={getStatusLockMessage(item)}
                                            >
                                                {item.statusBuku && !copyStatusOptions.includes(item.statusBuku) ? (
                                                    <option value={item.statusBuku}>{item.statusBuku}</option>
                                                ) : null}
                                                {copyStatusOptions.map((status) => (
                                                    <option key={status} value={status}>{status}</option>
                                                ))}
                                            </select>
                                            {item.isTransactionLocked || item.isPemusnahanLocked ? (
                                                <div className="mt-1 text-[11px] font-medium text-slate-500">
                                                    {item.isTransactionLocked ? "Sedang dalam transaksi" : "Sudah masuk pemusnahan"}
                                                </div>
                                            ) : null}
                                        </td>
                                        <td className="px-3 py-2">
                                            <div className="flex justify-center gap-2">
                                                <button type="button" onClick={() => onDeleteCopy(item)} disabled={isSubmitting || item.isDeleteLocked} className="inline-flex h-8 items-center justify-center gap-1.5 rounded border border-red-100 bg-white px-2.5 text-[12px] font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60" aria-label="Hapus copy" title={item.isDeleteLocked ? "Copy tidak dapat dihapus karena memiliki transaksi." : "Hapus copy"}>
                                                    <Trash2 size={14} color="#dc2626" stroke="#dc2626" strokeWidth={2.2} className="buku-copy-action-icon" />
                                                    <span>Hapus</span>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan={4} className="px-3 py-5 text-center text-slate-500">
                                            <Barcode className="mx-auto mb-2 text-slate-300" size={22} />
                                            Belum ada copy buku.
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
                    <button type="button" onClick={onSaveStatus} disabled={isSubmitting || !hasStatusChanges} className="inline-flex h-8 items-center justify-center gap-2 rounded bg-[#265F9C] px-3 text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#1f4f83] focus:outline-none focus:ring-2 focus:ring-[#265F9C]/30 disabled:cursor-not-allowed disabled:opacity-60 sm:h-10 sm:px-4 sm:text-[14px]">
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

const getStatusLockMessage = (item) => {
    if (item.isTransactionLocked) {
        return "Status tidak dapat diubah karena copy sedang dibooking atau dipinjam.";
    }

    if (item.isPemusnahanLocked) {
        return "Status tidak dapat diubah karena copy sudah masuk pemusnahan.";
    }

    return undefined;
};

const modalTextOverrides = `
  body.large-text .buku-modal p,
  body.large-text .buku-modal span,
  body.large-text .buku-modal label,
  body.large-text .buku-modal input,
  body.large-text .buku-modal select,
  body.large-text .buku-modal button {
    font-size: 14px !important;
  }
  .buku-modal .buku-copy-action-icon {
    display: block !important;
    opacity: 1 !important;
    visibility: visible !important;
  }
`;
