import { X } from "lucide-react";
import { createPortal } from "react-dom";

export default function KategoriCreateModal({
    isOpen,
    form,
    errorMessage,
    validationErrors = {},
    isSubmitting = false,
    onChange,
    onClose,
    onSubmit,
}) {
    if (!isOpen) return null;

    return createPortal(
        <KategoriModalShell
            title="Tambah Kategori Buku"
            subtitle="Lengkapi data kategori koleksi buku perpustakaan."
            submitLabel="Tambah Kategori"
            formId="createKategoriForm"
            errorMessage={errorMessage}
            isSubmitting={isSubmitting}
            onClose={onClose}
        >
            <KategoriForm
                formId="createKategoriForm"
                form={form}
                validationErrors={validationErrors}
                isSubmitting={isSubmitting}
                showStatus={false}
                onChange={onChange}
                onSubmit={onSubmit}
            />
        </KategoriModalShell>,
        document.body,
    );
}

export function KategoriModalShell({
    title,
    subtitle,
    submitLabel,
    formId,
    errorMessage,
    isSubmitting,
    onClose,
    children,
}) {
    return (
        <div className="kategori-modal fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[rgba(15,23,42,0.45)] px-3 py-4 backdrop-blur-[1px] sm:px-4 sm:py-8">
            <style>{modalTextOverrides}</style>
            <div className="relative flex max-h-[calc(100vh-32px)] w-full max-w-[560px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_4px_8px_rgba(0,0,0,0.15)]">
                <div className="border-b border-slate-200 bg-[#265F9C] px-4 py-3 sm:px-6">
                    <div className="pr-10 !font-heading !text-[16px] !font-semibold !leading-6 !tracking-normal text-white sm:pr-12 sm:!text-[18px]">
                        {title}
                    </div>
                    <p className="!mb-0 !mt-0.5 pr-10 !text-[11px] !leading-4 text-white/75 sm:pr-12 sm:!text-[12px] sm:!leading-5">
                        {subtitle}
                    </p>
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="absolute right-3 top-2 inline-flex h-8 w-8 items-center justify-center rounded text-white transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/40 disabled:cursor-not-allowed disabled:opacity-60 sm:right-4 sm:h-9 sm:w-9"
                    aria-label="Tutup modal"
                >
                    <X size={20} strokeWidth={2} />
                </button>

                <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
                    {errorMessage ? (
                        <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-700">
                            {errorMessage}
                        </div>
                    ) : null}
                    {children}
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:flex sm:justify-end sm:px-6">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="inline-flex h-8 items-center justify-center rounded border border-slate-300 bg-white px-3 text-[12px] font-medium text-slate-700 shadow-sm transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 disabled:cursor-not-allowed disabled:opacity-60 sm:h-10 sm:px-4 sm:text-[14px]"
                    >
                        Batal
                    </button>
                    <button
                        type="submit"
                        form={formId}
                        disabled={isSubmitting}
                        className="inline-flex h-8 items-center justify-center rounded bg-[#265F9C] px-3 text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#1f4f83] focus:outline-none focus:ring-2 focus:ring-[#265F9C]/30 disabled:cursor-not-allowed disabled:opacity-70 sm:h-10 sm:px-4 sm:text-[14px]"
                    >
                        {isSubmitting ? "Menyimpan..." : submitLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}

export function KategoriForm({
    formId,
    form,
    validationErrors = {},
    isSubmitting = false,
    showStatus = false,
    onChange,
    onSubmit,
}) {
    const getError = (field) => {
        const value = validationErrors[field] ?? validationErrors[field.toUpperCase()];
        return Array.isArray(value) ? value[0] : value;
    };

    return (
        <form id={formId} onSubmit={onSubmit} className="grid gap-3 sm:gap-4">
            <Field
                label="Nomor Kategori Buku"
                required
                error={getError("NO_KATEGORI_BUKU")}
            >
                <input
                    id={`${formId}-no-kategori`}
                    type="text"
                    value={form.noKategoriBuku}
                    onChange={(event) => onChange("noKategoriBuku", event.target.value)}
                    disabled={isSubmitting}
                    maxLength={10}
                    placeholder="Contoh: 000"
                    className={inputClassName(Boolean(getError("NO_KATEGORI_BUKU")))}
                />
            </Field>

            <Field
                label="Deskripsi Kategori"
                required
                error={getError("DESKRIPSI_KATEGORI")}
            >
                <textarea
                    id={`${formId}-deskripsi`}
                    value={form.deskripsiKategori}
                    onChange={(event) => onChange("deskripsiKategori", event.target.value)}
                    disabled={isSubmitting}
                    rows={4}
                    maxLength={255}
                    placeholder="Contoh: Ilmu komputer, informasi, dan karya umum"
                    className={inputClassName(Boolean(getError("DESKRIPSI_KATEGORI")))}
                />
            </Field>

            {showStatus ? (
                <Field label="Status Kategori">
                    <select
                        value={form.isDelete ? "tidak_aktif" : "aktif"}
                        onChange={(event) => onChange("isDelete", event.target.value === "tidak_aktif")}
                        disabled={isSubmitting}
                        className={`${inputClassName(false)} !pr-10`}
                        style={{
                            backgroundPosition: "right 0.75rem center",
                            backgroundSize: "16px 12px",
                            cursor: "pointer",
                        }}
                    >
                        <option value="aktif">Aktif</option>
                        <option value="tidak_aktif">Tidak Aktif</option>
                    </select>
                </Field>
            ) : null}
        </form>
    );
}

function Field({ label, required = false, error, children }) {
    return (
        <div className="block min-w-0">
            <span className="mb-1.5 block text-[12px] font-semibold text-slate-800 sm:mb-2 sm:text-[13px]">
                {label} {required ? <span className="text-red-600">*</span> : null}
            </span>
            {children}
            {error ? <span className="mt-1 block text-[12px] text-red-600">{error}</span> : null}
        </div>
    );
}

function inputClassName(hasError) {
    return `w-full rounded border bg-white px-3 py-2.5 text-[14px] text-slate-900 outline-none transition placeholder:text-slate-400 disabled:cursor-not-allowed disabled:bg-slate-100 ${
        hasError
            ? "border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-100"
            : "border-slate-300 focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20"
    }`;
}

const modalTextOverrides = `
  body.large-text .kategori-modal p,
  body.large-text .kategori-modal span,
  body.large-text .kategori-modal label,
  body.large-text .kategori-modal input,
  body.large-text .kategori-modal textarea,
    body.large-text .kategori-modal select,
    body.large-text .kategori-modal button {
    font-size: 14px !important;
  }
`;
