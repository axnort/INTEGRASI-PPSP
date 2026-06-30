import { Search, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import BarcodeScannerModal from "../../BarcodeScannerModal.jsx";
import ActionButton from "../../ui/ActionButton.jsx";
import IconButton from "../../ui/IconButton.jsx";
import PeminjamanStepIndicator from "./PeminjamanStepIndicator.jsx";

import {
  searchByCopyId,
  searchKoleksi,
} from "../../../../api/perpustakaan/peminjaman-api.js";
import { stopCamera } from "../../../../utils/quagga2Scanner.js";

const MAKSIMAL_COPY_DIPILIH = 3;

function getJenisKoleksiLabel(jenisKoleksi) {
  return jenisKoleksi === "laporan" ? "Laporan PKL" : "Buku";
}

function getJudulCopy(copy) {
  return (
    copy.mst_koleksi_buku?.JUDUL_KOLEKSI ||
    copy.mst_koleksi_laporan?.pkl_siswa?.JUDUL_LAPORAN_PKL ||
    "-"
  );
}

function getRakCopy(copy) {
  return copy.mst_koleksi_buku?.NO_RAK_BUKU || "Laporan PKL";
}

function formatCopyDariHasilCari(item) {
  const isLaporan = item.collection_type === "laporan";

  return {
    ID_CP_KOLEKSI: item.copy_id,
    STATUS_BUKU: item.status,
    ISBN: item.isbn || null,
    mst_koleksi_buku: isLaporan
      ? null
      : {
          ISBN: item.isbn,
          JUDUL_KOLEKSI: item.title,
          PENGARANG: item.author,
          PENERBIT: item.publisher,
          TAHUN: item.year,
          NO_RAK_BUKU: item.rack,
        },
    mst_koleksi_laporan: isLaporan
      ? {
          ID_MST_LAPORAN: item.report_id,
          ID_PKL_SISWA: item.pkl_student_id,
          pkl_siswa: {
            ID_PKL_SISWA: item.pkl_student_id,
            JUDUL_LAPORAN_PKL: item.title,
          },
        }
      : null,
    activeBooking: item.active_booking || item.activeBooking || null,
    canBorrow: item.can_borrow ?? item.canBorrow ?? true,
    borrowStatusLabel: item.borrow_status_label || item.borrowStatusLabel || item.status,
  };
}

function getAnggotaIdSiswa(anggota) {
  return String(anggota?.ID_SISWA_TETAP || anggota?.id_siswa_tetap || "").trim();
}

function getUnavailableBorrowMessage(copy) {
  const copyId = copy?.ID_CP_KOLEKSI || "-";
  const status = String(copy?.STATUS_BUKU || copy?.borrowStatusLabel || "")
    .trim()
    .toLowerCase();

  if (["dibooking", "booked", "booking"].includes(status)) {
    return `Copy koleksi ${copyId} sedang dibooking dan tidak bisa dipinjam lewat scan peminjaman.`;
  }

  if (status === "dipinjam") {
    return `Copy koleksi ${copyId} sedang dipinjam.`;
  }

  if (status === "rusak") {
    return `Copy koleksi ${copyId} berstatus rusak dan tidak bisa dipinjam.`;
  }

  if (status === "hilang") {
    return `Copy koleksi ${copyId} berstatus hilang dan tidak bisa dipinjam.`;
  }

  return `Copy koleksi ${copyId} tidak tersedia untuk peminjaman.`;
}

function HasilCariKoleksi({
  koleksiList,
  copyTerpilih,
  onPilihCopy,
  onHapusCopy,
}) {
  if (koleksiList.length === 0) {
    return null;
  }

  return (
    <div className="w-full overflow-hidden rounded-lg border border-blue-100 bg-white">
      {koleksiList.map((item) => {
        const copy = formatCopyDariHasilCari(item);
        const isSelected = copyTerpilih.some(
          (selectedCopy) =>
            String(selectedCopy.ID_CP_KOLEKSI) === String(copy.ID_CP_KOLEKSI)
        );
        const isDisabled =
          copyTerpilih.length >= MAKSIMAL_COPY_DIPILIH && !isSelected;
        const statusLabel = isSelected
          ? "Dipilih"
          : item.borrow_status_label || item.status;

        return (
          <button
            key={copy.ID_CP_KOLEKSI}
            disabled={isDisabled}
            onClick={() => {
              if (isDisabled) {
                return;
              }

              if (isSelected) {
                onHapusCopy(copy.ID_CP_KOLEKSI);
                return;
              }

              onPilihCopy(copy);
            }}
            className={`
              flex min-h-[72px] w-full items-start justify-between gap-2.5
              border-b border-slate-100 px-3 py-2.5 text-left last:border-b-0 sm:min-h-[76px] sm:items-center sm:gap-4 sm:px-4 sm:py-3
              ${isSelected ? "bg-slate-100" : "bg-white hover:bg-blue-50/50"}
              ${isDisabled ? "cursor-not-allowed opacity-50" : ""}
            `}
          >
            <div className="flex min-w-0 flex-1 flex-col justify-center">
              <div className="truncate text-[14px] font-semibold leading-5 text-slate-900 sm:text-[15px]">
                {item.title}
              </div>

              <p className="!mb-0 mt-1 line-clamp-2 text-[11px] leading-4 text-slate-500 sm:truncate sm:text-[13px] sm:leading-5">
                {getJenisKoleksiLabel(item.collection_type)} <span>-</span>{" "}
                Kode Copy: {item.copy_id} <span>-</span> Rak: {item.rack || "-"}
              </p>
            </div>

            <span
              className={`
                w-fit shrink-0 rounded-full px-2.5 py-1.5 text-[11px] font-semibold leading-none sm:px-3 sm:text-[12px]
                ${isSelected ? "bg-slate-800 text-white" : "border border-blue-200 bg-blue-100 text-[#265F9C]"}
              `}
            >
              {statusLabel}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function CopyTerpilihList({ copyTerpilih, onHapusCopy }) {
  if (copyTerpilih.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2 rounded border border-slate-200 bg-white p-3">
      <div className="text-[14px] font-semibold text-slate-800">
        Koleksi yang Dipilih
      </div>

      <div className="space-y-2">
        {copyTerpilih.map((copy) => (
          <div
            key={copy.ID_CP_KOLEKSI}
            className="flex items-start justify-between gap-3 rounded border border-slate-200 bg-slate-50 px-3 py-2.5"
          >
            <div className="min-w-0">
              <div className="truncate text-[14px] font-semibold text-slate-900">
                {getJudulCopy(copy)}
              </div>

              <p className="!mb-0 mt-0.5 line-clamp-2 text-[11px] text-[#265F9C] sm:truncate sm:whitespace-nowrap sm:text-[12px]">
                Kode Copy : {copy.ID_CP_KOLEKSI || "-"} <span>,</span> Rak :{" "}
                {getRakCopy(copy)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onHapusCopy(copy.ID_CP_KOLEKSI)}
              className="shrink-0 rounded p-1.5 text-slate-400 hover:bg-slate-200 hover:text-red-600"
              aria-label="Hapus koleksi yang dipilih"
            >
              <Trash2 size={18} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function StepKedua({
  isOpen,
  anggota,
  onClose,
  onNext,
  onBack,
}) {
  const [scanStatus, setScanStatus] = useState("Sedang mendeteksi barcode...");
  const [scanStatusType, setScanStatusType] = useState("idle");
  const [statusCariKoleksi, setStatusCariKoleksi] = useState("");
  const [selectedLimitMessage, setSelectedLimitMessage] = useState("");
  const [kataKunciKoleksi, setKataKunciKoleksi] = useState("");
  const [koleksiList, setKoleksiList] = useState([]);
  const [copyTerpilih, setCopyTerpilih] = useState([]);
  const isSubmittingRef = useRef(false);
  const scanCandidateRef = useRef({ value: "", count: 0 });

  useEffect(() => {
    const kataKunci = kataKunciKoleksi.trim();

    if (!kataKunci) {
      return;
    }

    const delay = setTimeout(async () => {
      try {
        setStatusCariKoleksi("Mencari koleksi...");

        const result = await searchKoleksi(kataKunci, {
          id_siswa_tetap: getAnggotaIdSiswa(anggota) || undefined,
        });
        const data = (result.data || []).filter((item) => item.can_borrow !== false);

        setKoleksiList(data);
        setStatusCariKoleksi(data.length ? "" : "Koleksi tidak ditemukan");
      } catch (error) {
        setKoleksiList([]);
        setStatusCariKoleksi(error.message || "Gagal mencari koleksi");
      }
    }, 400);

    return () => clearTimeout(delay);
  }, [anggota, kataKunciKoleksi]);

  if (!isOpen) return null;

  const handlePilihCopy = (copy) => {
    setCopyTerpilih((currentCopies) => {
      const alreadySelected = currentCopies.some(
        (currentCopy) =>
          String(currentCopy.ID_CP_KOLEKSI) === String(copy.ID_CP_KOLEKSI)
      );

      if (alreadySelected) {
        return currentCopies;
      }

      if (currentCopies.length >= MAKSIMAL_COPY_DIPILIH) {
        setSelectedLimitMessage(
          `Maksimal ${MAKSIMAL_COPY_DIPILIH} koleksi yang bisa dipilih.`
        );
        return currentCopies;
      }

      setSelectedLimitMessage("");
      return [...currentCopies, copy];
    });
  };

  const handleHapusCopy = (copyId) => {
    setCopyTerpilih((currentCopies) =>
      currentCopies.filter(
        (copy) => String(copy.ID_CP_KOLEKSI) !== String(copyId)
      )
    );
    setSelectedLimitMessage("");
  };

  const handleClose = () => {
    isSubmittingRef.current = false;
    scanCandidateRef.current = { value: "", count: 0 };
    stopCamera();
    onClose();
    setStatusCariKoleksi("");
    setSelectedLimitMessage("");
    setKataKunciKoleksi("");
    setKoleksiList([]);
    setCopyTerpilih([]);
    setScanStatus("Sedang mendeteksi barcode...");
    setScanStatusType("idle");
  };

  const handleCariCopyBuku = async (barcode) => {
    const kodeCopy = barcode?.trim();

    if (!kodeCopy) {
      setScanStatus("ID copy belum terdeteksi.");
      setScanStatusType("error");
      return;
    }

    try {
      setScanStatus("Mencari data koleksi...");
      setScanStatusType("loading");

      const result = await searchByCopyId(kodeCopy, {
        id_siswa_tetap: getAnggotaIdSiswa(anggota) || undefined,
      });
      const copy = result.data;

      if (copy.can_borrow === false) {
        setScanStatus(getUnavailableBorrowMessage(copy));
        setScanStatusType("error");
        return;
      }

      handlePilihCopy(copy);
      setScanStatus(
        `Koleksi ${getJudulCopy(copy)} dengan ID copy ${copy.ID_CP_KOLEKSI}`
      );
      setScanStatusType("success");
    } catch (error) {
      setScanStatus(error.message || "Data koleksi tidak ditemukan");
      setScanStatusType("error");
    }
  };

  const getScanStatusClass = () => {
    if (scanStatusType === "success") return "text-green-600";
    if (scanStatusType === "error") return "text-red-600";

    return "text-gray-600";
  };

  return (
    <div
      className="
        fixed inset-0 z-[9999]
        flex items-center justify-center
        bg-[rgba(15,23,42,0.45)]
        px-3 py-4 sm:px-4 sm:py-8
        backdrop-blur-[1px]
      "
    >
      <div
        className="
          flex max-h-[92vh] w-full max-w-[680px] flex-col
          overflow-hidden rounded-lg bg-white
          shadow-[0_4px_8px_rgba(0,0,0,0.15)]
        "
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-[#265F9C] px-4 py-3 sm:px-6">
          <div className="min-w-0 pr-2">
            <div className="!font-heading !text-[16px] !font-semibold !leading-6 !tracking-normal text-white sm:!text-[18px]">
              Tambah Peminjaman Baru
            </div>

            <p className="!mb-0 !mt-1 !text-[11px] !leading-4 text-white/75 sm:!text-[13px] sm:!leading-5">
              Scan barcode kode buku atau laporan PKL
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
          <div className="px-4 pb-2 sm:px-6">
            <BarcodeScannerModal
              text="Scan Barcode Kode Koleksi"
              onDetected={async (barcode) => {
                if (isSubmittingRef.current) {
                  return;
                }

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
                  setScanStatus(`Barcode terdeteksi: ${detectedCode}. Tahan sebentar...`);
                  setScanStatusType("loading");
                  return;
                }

                isSubmittingRef.current = true;

                try {
                  await handleCariCopyBuku(detectedCode);
                } finally {
                  window.setTimeout(() => {
                    isSubmittingRef.current = false;
                    scanCandidateRef.current = { value: "", count: 0 };
                  }, 900);
                }
              }}
            />

            <p className={`!mb-0 mt-3 text-[12px] leading-5 sm:text-[14px] ${getScanStatusClass()}`}>
              {scanStatus}
            </p>
          </div>

          <div className="space-y-3 px-3 pb-4 pt-2 sm:px-6 sm:pb-5">
            <div className="space-y-3 rounded-lg border border-blue-100 bg-blue-50/35 p-3 sm:space-y-4 sm:p-4">
              <div className="!font-heading !text-[14px] !font-semibold !leading-5 !tracking-normal text-slate-900 sm:!text-[16px] sm:!leading-6">
                Cari Koleksi
              </div>

              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="text"
                  placeholder="Cari judul buku / laporan / ISBN"
                  value={kataKunciKoleksi}
                  onChange={(event) => {
                    const nextKataKunci = event.target.value;

                    setKataKunciKoleksi(nextKataKunci);
                    setSelectedLimitMessage("");

                    if (!nextKataKunci.trim()) {
                      setKoleksiList([]);
                      setStatusCariKoleksi("");
                    }
                  }}
                  className="
                    w-full
                    h-11 rounded-lg border border-blue-100 bg-white
                    py-2 pl-10 pr-3 font-roboto text-[13px] text-slate-900 shadow-sm sm:h-12 sm:text-[14px]
                    outline-none transition placeholder:text-[#98A2B3]
                    focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/25
                  "
                />
              </div>

              <HasilCariKoleksi
                koleksiList={koleksiList}
                copyTerpilih={copyTerpilih}
                onPilihCopy={handlePilihCopy}
                onHapusCopy={handleHapusCopy}
              />

              {statusCariKoleksi && (
                <p className="!mb-0 text-[12px] text-slate-500 sm:text-[14px]">{statusCariKoleksi}</p>
              )}
            </div>

            <CopyTerpilihList
              copyTerpilih={copyTerpilih}
              onHapusCopy={handleHapusCopy}
            />

            {selectedLimitMessage && (
              <p className="!mb-0 text-[12px] text-red-600 sm:text-[14px]">{selectedLimitMessage}</p>
            )}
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
            onClick={() => onNext(copyTerpilih)}
            disabled={copyTerpilih.length === 0}
            className="!h-8 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!h-10 sm:!w-auto sm:min-w-[112px] sm:!text-[14px]"
          />
        </div>
      </div>
    </div>
  );
}
