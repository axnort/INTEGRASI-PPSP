import { BookOpen, X } from "lucide-react";
import { useState } from "react";
import { showPerpustakaanAlert } from "../../../../utils/perpustakaan/sweetalert.js";

import ActionButton from "../../ui/ActionButton.jsx";
import IconButton from "../../ui/IconButton.jsx";
import FormSelect from "../../../ui/FormSelect.jsx";
import PeminjamanStepIndicator from "../peminjaman/PeminjamanStepIndicator.jsx";
import { savePengembalian } from "../../../../api/perpustakaan/pengembalian-api.js";
import { formatVisitDate } from "../../../../utils/perpustakaan/presensi/presensi.js";
import { getRingkasanAnggota } from "../../../../utils/perpustakaan/peminjaman/anggotaUtils.js";
import { formatDateTimeForPayload } from "../../../../utils/perpustakaan/peminjaman/peminjaman.js";

export default function StepKetiga({
    isOpen,
    anggota,
    loans = [],
    onClose,
    onBack,
    onSuccess,
}) {
    const [isSaving, setIsSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [returnForms, setReturnForms] = useState(() => createReturnForms(loans));

    if (!isOpen) return null;

    const ringkasanAnggota = getRingkasanAnggota(anggota);
    const tanggalKembali = new Date();
    const ringkasanPeminjaman = getRingkasanPeminjaman(loans);

    const updateReturnForm = (loan, field, value) => {
        setErrorMessage("");
        setReturnForms((current) => {
            const key = String(loan.idPeminjaman);
            const form = getLoanForm(current, loan);
            const nextForm = { ...form, [field]: value };
            const isLate = isLateReturn(loan, tanggalKembali);

            if (field === "kondisi") {
                if (value === "Baik") {
                    nextForm.metode = "none";
                    nextForm.denda = isLate ? String(Number(form.denda || 0) > 0 ? form.denda : 0) : "0";
                } else {
                    nextForm.metode = form.metode === "none" ? "denda" : form.metode;
                    nextForm.denda = nextForm.metode === "denda"
                        ? String(Number(form.denda || 0) > 0 ? form.denda : defaultFine(value))
                        : "0";
                }
            }

            if (field === "metode") {
                nextForm.denda = value === "denda" || isLate
                    ? String(value === "denda" ? defaultFine(form.kondisi) : Number(form.denda || 0))
                    : "0";
            }

            return {
                ...current,
                [key]: nextForm,
            };
        });
    };

    const handleKonfirmasi = async () => {
        if (isSaving) return;

        for (const loan of loans) {
            const form = getLoanForm(returnForms, loan);
            const needsResolution = form.kondisi === "Rusak" || form.kondisi === "Hilang";
            const canInputFine = canInputFineForReturn(loan, form, tanggalKembali);

            if (needsResolution && form.metode === "none") {
                setErrorMessage(`Pilih penyelesaian untuk ${loan.judulBuku || "koleksi"} copy ${loan.idCopy || "-"}.`);
                return;
            }

            if (canInputFine) {
                const fine = Number(form.denda);

                if (form.denda === "" || !Number.isFinite(fine) || fine < 0) {
                    setErrorMessage(`Nominal denda untuk ${loan.judulBuku || "koleksi"} tidak valid.`);
                    return;
                }
            }

            if (form.keterangan.length > 255) {
                setErrorMessage(`Keterangan untuk ${loan.judulBuku || "koleksi"} maksimal 255 karakter.`);
                return;
            }
        }

        const result = await showPerpustakaanAlert({
            title: "Simpan pengembalian?",
            text: `Pastikan data ${loans.length} koleksi dan form pengembalian sudah benar.`,
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Ya, simpan",
            cancelButtonText: "Batal",
            confirmButtonColor: "#2563eb",
            cancelButtonColor: "#6b7280",
        });

        if (!result.isConfirmed) return;

        try {
            setIsSaving(true);

            const savedReturns = [];

            for (const loan of loans) {
                const form = getLoanForm(returnForms, loan);
                const canInputFine = canInputFineForReturn(loan, form, tanggalKembali);
                const defaultNote = getReturnStatus(loan, tanggalKembali) === "Terlambat"
                    ? "Dikembalikan terlambat"
                    : "Dikembalikan tepat waktu";

                const response = await savePengembalian(loan.idPeminjaman, {
                    STATUS_PENGEMBALIAN: "Tidak Aktif",
                    STATUS_PEMINJAMAN: getReturnStatus(loan, tanggalKembali),
                    TGL_KEMBALI: formatDateTimeForPayload(tanggalKembali),
                    TGL_HARUS_KEMBALI: loan.dueDate,
                    KONDISI_BUKU: form.kondisi,
                    METODE_PENYELESAIAN: form.kondisi === "Baik" ? "none" : form.metode,
                    DENDA_PEMINJAMAN: canInputFine ? Number(form.denda || 0) : 0,
                    KETERANGAN_PEMINJAMAN: form.keterangan.trim() || defaultNote,
                });

                savedReturns.push(response.data);
            }

            await showPerpustakaanAlert({
                icon: "success",
                title: "Berhasil",
                text: `${savedReturns.length} data pengembalian berhasil disimpan.`,
                confirmButtonColor: "#2563eb",
            });

            onSuccess?.({
                anggota,
                loans,
                savedReturns,
            });
        } catch (error) {
            await showPerpustakaanAlert({
                icon: "error",
                title: "Gagal menyimpan",
                text: error.message || "Terjadi kesalahan saat menyimpan pengembalian.",
                confirmButtonColor: "#2563eb",
            });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[rgba(15,23,42,0.45)] px-3 py-4 backdrop-blur-[1px] sm:px-4 sm:py-8">
            <style>{sweetAlertLayerStyle}</style>
            <div className="flex max-h-[calc(100vh-32px)] w-full max-w-[760px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_4px_8px_rgba(0,0,0,0.15)]">
                <div className="flex items-center justify-between border-b border-slate-200 bg-[#265F9C] px-4 py-3 sm:px-6">
                    <div className="min-w-0 pr-2">
                        <div className="!font-heading !text-[16px] !font-semibold !leading-6 !tracking-normal text-white sm:!text-[18px]">
                            Scan Pengembalian
                        </div>
                        <p className="!mb-0 !mt-1 !text-[11px] !leading-4 text-white/75 sm:!text-[13px] sm:!leading-5">
                            Periksa kembali data sebelum disimpan
                        </p>
                    </div>

                    <IconButton
                        icon={X}
                        onClick={onClose}
                        className="text-white hover:bg-white/15 hover:text-white focus:ring-white/40"
                    />
                </div>

                <PeminjamanStepIndicator currentStep={3} />

                <div className="px-3 sm:px-6">
                    <div className="mb-3 flex items-center gap-2">
                        <BookOpen size={20} className="text-[#265F9C]" />
                        <div className="!font-heading !text-[15px] !font-semibold !leading-5 !tracking-normal text-slate-900 sm:!text-[16px]">
                            Konfirmasi Pengembalian
                        </div>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto px-3 pb-4 sm:px-6 sm:pb-5">
                    <div className="rounded border border-slate-200 bg-white p-3 sm:p-4">
                        <div className="mb-3 text-[14px] font-semibold text-slate-900 sm:mb-4 sm:text-[15px]">
                            Data Peminjam
                        </div>

                        <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
                            <Info label="Nama" value={ringkasanAnggota.namaPeminjam} />
                            <Info label={ringkasanAnggota.identitasLabel} value={ringkasanAnggota.identitasPeminjam} />
                            <Info label="Peminjam" value={ringkasanAnggota.rolePeminjam} />
                            <Info label="ID Anggota" value={ringkasanAnggota.idAnggota} />
                        </div>
                    </div>

                    <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3 sm:p-4">
                        <div className="mb-3 text-[14px] font-semibold text-slate-900 sm:mb-4 sm:text-[15px]">
                            Ringkasan Peminjaman
                        </div>

                        <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
                            <Info label="Tanggal Pinjam" value={ringkasanPeminjaman.borrowDate} />
                            <Info label="Jatuh Tempo" value={ringkasanPeminjaman.dueDate} />
                            <Info label="Jumlah Koleksi" value={loans.length} />
                            <Info label="Status Peminjaman" value={ringkasanPeminjaman.status} />
                        </div>
                    </div>

                    <div className="mt-3 space-y-3">
                        {loans.map((loan, index) => {
                            const form = getLoanForm(returnForms, loan);
                            const needsResolution = form.kondisi === "Rusak" || form.kondisi === "Hilang";
                            const needsFineForResolution = needsResolution && form.metode === "denda";
                            const canInputFine = canInputFineForReturn(loan, form, tanggalKembali);

                            return (
                                <section
                                    key={loan.idPeminjaman}
                                    className="rounded-lg border border-slate-200 bg-white p-3 sm:p-4"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
                                        <div>
                                            <p className="text-[12px] font-semibold uppercase tracking-wide text-[#265F9C]">
                                                Pengembalian {index + 1}
                                            </p>
                                            <p className="!mb-0 mt-1 text-[14px] font-semibold leading-5 text-slate-900 sm:text-[15px]">
                                                {loan.judulBuku || "-"}
                                            </p>
                                            <div className="mt-1 space-y-0.5 text-[11px] leading-4 text-slate-500 sm:text-[12px] sm:leading-5">
                                                <p className="!mb-0">
                                                    Jatuh Tempo: {formatVisitDate(loan.dueDate)}
                                                </p>
                                                <p className="!mb-0">
                                                    Status: {getReturnStatus(loan, tanggalKembali)}
                                                </p>
                                            </div>
                                        </div>
                                        <span className="rounded-full bg-blue-50 px-3 py-1 text-[12px] font-semibold text-[#265F9C]">
                                            Copy {loan.idCopy || "-"}
                                        </span>
                                    </div>

                                    <div className="mt-4">
                                        <div className="mb-3 text-[14px] font-semibold text-slate-900 sm:text-[15px]">
                                            Form Pengembalian
                                        </div>

                                        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
                                            <label className="block">
                                                <FieldLabel required>Kondisi Buku</FieldLabel>
                                                <FormSelect
                                                    value={form.kondisi}
                                                    onChange={(event) => updateReturnForm(loan, "kondisi", event.target.value)}
                                                    options={[
                                                        { value: "Baik", label: "Baik" },
                                                        { value: "Rusak", label: "Rusak" },
                                                        { value: "Hilang", label: "Hilang" },
                                                    ]}
                                                    wrapperClassName=""
                                                    className={controlClass}
                                                />
                                            </label>

                                            <label className="block">
                                                <FieldLabel required={needsResolution}>Penyelesaian</FieldLabel>
                                                <FormSelect
                                                    value={form.metode}
                                                    onChange={(event) => updateReturnForm(loan, "metode", event.target.value)}
                                                    disabled={!needsResolution}
                                                    options={[
                                                        {
                                                            value: "none",
                                                            label: needsResolution ? "Pilih penyelesaian" : "Tidak ada",
                                                        },
                                                        { value: "denda", label: "Denda" },
                                                        { value: "ganti_buku", label: "Ganti Buku Baru" },
                                                    ]}
                                                    wrapperClassName=""
                                                    className={`${controlClass} ${disabledControlClass}`}
                                                />
                                            </label>

                                            <label className="block sm:col-span-2">
                                                <FieldLabel required={needsFineForResolution}>Nominal Denda (Rp)</FieldLabel>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    value={canInputFine ? form.denda : "0"}
                                                    onChange={(event) => updateReturnForm(loan, "denda", event.target.value)}
                                                    disabled={!canInputFine}
                                                    className={`${controlClass} ${disabledControlClass}`}
                                                    placeholder="0"
                                                />
                                            </label>

                                            <label className="block sm:col-span-2">
                                                <FieldLabel>Keterangan</FieldLabel>
                                                <textarea
                                                    rows={3}
                                                    maxLength={255}
                                                    value={form.keterangan}
                                                    onChange={(event) => updateReturnForm(loan, "keterangan", event.target.value)}
                                                    placeholder="Tambahkan catatan pengembalian (opsional)..."
                                                    className="block min-h-[88px] w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-[14px] leading-5 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20"
                                                />
                                                <span className="mt-1 block text-right text-[11px] text-slate-400">
                                                    {form.keterangan.length}/255
                                                </span>
                                            </label>
                                        </div>
                                    </div>
                                </section>
                            );
                        })}
                    </div>

                    {errorMessage && (
                        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[13px] font-medium text-red-700">
                            {errorMessage}
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:flex sm:justify-end sm:gap-4 sm:px-6">
                    <ActionButton
                        text="Kembali"
                        color="gray"
                        onClick={onBack}
                        className="!h-8 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!h-10 sm:!w-auto sm:min-w-[92px] sm:!text-[14px]"
                    />
                    <ActionButton
                        text={isSaving ? "Menyimpan..." : "Simpan Pengembalian"}
                        color="blue"
                        onClick={handleKonfirmasi}
                        disabled={isSaving || loans.length === 0}
                        className="!h-8 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!h-10 sm:!w-auto sm:min-w-[180px] sm:!text-[14px]"
                    />
                </div>
            </div>
        </div>
    );
}

function Info({ label, value }) {
    return (
        <div>
            <p className="mb-0.5 text-[12px] font-medium text-slate-500">
                {label}
            </p>
            <p className="text-[14px] font-semibold text-slate-800">
                {value || "-"}
            </p>
        </div>
    );
}

function FieldLabel({ children, required = false }) {
    return (
        <span className="mb-1.5 block text-[13px] font-semibold text-slate-700">
            {children}
            {required && <span className="ml-1 text-red-500">*</span>}
        </span>
    );
}

function createReturnForms(loans) {
    return loans.reduce((forms, loan) => {
        forms[String(loan.idPeminjaman)] = {
            kondisi: "Baik",
            metode: "none",
            denda: "0",
            keterangan: "",
        };
        return forms;
    }, {});
}

function getLoanForm(forms, loan) {
    return forms[String(loan.idPeminjaman)] ?? {
        kondisi: "Baik",
        metode: "none",
        denda: "0",
        keterangan: "",
    };
}

function defaultFine(condition) {
    return condition === "Hilang" ? 10000 : 5000;
}

function getReturnStatus(loan, tanggalKembali) {
    return new Date(tanggalKembali) > new Date(loan.dueDate) ? "Terlambat" : "Dikembalikan";
}

function isLateReturn(loan, tanggalKembali) {
    return getReturnStatus(loan, tanggalKembali) === "Terlambat";
}

function canInputFineForReturn(loan, form, tanggalKembali) {
    const needsFineForResolution =
        (form.kondisi === "Rusak" || form.kondisi === "Hilang") && form.metode === "denda";

    return needsFineForResolution || isLateReturn(loan, tanggalKembali);
}

function getRingkasanPeminjaman(loans) {
    return {
        borrowDate: getUniqueSummary(loans.map((loan) => formatVisitDate(loan.borrowDate))),
        dueDate: getUniqueSummary(loans.map((loan) => formatVisitDate(loan.dueDate))),
        status: getUniqueSummary(loans.map((loan) => loan.rawStatus || loan.statusLabel || "Dipinjam")),
    };
}

function getUniqueSummary(values) {
    const uniqueValues = [
        ...new Set(
            values
                .map((value) => String(value || "").trim())
                .filter((value) => value && value !== "-"),
        ),
    ];

    if (uniqueValues.length === 0) {
        return "-";
    }

    return uniqueValues.length === 1 ? uniqueValues[0] : "Beragam";
}

const controlClass = "h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-[14px] text-slate-900 outline-none transition focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20";
const disabledControlClass = "disabled:!border-slate-200 disabled:!bg-slate-100 disabled:!text-slate-500 disabled:!opacity-100";

const sweetAlertLayerStyle = `
  .swal2-container {
    z-index: 10000 !important;
  }
`;
