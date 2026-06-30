import { useEffect, useRef, useState } from "react";
const normalizeNisn = (value) => String(value ?? "").replace(/\D/g, "").trim();

const getScannerErrorMessage = (error) => {
    if (error?.name === "NotAllowedError") {
        return "Akses kamera ditolak. Izinkan kamera di browser lalu coba lagi.";
    }

    if (error?.name === "NotFoundError") {
        return "Kamera tidak ditemukan pada perangkat ini.";
    }

    if (error?.name === "NotReadableError") {
        return "Kamera sedang dipakai aplikasi lain. Tutup aplikasi lain lalu coba lagi.";
    }

    if (error?.name === "OverconstrainedError") {
        return "Pengaturan kamera perangkat tidak cocok untuk mode scan ini.";
    }

    return error?.message || "Kamera tidak dapat diakses.";
};

async function enhanceCameraTrack(track) {
    if (!track?.getCapabilities || !track?.applyConstraints) return;

    const capabilities = track.getCapabilities();
    const advancedConstraints = {};

    if (Array.isArray(capabilities.focusMode)) {
        if (capabilities.focusMode.includes("continuous")) {
            advancedConstraints.focusMode = "continuous";
        } else if (capabilities.focusMode.includes("single-shot")) {
            advancedConstraints.focusMode = "single-shot";
        }
    }

    if (capabilities.torch) {
        advancedConstraints.torch = false;
    }

    if (!Object.keys(advancedConstraints).length) return;

    try {
        await track.applyConstraints({ advanced: [advancedConstraints] });
    } catch {
        // ignore unsupported advanced constraints per device/browser
    }
}

const NisnBarcodeScanner = ({ isActive, onScan }) => {
    const scannerContainerRef = useRef(null);
    const quaggaRef = useRef(null);
    const detectedHandlerRef = useRef(null);
    const isDetectedRef = useRef(false);
    const [errorMessage, setErrorMessage] = useState("");

    const stopScanner = () => {
        if (!quaggaRef.current) return;

        try {
            if (detectedHandlerRef.current) {
                quaggaRef.current.offDetected(detectedHandlerRef.current);
                detectedHandlerRef.current = null;
            }

            quaggaRef.current.stop();
        } catch {
            // camera cleanup is best-effort because browser support differs
        } finally {
            quaggaRef.current = null;
        }
    };

    useEffect(() => {
        if (!isActive) {
            stopScanner();
            return undefined;
        }

        let isCancelled = false;
        isDetectedRef.current = false;
        setErrorMessage("");

        const startScanner = async () => {
            if (!navigator.mediaDevices?.getUserMedia) {
                setErrorMessage("Browser ini tidak mendukung akses kamera. Gunakan input NISN manual.");
                return;
            }

            try {
                stopScanner();

                const quaggaModule = await import("@ericblade/quagga2");
                const Quagga = quaggaModule.default;

                if (isCancelled || !scannerContainerRef.current) return;

                scannerContainerRef.current.innerHTML = "";
                quaggaRef.current = Quagga;

                await new Promise((resolve, reject) => {
                    Quagga.init(
                        {
                            inputStream: {
                                type: "LiveStream",
                                target: scannerContainerRef.current,
                                constraints: {
                                    facingMode: "environment",
                                    width: { ideal: 1920 },
                                    height: { ideal: 1080 },
                                    aspectRatio: { ideal: 1.777777778 },
                                },
                                area: {
                                    top: "20%",
                                    right: "5%",
                                    left: "5%",
                                    bottom: "20%",
                                },
                            },
                            locator: {
                                patchSize: "medium",
                                halfSample: false,
                            },
                            numOfWorkers: navigator.hardwareConcurrency
                                ? Math.min(4, navigator.hardwareConcurrency)
                                : 2,
                            frequency: 10,
                            decoder: {
                                readers: ["code_128_reader"],
                                multiple: false,
                            },
                            locate: true,
                        },
                        (error) => {
                            if (error) {
                                reject(error);
                                return;
                            }

                            resolve();
                        }
                    );
                });

                if (isCancelled) {
                    Quagga.stop();
                    return;
                }

                Quagga.start();

                const activeTrack = scannerContainerRef.current
                    ?.querySelector("video")
                    ?.srcObject?.getVideoTracks?.()[0];

                await enhanceCameraTrack(activeTrack);

                const onDetected = (result) => {
                    const nisn = normalizeNisn(result?.codeResult?.code);

                    if (!nisn || isDetectedRef.current || isCancelled) return;

                    isDetectedRef.current = true;
                    stopScanner();
                    onScan(nisn);
                };

                detectedHandlerRef.current = onDetected;
                Quagga.onDetected(onDetected);
            } catch (error) {
                if (!isCancelled) {
                    setErrorMessage(getScannerErrorMessage(error));
                    stopScanner();
                }
            }
        };

        const timer = setTimeout(startScanner, 250);

        return () => {
            isCancelled = true;
            clearTimeout(timer);
            stopScanner();
        };
    }, [isActive, onScan]);

    useEffect(() => () => {
        stopScanner();
    }, []);

    if (!isActive) return null;

    return (
        <div className="border rounded mb-3 overflow-hidden">
            <div className="d-flex align-items-center justify-content-between px-3 py-2 bg-light border-bottom">
                <div className="fw-semibold">Scan Barcode Kartu Pelajar</div>
            </div>

            {errorMessage ? (
                <div className="alert alert-warning m-3 py-2">{errorMessage}</div>
            ) : (
                <>
                    <div
                        ref={scannerContainerRef}
                        className="scanner-container bg-dark position-relative overflow-hidden"
                        style={{ aspectRatio: "16 / 9", width: "100%" }}
                    />
                    <style>
                        {`
                            .scanner-container > video,
                            .scanner-container > canvas,
                            .scanner-container video,
                            .scanner-container canvas {
                                position: absolute !important;
                                inset: 0 !important;
                                width: 100% !important;
                                height: 100% !important;
                                object-fit: cover;
                            }
                        `}
                    </style>
                    <div className="small text-muted px-3 py-2">
                        Arahkan kamera ke barcode pada kartu pelajar.
                    </div>
                </>
            )}
        </div>
    );
};

export default NisnBarcodeScanner;
