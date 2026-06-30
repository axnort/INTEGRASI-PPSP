import { useEffect, useRef, useState } from "react";
import { RefreshCw, ScanLine } from "lucide-react";
import Quagga from "@ericblade/quagga2";

export default function BarcodeScannerModal({
  onDetected,
  text = "Scan Kartu Identitas Anggota",
}) {
  const scannerRef = useRef(null);
  const streamRef = useRef(null);
  const onDetectedRef = useRef(onDetected);
  const [cameraFacingMode, setCameraFacingMode] = useState("user");

  useEffect(() => {
    onDetectedRef.current = onDetected;
  }, [onDetected]);

  useEffect(() => {
    const scannerElement = scannerRef.current;
    if (!scannerElement) return;

    let isClosed = false;
    let initTimer = null;

    const handleDetected = (result) => {
      const barcode = result.codeResult.code;
      console.log("Barcode:", barcode);
      onDetectedRef.current?.(barcode);
    };

    const stopAllCameraTracks = () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => {
          track.stop();
        });

        streamRef.current = null;
      }

      const videos = scannerElement.querySelectorAll("video");

      videos.forEach((video) => {
        if (video.srcObject) {
          video.srcObject.getTracks().forEach((track) => {
            track.stop();
          });

          video.srcObject = null;
        }

        video.pause();
        video.removeAttribute("src");
        video.load();
      });
    };

    const stopScanner = async () => {
      try {
        Quagga.offDetected(handleDetected);
      } catch (err) {
        console.log(err);
      }

      stopAllCameraTracks();

      try {
        await Quagga.stop();
      } catch (err) {
        console.log(err);
      }

      try {
        const activeStream = Quagga.CameraAccess?.getActiveStream?.();

        if (activeStream) {
          activeStream.getTracks().forEach((track) => {
            track.stop();
          });
        }

        await Quagga.CameraAccess?.release?.();
      } catch (err) {
        console.log(err);
      }

      stopAllCameraTracks();
    };

    initTimer = setTimeout(() => {
      if (isClosed) return;

      Quagga.init(
        {
          inputStream: {
            type: "LiveStream",
            target: scannerElement,
            constraints: {
              facingMode: { ideal: cameraFacingMode },
            },
          },

          decoder: {
            readers: [
              "code_128_reader",
              "ean_reader",
              "ean_8_reader",
            ],
          },
        },
        async (err) => {
          if (err) {
            console.log("Quagga init error:", err);
            return;
          }

          if (isClosed) {
            await stopScanner();
            return;
          }

          Quagga.start();

          streamRef.current = Quagga.CameraAccess?.getActiveStream?.();

          Quagga.onDetected(handleDetected);
        }
      );
    }, 300);

    return () => {
      isClosed = true;
      clearTimeout(initTimer);
      stopScanner();
    };
  }, [cameraFacingMode]);

  const handleFlipCamera = () => {
    setCameraFacingMode((current) => (
      current === "user" ? "environment" : "user"
    ));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <ScanLine className="text-[#265F9C]" size={20} />

          <div className="font-heading text-[18px] font-semibold leading-6 text-slate-900">
            {text}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleFlipCamera}
            className="inline-flex items-center gap-2 rounded-md border border-[#D8DEE6] bg-white px-3 py-2 text-[13px] font-medium text-slate-700 shadow-sm transition hover:border-[#265F9C] hover:text-[#265F9C] focus:outline-none focus:ring-2 focus:ring-[#265F9C]/30"
          >
            <RefreshCw size={16} />
            Balik kamera
          </button>
        </div>
      </div>

      <div
        className="
          relative
          min-h-[280px]
          border-2 border-dashed border-[#D8DEE6]
          rounded-lg
          overflow-hidden
          bg-slate-50
        "
      >
        <div
          ref={scannerRef}
          className="scanner-container absolute inset-0 h-full w-full [&>canvas]:absolute [&>canvas]:inset-0 [&>canvas]:h-full [&>canvas]:w-full [&>canvas]:object-cover [&>video]:absolute [&>video]:inset-0 [&>video]:h-full [&>video]:w-full [&>video]:object-cover"
        />
      </div>
    </div>
  );
}
