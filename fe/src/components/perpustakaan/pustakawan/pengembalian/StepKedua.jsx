import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import BarcodeScannerModal from "../../BarcodeScannerModal.jsx";
import ActionButton from "../../ui/ActionButton.jsx";
import IconButton from "../../ui/IconButton.jsx";
import PeminjamanStepIndicator from "../peminjaman/PeminjamanStepIndicator.jsx";
import { searchByCopyId } from "../../../../api/perpustakaan/peminjaman-api.js";
import { formatVisitDate } from "../../../../utils/perpustakaan/presensi/presensi.js";
import { stopCamera } from "../../../../utils/quagga2Scanner.js";

function getUnavailableReturnMessage(copy, copyId) {
    const status = String(copy?.STATUS_BUKU || copy?.borrow_status_label || "")
        .trim()
        .toLowerCase();

    if (["dibooking", "booked", "booking"].includes(status)) {
        return `ID copy ${copyId} sedang dibooking, bukan peminjaman aktif anggota ini.`;
    }

    if (status === "dipinjam") {
        return `ID copy ${copyId} sedang dipinjam, tetapi bukan oleh anggota ini.`;
    }

    if (status === "rusak") {
        return `ID copy ${copyId} berstatus rusak dan tidak ada di peminjaman aktif anggota ini.`;
    }

    if (status === "hilang") {
        return `ID copy ${copyId} berstatus hilang dan tidak ada di peminjaman aktif anggota ini.`;
    }

    return `ID copy ${copyId} tidak ada di peminjaman aktif anggota ini.`;
}

