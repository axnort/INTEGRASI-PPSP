import { useEffect, useMemo, useState } from "react";
import { FileImage, LoaderCircle, RotateCcw, Wand2, Check, X } from "lucide-react";

import {
  cancelAttendanceAiSession,
  confirmAttendanceAiSession,
  detectAttendanceAi,
  fetchAttendanceAiImageBlob,
} from "../../api/kurikulum/apiAttendanceAi.js";
import Modal from "../ui/Modal.jsx";

function buildPreviewUrl(file) {
  if (!file) return null;
  return URL.createObjectURL(file);
}

function toMappedStatusObject(mappedPresensi) {
  return (Array.isArray(mappedPresensi) ? mappedPresensi : []).reduce((accumulator, item) => {
    if (item?.ID_SISWA_KELAS) {
      accumulator[item.ID_SISWA_KELAS] = item.STATUS_PRESENSI_SISWA || "Hadir";
    }
    return accumulator;
  }, {});
}

function AttendanceAiUploaderCard({
  jadwalId,
  canUpdatePresensi,
  onApplyDetectedStatuses,
  onResetAas,
}) {
  const [aasMode, setAasMode] = useState("idle");
  const [selectedImageFile, setSelectedImageFile] = useState(null);
  const [selectedImagePreviewUrl, setSelectedImagePreviewUrl] = useState(null);
  const [aasSession, setAasSession] = useState(null);
  const [aasResults, setAasResults] = useState([]);
  const [aasOutputImageUrl, setAasOutputImageUrl] = useState(null);
  const [aasErrorMessage, setAasErrorMessage] = useState("");
  const [zoomedImage, setZoomedImage] = useState(null);

  // loading states replacing useMutation
  const [isDetecting, setIsDetecting] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isCanceling, setIsCanceling] = useState(false);

  useEffect(() => {
    return () => {
      if (selectedImagePreviewUrl) {
        URL.revokeObjectURL(selectedImagePreviewUrl);
      }
      if (aasOutputImageUrl) {
        URL.revokeObjectURL(aasOutputImageUrl);
      }
    };
  }, [selectedImagePreviewUrl, aasOutputImageUrl]);

  const resetAasState = () => {
    if (selectedImagePreviewUrl) {
      URL.revokeObjectURL(selectedImagePreviewUrl);
    }
    if (aasOutputImageUrl) {
      URL.revokeObjectURL(aasOutputImageUrl);
    }

    setAasMode("idle");
    setSelectedImageFile(null);
    setSelectedImagePreviewUrl(null);
    setAasSession(null);
    setAasResults([]);
    setAasOutputImageUrl(null);
    setAasErrorMessage("");
    setZoomedImage(null);
    onResetAas?.();
  };

  const handleProcess = async () => {
    if (!canUpdatePresensi) {
      setAasErrorMessage("Akses proses presensi otomatis tidak tersedia.");
      setAasMode("error");
      return;
    }

    if (!selectedImageFile) {
      setAasErrorMessage("Pilih gambar kelas terlebih dahulu.");
      setAasMode("error");
      return;
    }

    setAasErrorMessage("");
    setAasMode("processing");
    setIsDetecting(true);

    try {
      const formData = new FormData();
      formData.append("ID_TR_JADWAL", jadwalId);
      formData.append("classroom_image", selectedImageFile);
      
      const response = await detectAttendanceAi(formData);
      const session = response?.data?.session || null;
      const results = Array.isArray(response?.data?.results) ? response.data.results : [];

      setAasSession(session);
      setAasResults(results);

      if (session?.aasSession_id) {
        try {
          const imageBlob = await fetchAttendanceAiImageBlob(session.aasSession_id);
          const objectUrl = URL.createObjectURL(imageBlob);
          setAasOutputImageUrl((previous) => {
            if (previous) URL.revokeObjectURL(previous);
            return objectUrl;
          });
        } catch (imageError) {
          setAasErrorMessage(
            imageError?.response?.data?.message || "Hasil deteksi tersedia, tetapi preview gambar gagal dimuat.",
          );
        }
      }

      setAasMode("result_ready");
    } catch (error) {
      setAasErrorMessage(
        error?.response?.data?.message || error?.message || "Gagal memproses presensi otomatis.",
      );
      setAasMode("error");
    } finally {
      setIsDetecting(false);
    }
  };

  const handleConfirm = async () => {
    if (!aasSession?.aasSession_id) return;
    setIsConfirming(true);
    try {
      const response = await confirmAttendanceAiSession(aasSession.aasSession_id);
      const mappedPresensi = response?.data?.mapped_presensi || [];
      onApplyDetectedStatuses?.(toMappedStatusObject(mappedPresensi));
      resetAasState();
    } catch (error) {
      setAasErrorMessage(
        error?.response?.data?.message || error?.message || "Gagal mengonfirmasi hasil AAS.",
      );
    } finally {
      setIsConfirming(false);
    }
  };

  const handleCancel = async () => {
    if (!aasSession?.aasSession_id) {
      resetAasState();
      return;
    }
    setIsCanceling(true);
    try {
      await cancelAttendanceAiSession(aasSession.aasSession_id);
      resetAasState();
    } catch (error) {
      setAasErrorMessage(
        error?.response?.data?.message || error?.message || "Gagal membatalkan session AAS.",
      );
    } finally {
      setIsCanceling(false);
    }
  };

  const isBusy = isDetecting || isConfirming || isCanceling;

  const recognizedCount = useMemo(
    () => aasResults.filter((item) => item?.status === "recognized").length,
    [aasResults],
  );

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setAasErrorMessage("File AAS harus berupa gambar.");
      setAasMode("error");
      return;
    }

    if (selectedImagePreviewUrl) {
      URL.revokeObjectURL(selectedImagePreviewUrl);
    }

    const previewUrl = buildPreviewUrl(file);
    setSelectedImageFile(file);
    setSelectedImagePreviewUrl(previewUrl);
    setAasErrorMessage("");
    setAasMode("selected");
  };

  const openZoomedImage = (imageUrl, title) => {
    if (!imageUrl) return;
    setZoomedImage({ imageUrl, title });
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4">
        <p className="text-xs font-semibold uppercase text-[var(--brand-primary-700)]">Presensi Otomatis</p>
        <h2 className="mt-1 text-base font-semibold text-slate-800">Upload Gambar Presensi</h2>
        <p className="mt-1 text-sm text-slate-500">
          Upload gambar kelas untuk diproses oleh Automated Attendance System.
        </p>
      </div>

      {aasErrorMessage ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {aasErrorMessage}
        </div>
      ) : null}

      {(aasMode === "idle" || aasMode === "selected" || aasMode === "error") && (
        <>
          <label className="flex min-h-[180px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--brand-primary-300,rgba(59,130,246,0.3))] bg-white px-4 py-5 text-center transition hover:bg-[var(--brand-primary-50,rgba(59,130,246,0.05))]">
            {selectedImagePreviewUrl ? (
              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  openZoomedImage(selectedImagePreviewUrl, "Preview Gambar Presensi");
                }}
                className="w-full cursor-zoom-in border-0 bg-transparent p-0"
              >
                <img
                  src={selectedImagePreviewUrl}
                  alt="Preview gambar presensi"
                  className="max-h-[220px] w-full rounded-lg object-contain"
                />
              </button>
            ) : (
              <>
                <FileImage size={28} className="mb-3 text-[var(--brand-primary-600)]" />
                <span className="text-sm font-semibold text-slate-700">
                  Pilih gambar presensi
                </span>
                <span className="mt-1 text-xs text-slate-500">JPG, JPEG, atau PNG</span>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={handleProcess}
              disabled={!selectedImageFile || isBusy}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary-500)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--brand-primary-600)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Wand2 size={16} />
              Proses Otomatis
            </button>

            {selectedImageFile && (
              <button
                type="button"
                onClick={resetAasState}
                disabled={isBusy}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RotateCcw size={16} />
                Reset
              </button>
            )}
          </div>
        </>
      )}

      {aasMode === "processing" && (
        <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-4 py-8 text-center">
          <LoaderCircle size={28} className="mb-3 animate-spin text-[var(--brand-primary-600)]" />
          <p className="text-sm font-semibold text-slate-700">Memproses gambar presensi...</p>
          <p className="mt-1 text-xs text-slate-500">
            Kamu tetap bisa melakukan perubahan manual pada tabel presensi selama proses berjalan.
          </p>
        </div>
      )}

      {aasMode === "result_ready" && (
        <>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            {aasOutputImageUrl ? (
              <button
                type="button"
                onClick={() => openZoomedImage(aasOutputImageUrl, "Preview Hasil Deteksi")}
                className="w-full cursor-zoom-in border-0 bg-transparent p-0"
              >
                <img
                  src={aasOutputImageUrl}
                  alt="Preview hasil deteksi presensi"
                  className="max-h-[260px] w-full rounded-lg object-contain"
                />
              </button>
            ) : (
              <div className="flex min-h-[200px] items-center justify-center rounded-lg bg-white text-sm text-slate-500">
                Preview hasil deteksi tidak tersedia.
              </div>
            )}
          </div>

          <div className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
            <p>
              Session AAS tersimpan dengan {recognizedCount} wajah dikenali dari total {aasResults.length} hasil deteksi.
            </p>
            <p className="mt-1">
              Saat menekan konfirmasi, hasil AAS akan diterapkan ke presensi manual yang sedang kamu edit.
            </p>
          </div>

          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={handleConfirm}
              disabled={isBusy}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#2F8F46] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#27783A] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Check size={16} />
              {isConfirming ? "Mengonfirmasi..." : "Konfirmasi"}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              disabled={isBusy}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#C0392B] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#A93226] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <X size={16} />
              {isCanceling ? "Membatalkan..." : "Batal"}
            </button>
          </div>
        </>
      )}

      {zoomedImage && (
        <Modal
          isOpen={!!zoomedImage}
          onClose={() => setZoomedImage(null)}
          title={zoomedImage.title}
          size="lg"
        >
          <div className="bg-slate-50 p-4 text-center">
            <img
              src={zoomedImage.imageUrl}
              alt={zoomedImage.title}
              className="max-h-[70vh] max-w-full rounded-lg object-contain mx-auto"
            />
          </div>
        </Modal>
      )}
    </section>
  );
}

export default AttendanceAiUploaderCard;
