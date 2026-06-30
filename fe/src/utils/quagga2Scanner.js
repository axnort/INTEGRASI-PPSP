import { useCallback } from "react";
import Quagga from "@ericblade/quagga2";

export async function stopCamera() {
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
}

export default function useQuaggaScanner() {

  const stopScannerCamera = useCallback(() => stopCamera(), []);

  return {
    stopCamera: stopScannerCamera,
  };
}