export default function StepKedua({
    isOpen,
    loans = [],
    onClose,
    onNext,
    onBack,
}) {
    const [scanStatus, setScanStatus] = useState("Sedang mendeteksi barcode...");
    const [scanStatusType, setScanStatusType] = useState("idle");
    const [copyId, setCopyId] = useState("");
    const [selectedLoans, setSelectedLoans] = useState([]);
    const isSubmittingRef = useRef(false);
    const scanCandidateRef = useRef({ value: "", count: 0 });

    useEffect(() => {
        if (!isOpen) return undefined;

        const resetTimer = window.setTimeout(() => {
            isSubmittingRef.current = false;
            scanCandidateRef.current = { value: "", count: 0 };
            setScanStatus("Sedang mendeteksi barcode...");
            setScanStatusType("idle");
            setCopyId("");
            setSelectedLoans([]);
        }, 0);

        return () => window.clearTimeout(resetTimer);
    }, [isOpen]);

    if (!isOpen) return null;

    const handleClose = () => {
        isSubmittingRef.current = false;
        scanCandidateRef.current = { value: "", count: 0 };
        stopCamera();
        onClose();
    };

    const toggleLoan = (loan) => {
        setSelectedLoans((currentLoans) => {
            const exists = currentLoans.some((item) => String(item.idPeminjaman) === String(loan.idPeminjaman));
            return exists
                ? currentLoans.filter((item) => String(item.idPeminjaman) !== String(loan.idPeminjaman))
                : [...currentLoans, loan];
        });
    };

    const handleCariCopy = async (barcode = null) => {
        const finalCopyId = barcode || copyId.trim();

        if (!finalCopyId) {
            setScanStatus("ID copy belum diisi.");
            setScanStatusType("error");
            return;
        }

        const loan = loans.find((item) => String(item.idCopy) === String(finalCopyId));

        if (!loan) {
            try {
                const result = await searchByCopyId(finalCopyId);
                setScanStatus(getUnavailableReturnMessage(result.data, finalCopyId));
            } catch {
                setScanStatus(`ID copy ${finalCopyId} tidak ada di peminjaman aktif anggota ini.`);
            }
            setScanStatusType("error");
            return;
        }

        setSelectedLoans((currentLoans) => {
            const exists = currentLoans.some((item) => String(item.idPeminjaman) === String(loan.idPeminjaman));
            return exists ? currentLoans : [...currentLoans, loan];
        });
        setScanStatus(`${loan.judulBuku || "Koleksi"} dipilih untuk dikembalikan.`);
        setScanStatusType("success");
    };

    const getScanStatusClass = () => {
        if (scanStatusType === "success") return "text-emerald-700";
        if (scanStatusType === "error") return "text-red-600";
        return "text-slate-500";
    };

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[rgba(15,23,42,0.45)] px-3 py-4 backdrop-blur-[1px] sm:px-4 sm:py-8">
            <div className="flex max-h-[calc(100vh-32px)] w-full max-w-[680px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_4px_8px_rgba(0,0,0,0.15)]">
                <div className="flex items-center justify-between border-b border-slate-200 bg-[#265F9C] px-4 py-3 sm:px-6">
                    <div className="min-w-0 pr-2">
                        <div className="!font-heading !text-[16px] !font-semibold !leading-6 !tracking-normal text-white sm:!text-[18px]">
                            Scan Pengembalian
                        </div>
                        <p className="!mb-0 !mt-1 !text-[11px] !leading-4 text-white/75 sm:!text-[13px] sm:!leading-5">
                            Pilih koleksi aktif yang akan dikembalikan
                        </p>
                    </div>

                    <IconButton
                        icon={X}
                        onClick={handleClose}
                        className="text-white hover:bg-white/15 hover:text-white focus:ring-white/40"
                    />
                </div>

                <PeminjamanStepIndicator currentStep={2} />

                <div className="flex-1 overflow-y-auto">
                    <div className="px-3 pb-2 sm:px-6">
                        <BarcodeScannerModal
                            text="Scan Barcode ID Copy"
                            onDetected={(barcode) => {
                                if (isSubmittingRef.current) return;

                                const detectedCode = barcode?.trim();

                                if (!detectedCode || !/^\d+$/.test(detectedCode)) {
                                    return;
                                }

                                if (scanCandidateRef.current.value === detectedCode) {
                                    scanCandidateRef.current.count += 1;
                                } else {
                                    scanCandidateRef.current = { value: detectedCode, count: 1 };
                                }

                                if (scanCandidateRef.current.count < 2) {
                                    setCopyId(detectedCode);
                                    setScanStatus(`Barcode terdeteksi: ${detectedCode}. Tahan sebentar...`);
                                    setScanStatusType("idle");
                                    return;
                                }

                                isSubmittingRef.current = true;
                                setCopyId(detectedCode);
                                handleCariCopy(detectedCode).finally(() => {
                                    window.setTimeout(() => {
                                        isSubmittingRef.current = false;
                                        scanCandidateRef.current = { value: "", count: 0 };
                                    }, 900);
                                });

                            }}
                        />
                        <p className={`!mb-0 !mt-3 !text-[12px] !leading-5 sm:!text-[14px] ${getScanStatusClass()}`}>
                            {scanStatus}
                        </p>
                    </div>

                    <div className="space-y-3 px-3 pb-4 pt-2 sm:px-6 sm:pb-5">
                        <div className="rounded-lg border border-blue-100 bg-blue-50/35 p-3 sm:p-4">
                            <div className="!font-heading !text-[15px] !font-semibold !leading-5 !tracking-normal text-slate-900 sm:!text-[16px] sm:!leading-6">
                                Atau masukkan ID copy buku
                            </div>

                            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2.5">
                                <div className="relative flex-1">
                                    <Search
                                        size={18}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                    />
                                    <input
                                        type="text"
                                        placeholder="Contoh: 1001"
                                        value={copyId}
                                        onChange={(event) => setCopyId(event.target.value)}
                                        className="!h-[52px] !min-h-[52px] w-full rounded-[6px] border border-[#94A3B8] py-0 pl-10 pr-3 font-roboto text-[16px] font-medium text-slate-900 shadow-sm outline-none transition placeholder:text-[#98A2B3] focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20 sm:!h-[44px] sm:!min-h-[44px] sm:text-[14px]"
                                    />
                                </div>

                                <button
                                    type="button"
                                    onClick={() => handleCariCopy()}
                                    className="inline-flex !h-[52px] !min-h-[52px] w-full items-center justify-center rounded-[6px] bg-[#265F9C] px-6 text-[16px] font-semibold text-white transition hover:bg-[#1f4f83] sm:!h-[44px] sm:!min-h-[44px] sm:w-auto sm:min-w-[112px] sm:text-[14px]"
                                >
                                    Cari
                                </button>
                            </div>
                        </div>

                        <div className="rounded-lg border border-slate-200 bg-white p-3 sm:p-4">
                            <div className="text-[14px] font-semibold text-slate-900 sm:text-[15px]">
                                Daftar peminjaman aktif anggota
                            </div>
                            <div className="mt-3 space-y-2">
                                {loans.map((loan) => {
                                    const checked = selectedLoans.some((item) => String(item.idPeminjaman) === String(loan.idPeminjaman));

                                    return (
                                        <button
                                            key={loan.idPeminjaman}
                                            type="button"
                                            onClick={() => toggleLoan(loan)}
                                            className={`flex w-full items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left transition sm:items-center sm:gap-3 sm:py-3 ${
                                                checked
                                                    ? "border-blue-200 bg-blue-50"
                                                    : "border-slate-200 bg-white hover:bg-slate-50"
                                            }`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() => toggleLoan(loan)}
                                                onClick={(event) => event.stopPropagation()}
                                                className="h-4 w-4 accent-[#265F9C]"
                                            />
                                            <LoanSummary loan={loan} />
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:flex sm:justify-end sm:gap-4 sm:px-6">
                    <ActionButton
                        onClick={onBack}
                        text="Kembali"
                        color="gray"
                        className="!h-8 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!h-10 sm:!w-auto sm:min-w-[92px] sm:!text-[14px]"
                    />
                    <ActionButton
                        text="Lanjutkan"
                        color="blue"
                        onClick={() => onNext(selectedLoans)}
                        disabled={selectedLoans.length === 0}
                        className="!h-8 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!h-10 sm:!w-auto sm:min-w-[112px] sm:!text-[14px]"
                    />
                </div>
            </div>
        </div>
    );
}

function LoanSummary({ loan }) {
    return (
        <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-semibold text-slate-900 sm:text-[14px]">
                {loan.judulBuku || "-"}
            </div>
            <div className="mt-1 text-[11px] leading-4 text-slate-500 sm:text-[12px] sm:leading-5">
                Copy: {loan.idCopy || "-"} | Pinjam: {formatVisitDate(loan.borrowDate)} | Jatuh Tempo: {formatVisitDate(loan.dueDate)}
            </div>
        </div>
    );
}
