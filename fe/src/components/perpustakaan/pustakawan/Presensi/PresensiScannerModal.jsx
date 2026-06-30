import { X } from "lucide-react";
import Quagga from "@ericblade/quagga2";
import { useRef, useState } from "react";
import { showPerpustakaanAlert } from "../../../../utils/perpustakaan/sweetalert.js";

import BarcodeScannerModal from "../../BarcodeScannerModal";
import ActionButton from "../../ui/ActionButton.jsx";
import IconButton from "../../ui/IconButton.jsx";

import {
  addPresensiMasuk,
  addPresensiKeluar,
  getSiswaByNisn,
} from "../../../../api/perpustakaan/presensi-api.js";


export default function PresensiScannerModal({
  isOpen,
  onClose,
  type,
  onSuccess,
}) {

  const [scanStatus, setScanStatus] = useState("Sedang mendeteksi barcode...");
  const [statusCariNISN, setStatusCariNISN] = useState("");

  const [nisn, setNisn] = useState("");
  const isSubmittingRef = useRef(false);
  const [isFound, setIsFound] = useState(false);

  if (!isOpen) return null;

  const stopCamera = async () => {
    try {

      Quagga.offDetected();

      await Quagga.stop();

      const stream = Quagga.CameraAccess?.getActiveStream?.();

      if (stream) {
        stream.getTracks().forEach((track) => {
          track.stop();
        });
      }

      await Quagga.CameraAccess?.release?.();

    } catch (err) {
      console.log(err);
    }
  };

  const handleClose = () => {
    isSubmittingRef.current = false;
    stopCamera();
    onClose();
    setStatusCariNISN("");
    setScanStatus("Sedang mendeteksi barcode...");
  };

const handleSubmit = async (
  scannedBarcode = null
) => {

  if (isSubmittingRef.current) {
    return;
  }

  const isFromScanner =
    typeof scannedBarcode === "string" &&
    scannedBarcode.length > 0;

  const finalNisn =
    scannedBarcode || nisn;

  if (!finalNisn) {
    setScanStatus("NISN belum terdeteksi.");
    return;
  }

  if (!isFromScanner && !isFound) {
  setStatusCariNISN("Klik Cari dulu sampai siswa ditemukan.");
  return;
}

  try {

    isSubmittingRef.current = true;

    setScanStatus("Memeriksa data pemustaka...");

    let result;

    if (type === "masuk") {
      result = await addPresensiMasuk(finalNisn);
    } else {
      result = await addPresensiKeluar(finalNisn);
    }

    setScanStatus("Pemustaka ditemukan.");

    showPerpustakaanAlert({
      icon: "success",
      title: "Berhasil",
      text: result.message,
      confirmButtonColor: "#265F9C",
    });

    setNisn("");

    await onSuccess?.();

    handleClose();

  } catch (error) {

    setScanStatus(
      error.message || "Pemustaka tidak ditemukan."
    );

    await showPerpustakaanAlert({
      icon: "error",
      title: "Gagal",
      text:
        error.response?.data?.message ||
        error.message,
      confirmButtonColor: "#265F9C",
    });

    setNisn("");
    setScanStatus("Sedang mendeteksi barcode...");
    isSubmittingRef.current = false;

    if (!isFromScanner) {
      isSubmittingRef.current = false;
    }

  }
};

const handleCariSiswa = async () => {
  const finalNisn = nisn.trim();

  if (!finalNisn) {
    setStatusCariNISN("NISN belum diisi.");
    return;
  }

  try {
    setStatusCariNISN("Mencari data siswa...");

    const result = await getSiswaByNisn(finalNisn);

    setIsFound(true);

    setStatusCariNISN(
      `Siswa ${result.data.NAMA_SISWA_TETAP} ditemukan`
    );
  } catch (error) {
    setIsFound(false);

    setStatusCariNISN(
      error.message || "Siswa tidak ditemukan"
    );
  }
};

  return (
    <div
      className="
        fixed inset-0 z-[9999]
        flex items-center justify-center
        overflow-hidden
        bg-[rgba(15,23,42,0.45)]
        px-2 py-4 sm:px-4 sm:py-8
        backdrop-blur-[1px]
      "
    >
      <div
        className="
          relative
          bg-white
          w-full max-w-[680px]
          max-h-[calc(100vh-32px)]
          rounded-lg
          shadow-[0_4px_8px_rgba(0,0,0,0.15)]
          overflow-hidden
        "
      >

        {/* HEADER */}
        <div
          className="
            flex items-center justify-between
            border-b border-slate-200 bg-[#265F9C]
            px-3 py-3 sm:px-6
          "
        >
          <div className="min-w-0 pr-2">
            <div className="!font-heading !text-[16px] !font-semibold !leading-6 !tracking-normal text-white sm:!text-[18px]">
              {type === "keluar" ? "Presensi Keluar" : "Tambah Presensi Baru"}
            </div>

            <p className="!mb-0 !mt-1 !text-[11px] !leading-4 text-white/75 sm:!text-[13px] sm:!leading-5">
              {type === "keluar"
                ? "Scan barcode kartu identitas anggota untuk mencatat waktu keluar"
                : "Scan barcode kartu identitas anggota"}
            </p>
          </div>

          <IconButton
            icon={X}
            onClick={handleClose}
            className="text-white hover:bg-white/15 hover:text-white focus:ring-white/40"
          />
        </div>

        {/* SCANNER */}
<div className="max-h-[calc(100vh-185px)] overflow-y-auto px-3 pt-4 sm:px-6 sm:pt-5">
  <BarcodeScannerModal
    key={type}
    onDetected={(barcode) => {
      if (isSubmittingRef.current) {
        return;
      }

      setScanStatus(`Barcode terdeteksi: ${barcode}`);

      setNisn(barcode);

      handleSubmit(barcode);
    }}
  />

    <p className="!mb-0 !mt-3 !text-[12px] !leading-5 text-slate-500 sm:!text-[14px]">
      {scanStatus}
    </p>

</div>

        {/* INPUT MANUAL */}
        <div className="px-3 pb-4 pt-2 sm:px-6 sm:pb-5">

          <div className="!font-heading !text-[15px] !font-semibold !leading-5 !tracking-normal text-slate-900 sm:!text-[16px] sm:!leading-6">
            Atau masukkan NISN manual
          </div>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2.5">

            <input
              type="text"
              placeholder="Contoh: 0012345678"
              value={nisn}
              onChange={(e) => {
                isSubmittingRef.current = false;
                setNisn(e.target.value);
                setIsFound(false);
                setStatusCariNISN("");
              }}
              className="
                flex-1
                !h-[52px]
                !min-h-[52px]
                !w-full
                !rounded-[6px]
                !border
                !border-[#94A3B8]
                !bg-white
                !px-4
                !py-0
                !font-roboto
                !text-[16px]
                !font-medium
                !leading-none
                !text-slate-900
                !shadow-sm
                !outline-none
                !transition
                placeholder:!font-normal
                placeholder:!text-[#94A3B8]
                focus:!border-[#265F9C]
                focus:!ring-2
                focus:!ring-[#265F9C]/20
                sm:!h-[44px]
                sm:!min-h-[44px]
                sm:!text-[14px]
              "
            />

            <button
              onClick={() => handleCariSiswa()}
              className="
                !inline-flex
                !h-[52px]
                !min-h-[52px]
                !w-full
                !items-center
                !justify-center
                !rounded-[6px]
                !border-0
                !bg-[#265F9C]
                !px-6
                !py-0
                !font-roboto
                !text-[16px]
                !font-semibold
                !leading-none
                !text-white
                !shadow-sm
                !transition
                hover:!bg-[#1f4f83]
                sm:!h-[44px]
                sm:!min-h-[44px]
                sm:!w-auto
                sm:!min-w-[112px]
                sm:!text-[14px]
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
            border-t border-slate-200
            bg-slate-50
            px-3 py-3 sm:px-6
          "
        >
          <ActionButton
            onClick={handleClose}
            text="Batal"
            color="gray"
            className="!h-8 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!h-10 sm:!w-auto sm:min-w-[92px] sm:!text-[14px]"
          />

          <ActionButton
            text="Simpan Presensi"
            color="blue"
            onClick={() => handleSubmit()}
            disabled={!isFound}
            className="!h-8 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!h-10 sm:!w-auto sm:min-w-[150px] sm:!text-[14px]"
          />
        </div>
      </div>
    </div>
  );
}
