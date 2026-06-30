import { X } from "lucide-react";
import { createPortal } from "react-dom";

export default function PemusnahanFormModal({
    isOpen,
    mode = "create",
    form,
    candidates = [],
    errorMessage,
    isSubmitting = false,
    onChange,
    onClose,
    onSubmit,
}) {
    if (!isOpen) return null;

    const formId = mode === "edit" ? "updatePemusnahanForm" : "createPemusnahanForm";

    return createPortal(
        <div className="pemusnahan-modal fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[rgba(15,23,42,0.45)] px-3 py-4 backdrop-blur-[1px] sm:px-4 sm:py-6">
            <style>{modalTextOverrides}</style>
            <div className="relative flex max-h-[calc(100vh-32px)] w-full max-w-[720px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_4px_8px_rgba(0,0,0,0.15)]">
                <div className="border-b border-slate-200 bg-[#265F9C] px-4 py-3 sm:px-6">
                    <div className="pr-10 !font-heading !text-[16px] !font-semibold !leading-6 !tracking-normal text-white sm:pr-12 sm:!text-[18px]">
                        {mode === "edit" ? "Edit Pemusnahan" : "Tambah Pemusnahan"}
                    </div>
                    <p className="!mb-0 !mt-0.5 pr-10 !text-[11px] !leading-4 text-white/75 sm:pr-12 sm:!text-[12px] sm:!leading-5">
                        {mode === "edit" ? "Perbarui tanggal dan keterangan pemusnahan." : "Catat koleksi rusak atau hilang yang akan dimusnahkan."}
                    </p>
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

                    <form id={formId} onSubmit={onSubmit} className="grid gap-3 sm:gap-4">
                        <Field label="Copy Koleksi" required>
                            {mode === "create" ? (
                                <select value={form.idCpKoleksi} onChange={(event) => onChange("idCpKoleksi", event.target.value)} disabled={isSubmitting} className={`${inputClassName} !pr-10`} style={selectStyle}>
                                    <option value="">Pilih copy rusak / hilang</option>
                                    {candidates.map((item) => (
                                        <option key={item.idCpKoleksi} value={item.idCpKoleksi}>
                                            {item.label} ({item.statusBuku})
                                        </option>
                                    ))}
                                </select>
                            ) : (
                                <input value={`${form.idCpKoleksi || "-"} - ${form.judulKoleksi || "-"}`} disabled className={inputClassName} readOnly />
                            )}
                        </Field>

                        <div className="grid gap-4 md:grid-cols-2">
                            <Field label="Jenis Koleksi">
                                <input value={form.jenisKoleksi || "-"} disabled className={inputClassName} readOnly />
                            </Field>

                            <Field label="Status Copy">
                                <input value={form.statusBuku || "-"} disabled className={inputClassName} readOnly />
                            </Field>
                        </div>

                        {mode === "edit" ? (
                            <Field label="Status Aktif">
                                <select value={form.isDelete ? "1" : "0"} onChange={(event) => onChange("isDelete", event.target.value === "1")} disabled={isSubmitting} className={`${inputClassName} !pr-10`} style={selectStyle}>
                                    <option value="0">Aktif</option>
                                    <option value="1">Selesai</option>
                                </select>
                            </Field>
                        ) : null}

                        <Field label="Tanggal Pemusnahan" required>
                            <input type="date" value={form.tanggalPemusnahan} onChange={(event) => onChange("tanggalPemusnahan", event.target.value)} disabled={isSubmitting} className={inputClassName} />
                        </Field>

                        <Field label="Keterangan" required>
                            <textarea value={form.keterangan} onChange={(event) => onChange("keterangan", event.target.value)} disabled={isSubmitting} rows={4} maxLength={255} className={`${inputClassName} min-h-[112px]`} />
                        </Field>
                    </form>
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:flex sm:justify-end sm:px-6">
                    <button type="button" onClick={onClose} disabled={isSubmitting} className="inline-flex h-8 items-center justify-center rounded border border-slate-300 bg-white px-3 text-[12px] font-medium text-slate-700 shadow-sm transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 disabled:cursor-not-allowed disabled:opacity-60 sm:h-10 sm:px-4 sm:text-[14px]">
                        Batal
                    </button>
                    <button type="submit" form={formId} disabled={isSubmitting} className="inline-flex h-8 items-center justify-center rounded bg-[#265F9C] px-3 text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#1f4f83] focus:outline-none focus:ring-2 focus:ring-[#265F9C]/30 disabled:cursor-not-allowed disabled:opacity-70 sm:h-10 sm:px-4 sm:text-[14px]">
                        {isSubmitting ? "Menyimpan..." : mode === "edit" ? "Simpan Perubahan" : "Tambah Pemusnahan"}
                    </button>
                </div>
            </div>
        </div>,
        document.body,
    );
}

function Field({ label, required = false, children }) {
    return (
        <div className="block min-w-0">
            <span className="mb-1.5 block text-[12px] font-semibold text-slate-800 sm:mb-2 sm:text-[13px]">
                {label} {required ? <span className="text-red-600">*</span> : null}
            </span>
            {children}
        </div>
    );
}

const inputClassName = "h-10 w-full rounded border border-slate-300 bg-white px-3 py-2 text-[14px] text-slate-900 outline-none transition focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20 disabled:cursor-not-allowed disabled:border-[#d7dee8] disabled:!bg-[#eef2f6] disabled:text-slate-700";
const selectStyle = {
    backgroundPosition: "right 0.75rem center",
    backgroundSize: "16px 12px",
    cursor: "pointer",
};

const modalTextOverrides = `
  body.large-text .pemusnahan-modal p,
  body.large-text .pemusnahan-modal span,
  body.large-text .pemusnahan-modal input,
  body.large-text .pemusnahan-modal select,
  body.large-text .pemusnahan-modal textarea,
  body.large-text .pemusnahan-modal button {
    font-size: 14px !important;
  }
`;
