import { Check, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import ActionButton from "../../ui/ActionButton.jsx";
import FormSelect from "../../../ui/FormSelect.jsx";
import { formatVisitDate } from "../../../../utils/perpustakaan/presensi/presensi.js";

const initialForm = {
    kondisi: "Baik",
    metode: "none",
    denda: "0",
    keterangan: "",
};

export default function PengembalianReturnModal({
    isOpen,
    row,
    errorMessage = "",
    isSaving = false,
    onClose,
    onSubmit,
}) {
    const contentRef = useRef(null);
    const [form, setForm] = useState(initialForm);

    useLayoutEffect(() => {
        if (isOpen && contentRef.current) {
            contentRef.current.scrollTop = 0;
        }
    }, [isOpen, row?.idPeminjaman]);

    useEffect(() => {
        if (!isOpen) return;

        // eslint-disable-next-line react-hooks/set-state-in-effect
        setForm(initialForm);
    }, [isOpen, row?.idPeminjaman]);

    if (!isOpen || !row) return null;

    const needsResolution = form.kondisi === "Rusak" || form.kondisi === "Hilang";

    const updateForm = (field, value) => {
        setForm((current) => {
            const nextForm = { ...current, [field]: value };

            if (field === "kondisi") {
                if (value === "Baik") {
                    nextForm.metode = "none";
                    nextForm.denda = "0";
                } else {
                    nextForm.metode = current.metode === "none" ? "denda" : current.metode;
                    nextForm.denda = value === "Rusak" ? "5000" : "10000";
                }
            }

            if (field === "metode" && value !== "denda") {
                nextForm.denda = "0";
            }

            return nextForm;
        });
    };

    return createPortal(
        <div className="pengembalian-modal fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[rgba(15,23,42,0.45)] px-4 py-8 backdrop-blur-[1px]">
            <style>{modalTextOverrides}</style>
            <div className="relative flex max-h-[calc(100vh-4rem)] w-full max-w-[680px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_4px_8px_rgba(0,0,0,0.15)]">
                <div className="border-b border-slate-200 bg-[#265F9C] px-6 py-3">
                    <div className="pr-12 font-heading text-[18px] font-semibold leading-6 text-white">
                        Proses Pengembalian
                    </div>
                    <p className="mt-0.5 pr-12 text-[12px] leading-5 text-white/75">
                        Periksa data transaksi sebelum mencatat pengembalian.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    className="absolute right-4 top-2 inline-flex h-9 w-9 items-center justify-center rounded text-white transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/40"
                    aria-label="Tutup modal"
                >
                    <X size={20} strokeWidth={2} />
                </button>

                <div ref={contentRef} className="flex-1 space-y-3 overflow-y-auto px-6 py-4">
                    <section className="rounded-lg border border-slate-200 p-4">
                        <SectionTitle text="Informasi Peminjaman" />
                        <div className="mt-3 grid gap-x-4 gap-y-3 sm:grid-cols-2">
                            <ReadOnlyField label="Nama Anggota" value={row.memberName} />
                            <ReadOnlyField label="Judul Koleksi" value={row.judulBuku} />
                            <ReadOnlyField label="ID Copy" value={row.idCopy} />
                            <ReadOnlyField label="Tanggal Pinjam" value={formatVisitDate(row.borrowDate)} />
                            <ReadOnlyField label="Jatuh Tempo" value={formatVisitDate(row.dueDate)} />
                            <ReadOnlyField label="Status" value={row.statusLabel} />
                        </div>
                    </section>

                    <section className="rounded-lg border border-slate-200 p-4">
                        <SectionTitle text="Data Pengembalian" />
                        <div className="mt-3 grid gap-x-4 gap-y-3 sm:grid-cols-2">
                            <label className="block">
                                <span className="mb-1 block text-[12px] font-medium text-slate-500">
                                    Kondisi Koleksi
                                </span>
                                <FormSelect
                                    value={form.kondisi}
                                    onChange={(event) => updateForm("kondisi", event.target.value)}
                                    options={[
                                        { value: "Baik", label: "Baik" },
                                        { value: "Rusak", label: "Rusak" },
                                        { value: "Hilang", label: "Hilang" },
                                    ]}
                                    wrapperClassName=""
                                    className="h-10 w-full rounded border border-slate-300 bg-white px-3 text-[14px] outline-none focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20"
                                />
                            </label>

                            <label className="block">
                                <span className="mb-1 block text-[12px] font-medium text-slate-500">
                                    Penyelesaian
                                </span>
                                <FormSelect
                                    value={form.metode}
                                    onChange={(event) => updateForm("metode", event.target.value)}
                                    disabled={!needsResolution}
                                    options={[
                                        { value: "none", label: needsResolution ? "Pilih penyelesaian" : "Tidak diperlukan" },
                                        { value: "denda", label: "Denda" },
                                        { value: "ganti_buku", label: "Ganti Buku" },
                                    ]}
                                    wrapperClassName=""
                                    className="h-10 w-full rounded border border-slate-300 bg-white px-3 text-[14px] outline-none focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20 disabled:bg-slate-100"
                                />
                            </label>

                            <label className="block">
                                <span className="mb-1 block text-[12px] font-medium text-slate-500">
                                    Denda
                                </span>
                                <input
                                    type="number"
                                    min="0"
                                    value={form.denda}
                                    onChange={(event) => updateForm("denda", event.target.value)}
                                    disabled={form.metode !== "denda"}
                                    className="h-10 w-full rounded border border-slate-300 bg-white px-3 text-[14px] text-slate-900 outline-none transition focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20 disabled:bg-slate-100"
                                />
                            </label>

                            <ReadOnlyField label="Tanggal Kembali" value={formatVisitDate(new Date())} />
                        </div>

                        <label className="mt-3 block w-full">
                            <span className="mb-1 block text-[12px] font-medium text-slate-500">
                                Keterangan
                            </span>
                            <textarea
                                value={form.keterangan}
                                onChange={(event) => updateForm("keterangan", event.target.value)}
                                placeholder="Tambahkan catatan pengembalian..."
                                className="block min-h-[86px] w-full resize-none rounded border border-slate-300 bg-white px-3 py-2 text-[14px] leading-5 text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20"
                            />
                        </label>
                    </section>

                    {errorMessage && (
                        <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] font-medium text-red-700">
                            {errorMessage}
                        </div>
                    )}
                </div>

                <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3">
                    <ActionButton
                        text="Batal"
                        color="gray"
                        onClick={onClose}
                        disabled={isSaving}
                        className="min-w-[88px]"
                    />
                    <ActionButton
                        text={isSaving ? "Menyimpan..." : "Simpan Pengembalian"}
                        icon={Check}
                        color="blue"
                        onClick={() => onSubmit?.(form)}
                        disabled={isSaving}
                        className="min-w-[180px]"
                    />
                </div>
            </div>
        </div>,
        document.body,
    );
}

function SectionTitle({ text }) {
    return (
        <div className="font-heading text-[16px] font-semibold leading-6 text-slate-900">
            {text}
        </div>
    );
}

function ReadOnlyField({ label, value }) {
    return (
        <div className="w-full">
            <div className="mb-1 text-[12px] font-medium leading-5 text-slate-500">
                {label}
            </div>
            <div className="flex min-h-10 w-full items-center rounded border border-slate-300 bg-slate-100 px-3 py-2 text-[14px] font-medium leading-5 text-slate-700">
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
