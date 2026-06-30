import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import BarcodeScannerModal from "../../BarcodeScannerModal.jsx";
import ActionButton from "../../ui/ActionButton.jsx";
import IconButton from "../../ui/IconButton.jsx";
import PeminjamanStepIndicator from "./PeminjamanStepIndicator.jsx";

import {
  searchKaryawanByNIP,
  searchSiswaByNISN,
} from "../../../../api/perpustakaan/peminjaman-api.js";
import { stopCamera } from "../../../../utils/quagga2Scanner.js";


export default function StepPertama({
  isOpen,
  onClose,
  onNext,
}) {

  const [scanStatus, setScanStatus] = useState("Sedang mendeteksi barcode...");
  const [statusCariNISN, setStatusCariNISN] = useState("");

  const [nomorAnggota, setNomorAnggota] = useState("");
  const isSubmittingRef = useRef(false);
  const [siswa, setSiswa] = useState(null);
  const [isFound, setIsFound] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const resetTimer = window.setTimeout(() => {
      isSubmittingRef.current = false;
      setNomorAnggota("");
      setSiswa(null);
      setIsFound(false);
      setStatusCariNISN("");
      setScanStatus("Sedang mendeteksi barcode...");
    }, 0);

    return () => window.clearTimeout(resetTimer);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClose = () => {
    isSubmittingRef.current = false;
    stopCamera();
    onClose();
    setSiswa(null);
    setIsFound(false);
    setStatusCariNISN("");
    setScanStatus("Sedang mendeteksi barcode...");
  };

const handleCariAnggota = async (barcode = null) => {
  const finalNomorAnggota = barcode || nomorAnggota.trim();

  if (!finalNomorAnggota) {
    setStatusCariNISN("Nomor anggota belum diisi.");
    return;
  }

  isSubmittingRef.current = true;
  setSiswa(null);
  setIsFound(false);

  try {
    setStatusCariNISN("Mencari data anggota...");

    const result = await searchSiswaByNISN(finalNomorAnggota);

    setSiswa(result.data);
    setIsFound(true);

    setStatusCariNISN(
      `Siswa ${result.data.NAMA_SISWA_TETAP} ditemukan`
    );
  } catch (error) {
    try {
      const result = await searchKaryawanByNIP(finalNomorAnggota);

      setSiswa(result.data);
      setIsFound(true);

      setStatusCariNISN(
        `Guru/Karyawan ${result.data.NAMA_KARYAWAN} ditemukan`
      );
    } catch (karyawanError) {
      setSiswa(null);
      setIsFound(false);

      setStatusCariNISN(
        karyawanError.message || error.message || "Data siswa/guru/karyawan tidak ditemukan"
      );
    }
  } finally {
    isSubmittingRef.current = false;
  }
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
          relative w-full max-w-[680px] max-h-[calc(100vh-32px)]
          overflow-hidden rounded-lg bg-white
          shadow-[0_4px_8px_rgba(0,0,0,0.15)]
        "
      >

        {/* HEADER */}
        <div
          className="
            flex items-center justify-between
            border-b border-slate-200 bg-[#265F9C]
            px-4 py-3 sm:px-6
          "
        >
          <div className="min-w-0 pr-2">
            <div className="!font-heading !text-[16px] !font-semibold !leading-6 !tracking-normal text-white sm:!text-[18px]">
              Tambah Peminjaman Baru
            </div>

            <p className="!mb-0 !mt-1 !text-[11px] !leading-4 text-white/75 sm:!text-[13px] sm:!leading-5">
              Scan barcode kartu anggota atau NIP guru
            </p>
          </div>

          <IconButton
            icon={X}
            onClick={handleClose}
            className="text-white hover:bg-white/15 hover:text-white focus:ring-white/40"
          />
        </div>

        <PeminjamanStepIndicator currentStep={1} />

        {/* SCANNER */}
        <div className="max-h-[calc(100vh-220px)] overflow-y-auto px-3 pb-2 sm:px-6">
        <BarcodeScannerModal
        text="Scan Barcode Kartu Anggota"

            onDetected={(barcode) => {
            if (isSubmittingRef.current) {
                return;
            }
            

            setScanStatus(`Barcode terdeteksi: ${barcode}`);

            setNomorAnggota(barcode);

            handleCariAnggota(barcode);
            }}
        />

            <p className="!mb-0 !mt-3 !text-[12px] !leading-5 text-slate-500 sm:!text-[14px]">
            {scanStatus}
            </p>

        </div>

        {/* INPUT MANUAL */}
        <div className="px-3 pb-4 pt-2 sm:px-6 sm:pb-5">

            <div className="!font-heading !text-[15px] !font-semibold !leading-5 !tracking-normal text-slate-900 sm:!text-[16px] sm:!leading-6">
            Atau masukkan NISN siswa / NIP guru
          </div>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2.5">

            <input
              type="text"
              placeholder="Contoh: 0012345678"
              value={nomorAnggota}
              onChange={(e) => {
                isSubmittingRef.current = false;
                setNomorAnggota(e.target.value);
                setSiswa(null);
                setIsFound(false);
                setStatusCariNISN("");
              }}
              className="
                flex-1
                !h-[52px] !min-h-[52px] !w-full rounded-[6px] border border-[#94A3B8]
                px-4 font-roboto text-[16px] font-medium text-slate-900 shadow-sm
                outline-none transition placeholder:text-[#98A2B3]
                focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20
                sm:!h-[44px] sm:!min-h-[44px] sm:text-[14px]
              "
            />

            <button
              onClick={() => handleCariAnggota()}
              className="
                inline-flex !h-[52px] !min-h-[52px] w-full items-center justify-center
                rounded-[6px] bg-[#265F9C] px-6
                text-[16px] font-semibold text-white transition
                hover:bg-[#1f4f83] sm:!h-[44px] sm:!min-h-[44px] sm:w-auto sm:min-w-[112px] sm:text-[14px]
              "
            >
              Cari
            </button>

          </div>
            {statusCariNISN && (
<p className={`!mb-0 mt-2 text-[12px] sm:text-[14px] ${isFound ? "text-emerald-700" : "text-red-600"}`}>
  {statusCariNISN}
</p>
            )}
        </div>


        {/* FOOTER */}
        <div
          className="
            grid grid-cols-2 gap-2 sm:flex sm:justify-end sm:gap-4
            border-t border-slate-200 bg-slate-50
            px-4 py-3 sm:px-6
          "
        >
          <ActionButton
            onClick={handleClose}
            text="Batal"
            color="gray"
            className="!h-8 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!h-10 sm:!w-auto sm:min-w-[92px] sm:!text-[14px]"
          />

<ActionButton
  text="Lanjutkan"
  color="blue"
  onClick={() => onNext(siswa)}
  disabled={!isFound}
  className="!h-8 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!h-10 sm:!w-auto sm:min-w-[112px] sm:!text-[14px]"
/>
        </div>
      </div>
    </div>
  );
}
