import { BookOpen, Check, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import ActionButton from "../../ui/ActionButton.jsx";
import FormSelect from "../../../ui/FormSelect.jsx";
import { formatVisitDate } from "../../../../utils/perpustakaan/presensi/presensi.js";

const defaultForm = {
    kondisi: "Baik",
    metode: "none",
    denda: "0",
    keterangan: "",
};

const disabledControlClass = "disabled:!border-slate-200 disabled:!bg-slate-100 disabled:!text-slate-500 disabled:!opacity-100";

function inferInitialMethod(row) {
    if (row?.kondisiBuku !== "Rusak" && row?.kondisiBuku !== "Hilang") {
        return "none";
    }

    return Number(row?.denda || 0) > 0 ? "denda" : "ganti_buku";
}

export default function PengembalianEditModal({
    isOpen,
    row,
    errorMessage = "",
    isSaving = false,
    onClose,
    onSubmit,
}) {
    const contentRef = useRef(null);
    const [form, setForm] = useState(defaultForm);

    useLayoutEffect(() => {
        if (isOpen && contentRef.current) {
            contentRef.current.scrollTop = 0;
        }
    }, [isOpen, row?.idPeminjaman]);

    useEffect(() => {
        if (!isOpen || !row) return;

        const kondisi = ["Baik", "Rusak", "Hilang"].includes(row.kondisiBuku)
            ? row.kondisiBuku
            : "Baik";

        // eslint-disable-next-line react-hooks/set-state-in-effect
        setForm({
            kondisi,
            metode: inferInitialMethod(row),
            denda: String(row.denda ?? 0),
            keterangan: row.keterangan === "-" ? "" : row.keterangan ?? "",
        });
    }, [isOpen, row]);

    if (!isOpen || !row) return null;

    const isGoodCondition = form.kondisi === "Baik";
    const needsResolution = form.kondisi === "Rusak" || form.kondisi === "Hilang";
    const canInputFine = needsResolution && form.metode === "denda";
    const identityLabel = row.tipePeminjam === "Guru" ? "NIP" : "NISN";
    const identityValue = row.tipePeminjam === "Guru" ? row.nip : row.nisn;

    const updateForm = (field, value) => {
        setForm((current) => {
            const nextForm = { ...current, [field]: value };

            if (field === "kondisi") {
                if (value === "Baik") {
                    nextForm.metode = "none";
                    nextForm.denda = "0";
                } else {
                    nextForm.metode = current.metode === "none" ? "denda" : current.metode;
                    nextForm.denda = nextForm.metode === "denda"
                        ? String(Number(current.denda || 0) > 0 ? current.denda : defaultFine(value))
                        : "0";
                }
            }

            if (field === "metode") {
                nextForm.denda = value === "denda" ? String(defaultFine(current.kondisi)) : "0";
            }

            return nextForm;
        });
    };

    return createPortal(
        <div className="pengembalian-modal fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[rgba(15,23,42,0.45)] px-3 py-4 backdrop-blur-[1px] sm:px-4 sm:py-8">
            <style>{modalTextOverrides}</style>
            <div className="relative flex max-h-[calc(100vh-32px)] w-full max-w-[720px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_4px_8px_rgba(0,0,0,0.15)]">
                <div className="border-b border-slate-200 bg-[#265F9C] px-4 py-3 sm:px-6">
                    <div className="pr-10 !font-heading !text-[16px] !font-semibold !leading-6 !tracking-normal text-white sm:pr-12 sm:!text-[18px]">
                        Edit Data Pengembalian
                    </div>
                    <p className="!mb-0 !mt-0.5 pr-10 !text-[11px] !leading-4 text-white/75 sm:pr-12 sm:!text-[12px] sm:!leading-5">
                        Perbarui kondisi koleksi dan penyelesaian pengembalian.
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

                <div ref={contentRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-6">
                    <section className="rounded-lg border border-slate-200 p-3 sm:p-4">
                        <SectionTitle text="Data Peminjam" />
                        <div className="mt-3 grid gap-x-4 gap-y-3 sm:grid-cols-2">
                            <ReadOnlyField label="ID Peminjaman" value={row.idPeminjaman} />
                            <ReadOnlyField label="Nama" value={row.memberName} />
                            <ReadOnlyField label={identityLabel} value={identityValue} />
                            <ReadOnlyField label="Tipe Peminjam" value={row.tipePeminjam} />
                        </div>
                    </section>

                    <section className="rounded-lg border border-slate-200 p-3 sm:p-4">
                        <SectionTitle text="Data Koleksi" icon={BookOpen} />
                        <div className="mt-3 grid gap-x-4 gap-y-3 sm:grid-cols-2">
                            <ReadOnlyField label="Judul Koleksi" value={row.judulBuku} />
                            <ReadOnlyField label="Jenis Koleksi" value={row.collectionType === "laporan" ? "Laporan PKL" : "Buku"} />
                            <ReadOnlyField label="ID Copy" value={row.idCopy} />
                            {row.collectionType === "laporan" ? (
                                <ReadOnlyField label="ID MST Laporan" value={row.idLaporan} />
                            ) : (
                                <ReadOnlyField label="ISBN" value={row.isbn} />
                            )}
                            <ReadOnlyField label="Tanggal Pinjam" value={formatVisitDate(row.borrowDate)} />
                            <ReadOnlyField label="Jatuh Tempo" value={formatVisitDate(row.dueDate)} />
                            <ReadOnlyField label="Tanggal Kembali" value={formatVisitDate(row.returnDate)} />
                            <ReadOnlyField label="Status" value={row.statusLabel} />
                        </div>
                    </section>

                    <section className="rounded-lg border border-slate-200 p-3 sm:p-4">
                        <SectionTitle text="Edit Pengembalian" />
                        <div className="mt-3 grid gap-x-4 gap-y-3 sm:grid-cols-2">
                            <label className="block">
                                <FieldLabel>Kondisi Buku</FieldLabel>
                                <FormSelect
                                    value={form.kondisi}
                                    onChange={(event) => updateForm("kondisi", event.target.value)}
                                    options={[
                                        { value: "Baik", label: "Baik" },
                                        { value: "Rusak", label: "Rusak" },
                                        { value: "Hilang", label: "Hilang" },
                                    ]}
                                    wrapperClassName=""
                                    className="h-11 w-full rounded border border-slate-300 bg-white px-3 text-[14px] outline-none focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20"
                                />
                            </label>

                            <label className="block">
                                <FieldLabel>Metode Penyelesaian</FieldLabel>
                                <FormSelect
                                    value={form.metode}
                                    onChange={(event) => updateForm("metode", event.target.value)}
                                    disabled={isGoodCondition}
                                    options={[
                                        { value: "none", label: isGoodCondition ? "Tidak diperlukan" : "Pilih metode" },
                                        { value: "denda", label: "Denda" },
                                        { value: "ganti_buku", label: "Ganti Buku Baru" },
                                    ]}
                                    wrapperClassName=""
                                    className={`h-11 w-full rounded border border-slate-300 bg-white px-3 text-[14px] outline-none focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20 ${disabledControlClass}`}
                                />
                            </label>

                            <label className="block">
                                <FieldLabel>Denda Peminjaman</FieldLabel>
                                <input
                                    type="number"
                                    min="0"
                                    value={form.denda}
                                    onChange={(event) => updateForm("denda", event.target.value)}
                                    disabled={!canInputFine}
                                    className={`h-11 w-full rounded border border-slate-300 bg-white px-3 text-[14px] text-slate-900 outline-none transition focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20 ${disabledControlClass}`}
                                />
                            </label>

                            <ReadOnlyField label="Status Peminjaman" value="Dikembalikan" />
                        </div>

                        <label className="mt-3 block w-full">
                            <FieldLabel>Keterangan</FieldLabel>
                            <textarea
                                value={form.keterangan}
                                onChange={(event) => updateForm("keterangan", event.target.value)}
                                placeholder="Tambahkan catatan pengembalian..."
                                className="block min-h-[92px] w-full resize-none rounded border border-slate-300 bg-white px-3 py-2 text-[14px] leading-5 text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20"
                            />
                        </label>
                    </section>

                    {errorMessage && (
                        <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] font-medium text-red-700">
                            {errorMessage}
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:flex sm:justify-end sm:px-6">
                    <ActionButton
                        text="Batal"
                        color="gray"
                        onClick={onClose}
                        disabled={isSaving}
                        className="!h-8 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!h-10 sm:!w-auto sm:min-w-[96px] sm:!text-[14px]"
                    />
                    <ActionButton
                        text={isSaving ? "Menyimpan..." : "Simpan Perubahan"}
                        icon={Check}
                        color="blue"
                        onClick={() => onSubmit?.(form)}
                        disabled={isSaving}
                        className="!h-8 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!h-10 sm:!w-auto sm:min-w-[176px] sm:!text-[14px]"
                    />
                </div>
            </div>
        </div>,
        document.body,
    );
}

function defaultFine(condition) {
    if (condition === "Hilang") return 10000;
    if (condition === "Rusak") return 5000;
    return 0;
}

function SectionTitle({ text, icon: Icon }) {
    return (
        <div className="flex items-center gap-2 !font-heading !text-[14px] !font-semibold !leading-5 !tracking-normal text-slate-900 sm:!text-[16px] sm:!leading-6">
            {Icon && <Icon size={18} className="text-[#265F9C]" strokeWidth={2.2} />}
            {text}
        </div>
    );
}

function FieldLabel({ children }) {
    return (
        <span className="mb-1 block text-[12px] font-medium leading-5 text-slate-500">
            {children}
        </span>
    );
}

function ReadOnlyField({ label, value }) {
    return (
        <div className="w-full">
            <FieldLabel>{label}</FieldLabel>
            <div className="flex min-h-11 w-full items-center rounded border border-slate-300 bg-slate-100 px-3 py-2 text-[14px] font-medium leading-5 text-slate-700">
                {value || "-"}
            </div>
        </div>
    );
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

  .swal2-container {
    z-index: 10000 !important;
  }
`;
