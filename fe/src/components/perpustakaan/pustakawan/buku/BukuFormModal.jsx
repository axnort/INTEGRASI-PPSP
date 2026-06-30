import { Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

export default function BukuFormModal({
    isOpen,
    mode = "create",
    form,
    kategoriOptions = [],
    errorMessage,
    validationErrors = {},
    isSubmitting = false,
    onChange,
    onClose,
    onSubmit,
}) {
    if (!isOpen) return null;

    const formId = mode === "edit" ? "updateBukuForm" : "createBukuForm";
    const title = mode === "edit" ? "Edit Buku" : "Tambah Buku";
    const subtitle = mode === "edit"
        ? "Perbarui data koleksi buku perpustakaan."
        : "Lengkapi data koleksi buku perpustakaan.";

    return createPortal(
        <div className="buku-modal fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[rgba(15,23,42,0.45)] px-3 py-4 backdrop-blur-[1px] sm:px-4 sm:py-6">
            <style>{modalTextOverrides}</style>
            <div className="relative flex max-h-[calc(100vh-32px)] w-full max-w-[740px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_4px_8px_rgba(0,0,0,0.15)]">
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

                <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
                    {errorMessage ? (
                        <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-700">
                            {errorMessage}
                        </div>
                    ) : null}

                    <BukuForm
                        formId={formId}
                        mode={mode}
                        form={form}
                        kategoriOptions={kategoriOptions}
                        validationErrors={validationErrors}
                        isSubmitting={isSubmitting}
                        onChange={onChange}
                        onSubmit={onSubmit}
                    />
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
                        {isSubmitting ? "Menyimpan..." : mode === "edit" ? "Simpan Perubahan" : "Tambah Buku"}
                    </button>
                </div>
            </div>
        </div>,
        document.body,
    );
}

function BukuForm({
    formId,
    mode,
    form,
    kategoriOptions,
    validationErrors,
    isSubmitting,
    onChange,
    onSubmit,
}) {
    const getError = (field) => {
        const value = validationErrors[field] ?? validationErrors[field.toUpperCase()];
        return Array.isArray(value) ? value[0] : value;
    };

    return (
        <form id={formId} onSubmit={onSubmit} className="grid gap-3">
            <div className="grid gap-3 md:grid-cols-2 md:gap-4">
                <Field label="ISBN" required error={getError("ISBN")}>
                    <input
                        type="text"
                        value={form.isbn}
                        onChange={(event) => onChange("isbn", event.target.value)}
                        disabled={isSubmitting || mode === "edit"}
                        maxLength={25}
                        placeholder="Contoh: 978-623-00"
                        className={inputClassName(Boolean(getError("ISBN")))}
                    />
                </Field>

                <Field label="Judul Buku" required error={getError("JUDUL_KOLEKSI")}>
                    <input
                        type="text"
                        value={form.judulKoleksi}
                        onChange={(event) => onChange("judulKoleksi", event.target.value)}
                        disabled={isSubmitting}
                        maxLength={255}
                        placeholder="Judul koleksi"
                        className={inputClassName(Boolean(getError("JUDUL_KOLEKSI")))}
                    />
                </Field>

                <Field label="Bibliografi">
                    <input value={form.bibliografi} onChange={(event) => onChange("bibliografi", event.target.value)} disabled={isSubmitting} maxLength={255} className={inputClassName(false)} />
                </Field>

                <Field label="Pengarang">
                    <input value={form.pengarang} onChange={(event) => onChange("pengarang", event.target.value)} disabled={isSubmitting} maxLength={25} className={inputClassName(false)} />
                </Field>

                <Field label="Penerbit">
                    <input value={form.penerbit} onChange={(event) => onChange("penerbit", event.target.value)} disabled={isSubmitting} maxLength={25} className={inputClassName(false)} />
                </Field>

                <Field label="Tahun Terbit">
                    <input value={form.tahun} onChange={(event) => onChange("tahun", event.target.value.replace(/\D/g, "").slice(0, 4))} disabled={isSubmitting} maxLength={4} className={inputClassName(false)} />
                </Field>

                <Field label="Tanggal Masuk">
                    <input type="date" value={form.tglMasukKoleksi} onChange={(event) => onChange("tglMasukKoleksi", event.target.value)} disabled={isSubmitting} className={inputClassName(false)} />
                </Field>

                <Field label="Jumlah Eksemplar">
                    <input type="number" min="0" value={form.jumlahEksemplar} onChange={(event) => onChange("jumlahEksemplar", event.target.value)} disabled={isSubmitting || mode === "edit"} className={inputClassName(false)} />
                </Field>

                <Field label="No Rak Buku">
                    <input value={form.noRakBuku} onChange={(event) => onChange("noRakBuku", event.target.value)} disabled={isSubmitting} maxLength={100} className={inputClassName(false)} />
                </Field>

                <Field label="Jumlah Halaman">
                    <input type="number" min="0" value={form.jumlahHalaman} onChange={(event) => onChange("jumlahHalaman", event.target.value)} disabled={isSubmitting} className={inputClassName(false)} />
                </Field>

                <Field label="Ukuran Buku">
                    <input type="text" value={form.ukuranBuku} onChange={(event) => onChange("ukuranBuku", event.target.value)} disabled={isSubmitting} maxLength={25} placeholder="Contoh: 15 x 23 cm" className={inputClassName(false)} />
                </Field>

                <Field label="Indeks Awal Akhir">
                    <input type="number" min="0" value={form.indeksAwalAkhir} onChange={(event) => onChange("indeksAwalAkhir", event.target.value)} disabled={isSubmitting} className={inputClassName(false)} />
                </Field>
            </div>

            <div className="grid gap-3 md:grid-cols-2 md:gap-4">
                <Field label="Kategori Buku" required error={getError("ID_REF_KOLEKSI_LIST")}>
                    <KategoriPicker
                        options={kategoriOptions}
                        value={form.kategoriIds}
                        disabled={isSubmitting}
                        hasError={Boolean(getError("ID_REF_KOLEKSI_LIST"))}
                        onChange={(value) => onChange("kategoriIds", value)}
                    />
                </Field>

                <CoverPreview
                    file={form.coverFile}
                    coverUrl={form.coverUrl}
                    isSubmitting={isSubmitting}
                    onChange={(file) => onChange("coverFile", file)}
                />
            </div>

            <Field label="Keterangan Buku">
                <textarea value={form.keteranganBuku} onChange={(event) => onChange("keteranganBuku", event.target.value)} disabled={isSubmitting} rows={4} maxLength={255} className={`${inputClassName(false)} min-h-[112px]`} />
            </Field>
        </form>
    );
}

function CoverPreview({ file, coverUrl, isSubmitting, onChange }) {
    const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);

    useEffect(() => {
        return () => {
            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);

    const imageUrl = previewUrl || coverUrl;

    return (
        <div className="flex w-full self-start flex-col gap-2">
            <Field label="Cover Buku">
                <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(event) => onChange(event.target.files?.[0] || null)}
                    disabled={isSubmitting}
                    className="h-11 w-full rounded border border-slate-300 bg-white px-3 py-1.5 text-[13px] leading-8 text-slate-900 outline-none file:mr-3 file:h-8 file:rounded file:border-0 file:bg-slate-100 file:px-3 file:py-0 file:text-[13px] file:font-semibold file:leading-8 file:text-slate-700 focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20 disabled:cursor-not-allowed disabled:border-[#d7dee8] disabled:!bg-[#eef2f6] disabled:text-slate-700"
                />
            </Field>
            <span className="block text-[13px] font-semibold text-slate-800">Preview Cover</span>
            <div className="flex min-h-[150px] items-center gap-3 rounded border border-slate-200 bg-slate-50 px-3 py-3 sm:h-[168px] sm:gap-4 sm:px-4">
                <div className="flex h-28 w-20 shrink-0 items-center justify-center overflow-hidden rounded border border-slate-200 bg-white text-center text-[11px] font-semibold leading-4 text-slate-400">
                    {imageUrl ? (
                        <img src={imageUrl} alt="Preview cover buku" className="h-full w-full object-cover" />
                    ) : (
                        <span className="px-2">Tidak ada cover</span>
                    )}
                </div>
                <div className="min-w-0 text-[12px] leading-5 text-slate-500">
                    {file ? (
                        <>
                            <div className="font-semibold text-slate-700">{file.name}</div>
                            <div>{Math.max(1, Math.round(file.size / 1024))} KB</div>
                        </>
                    ) : (
                        <span>Cover akan tampil di sini setelah file dipilih.</span>
                    )}
                </div>
            </div>
        </div>
    );
}

function KategoriPicker({ options = [], value = [], disabled = false, hasError = false, onChange }) {
    const [search, setSearch] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const pickerRef = useRef(null);
    const selectedValues = useMemo(() => (Array.isArray(value) ? value : []), [value]);
    const selectedOptions = useMemo(
        () => options.filter((item) => selectedValues.includes(item.value)),
        [options, selectedValues],
    );
    const filteredOptions = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        return options
            .filter((item) => !selectedValues.includes(item.value))
            .filter((item) => !keyword || item.label.toLowerCase().includes(keyword))
            .slice(0, 8);
    }, [options, search, selectedValues]);

    useEffect(() => {
        function handleClickOutside(event) {
            if (pickerRef.current && !pickerRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleToggle = (optionValue) => {
        if (disabled) return;

        onChange([...selectedValues, optionValue]);
        setSearch("");
        setIsOpen(false);
    };

    const handleRemove = (optionValue) => {
        if (disabled) return;

        onChange(selectedValues.filter((item) => item !== optionValue));
    };

    return (
        <div
            ref={pickerRef}
            className="relative grid gap-2"
        >
            <div
                className={`flex min-h-10 items-center gap-2 rounded border px-3 py-1 ${
                    hasError
                        ? "border-red-300 focus-within:border-red-500 focus-within:ring-2 focus-within:ring-red-100"
                        : "border-slate-300 focus-within:border-[#265F9C] focus-within:ring-2 focus-within:ring-[#265F9C]/20"
                } ${disabled ? "!bg-[#eef2f6] text-slate-700" : "bg-white"}`}
            >
                <Search size={18} className="shrink-0 text-slate-400" strokeWidth={2.2} />
                <input
                    type="text"
                    value={search}
                    onFocus={() => setIsOpen(true)}
                    onChange={(event) => {
                        setSearch(event.target.value);
                        setIsOpen(true);
                    }}
                    disabled={disabled}
                    placeholder={selectedOptions.length > 0 ? "Cari kategori lain..." : "Cari kategori buku..."}
                    className="h-8 min-w-[160px] flex-1 border-0 bg-transparent px-1 py-0 !text-left text-[14px] text-slate-900 outline-none placeholder:text-left placeholder:text-slate-400 disabled:cursor-not-allowed"
                />
            </div>

            {selectedOptions.length > 0 ? (
                <div className="grid max-h-[220px] gap-2 overflow-y-auto pr-1">
                    {selectedOptions.map((item) => (
                        <span
                            key={item.value}
                            className="flex min-h-10 w-full items-center justify-between gap-3 rounded border border-slate-300 bg-white px-3 py-2 text-[14px] font-medium leading-5 text-slate-800"
                        >
                            <span className="min-w-0 truncate">{item.label}</span>
                            <button
                                type="button"
                                onClick={() => handleRemove(item.value)}
                                disabled={disabled}
                                className="relative inline-flex h-7 w-7 shrink-0 items-center justify-center rounded bg-slate-100 text-slate-700 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed"
                                aria-label={`Hapus kategori ${item.label}`}
                            >
                                <span className="absolute inset-0 flex items-center justify-center text-[22px] font-light leading-none text-slate-700">
                                    ×
                                </span>
                                <X
                                    size={18}
                                    color="#334155"
                                    stroke="#334155"
                                    strokeWidth={2.4}
                                    className="kategori-remove-icon relative z-[1]"
                                    style={{
                                        color: "#334155",
                                        display: "block",
                                        height: 18,
                                        opacity: 1,
                                        stroke: "#334155",
                                        visibility: "visible",
                                        width: 18,
                                    }}
                                />
                            </button>
                        </span>
                    ))}
                </div>
            ) : null}

            {isOpen ? (
                <div className="absolute left-0 right-0 top-[44px] z-[10020] max-h-[180px] overflow-y-auto rounded border border-slate-200 bg-white py-1 shadow-[0_12px_28px_rgba(15,23,42,0.14)]">
                    {filteredOptions.length > 0 ? (
                        filteredOptions.map((item) => (
                            <button
                                key={item.value}
                                type="button"
                                onClick={() => handleToggle(item.value)}
                                disabled={disabled}
                                className="flex min-h-9 w-full items-center !justify-start px-3 py-2 !text-left text-[13px] font-medium leading-4 text-slate-700 hover:bg-blue-50 hover:text-[#265F9C] disabled:cursor-not-allowed disabled:opacity-70"
                            >
                                <span className="block w-full !text-left">{item.label}</span>
                            </button>
                        ))
                    ) : (
                        <div className="px-3 py-3 !text-left text-[13px] text-slate-500">
                            {options.length > 0 ? "Kategori tidak ditemukan." : "Kategori belum tersedia."}
                        </div>
                    )}
                </div>
            ) : null}
        </div>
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
    return `h-10 w-full rounded border bg-white px-3 py-2 text-[14px] text-slate-900 outline-none transition placeholder:text-slate-400 disabled:cursor-not-allowed disabled:bg-slate-100 ${
        hasError
            ? "border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-100"
            : "border-slate-300 focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20"
    } disabled:border-[#d7dee8] disabled:!bg-[#eef2f6] disabled:text-slate-700 disabled:shadow-none disabled:placeholder:text-slate-400`;
}

const modalTextOverrides = `
  body.large-text .buku-modal p,
  body.large-text .buku-modal span,
  body.large-text .buku-modal label,
  body.large-text .buku-modal input,
  body.large-text .buku-modal textarea,
  body.large-text .buku-modal select,
  body.large-text .buku-modal button {
    font-size: 14px !important;
  }
  .buku-modal .kategori-remove-icon {
    color: #334155 !important;
    stroke: #334155 !important;
    display: block !important;
  }
`;
