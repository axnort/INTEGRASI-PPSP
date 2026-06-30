import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import jsQR from "jsqr";
import { validateSignatureToken } from "../../api/tanda-tangan-api.js";
import { useAlert } from "../../hooks/useAlert.js";
import { Card, CardHeader, CardTitle, CardBody } from "../../components/ui/Card.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Button from "../../components/ui/Button.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import { Table, Tbody, Tr, Td } from "../../components/ui/Table.jsx";

const getResultPayload = (response) => response?.data || response || {};

const getValidationMessage = (payload, fallback) => (
    payload?.message ||
    payload?.pesan ||
    payload?.validation_message ||
    fallback
);

const isPlainObject = (value) => (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
);

const formatKey = (key) => key
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const formatValue = (value) => {
    if (value === null || value === undefined || value === "") return "-";
    if (typeof value === "boolean") return value ? "Ya" : "Tidak";
    if (isPlainObject(value) || Array.isArray(value)) return JSON.stringify(value, null, 2);
    return String(value);
};

const collectSignatureDetails = (payload) => {
    const excludedKeys = new Set(["valid", "message", "pesan", "validation_message"]);
    const knownDetail =
        payload?.signature ||
        payload?.tanda_tangan ||
        payload?.detail_tanda_tangan ||
        payload?.detail ||
        payload?.details;

    if (isPlainObject(knownDetail)) {
        return Object.entries(knownDetail);
    }

    return Object.entries(payload || {}).filter(([key]) => !excludedKeys.has(key));
};

function ValidateQrCode() {
    const alert = useAlert();
    const [token, setToken] = useState("");
    const [result, setResult] = useState(null);
    const [errorMsg, setErrorMsg] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Scanner states
    const [isScanning, setIsScanning] = useState(false);
    const [cameras, setCameras] = useState([]);
    const [selectedCameraId, setSelectedCameraId] = useState("");
    const [isMirrored, setIsMirrored] = useState(false);

    // Tracking states
    const [qrLocation, setQrLocation] = useState(null);
    const [scanProgress, setScanProgress] = useState(0);

    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);
    const animationFrameRef = useRef(null);

    const trackingStateRef = useRef({
        startTime: 0,
        lastSeenTime: 0,
        decodedText: null,
        isConfirmed: false
    });

    const stopStream = useCallback(() => {
        if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
            animationFrameRef.current = null;
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }
        setQrLocation(null);
        setScanProgress(0);
        trackingStateRef.current = { startTime: 0, lastSeenTime: 0, decodedText: null, isConfirmed: false };
    }, []);

    const tick = useCallback(() => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA) {
            animationFrameRef.current = requestAnimationFrame(tick);
            return;
        }

        const vw = video.videoWidth;
        const vh = video.videoHeight;

        if (canvas.width !== vw || canvas.height !== vh) {
            canvas.width = vw;
            canvas.height = vh;
        }

        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(video, 0, 0, vw, vh);

        try {
            const imageData = ctx.getImageData(0, 0, vw, vh);
            const code = jsQR(imageData.data, imageData.width, imageData.height, {
                inversionAttempts: "dontInvert",
            });

            const now = Date.now();
            const state = trackingStateRef.current;

            if (code && code.data) {
                setQrLocation({
                    ...code.location,
                    videoWidth: vw,
                    videoHeight: vh
                });

                if (state.decodedText !== code.data || now - state.lastSeenTime > 500) {
                    state.decodedText = code.data;
                    state.startTime = now;
                }

                state.lastSeenTime = now;

                const elapsed = now - state.startTime;
                const progress = Math.min(100, (elapsed / 1000) * 100);
                setScanProgress(progress);

                if (progress >= 100 && !state.isConfirmed) {
                    state.isConfirmed = true;
                    setToken(code.data);
                    setIsScanning(false);
                    stopStream();

                    setTimeout(() => {
                        performValidation(code.data);
                    }, 50);
                    return;
                }
            } else {
                if (now - state.lastSeenTime > 500) {
                    setQrLocation(null);
                    setScanProgress(0);
                    state.startTime = 0;
                    state.decodedText = null;
                }
            }
        } catch (e) {
            // Abaikan error jsQR sesekali
        }

        animationFrameRef.current = requestAnimationFrame(tick);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [stopStream]); // depend on stopStream to ensure latest ref is used, though it doesn't strictly matter

    const startCamera = useCallback(async (deviceId = null) => {
        stopStream();
        setQrLocation(null);
        setScanProgress(0);
        setErrorMsg("");

        try {
            const constraints = {
                video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: "environment" }
            };
            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            streamRef.current = stream;

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                videoRef.current.setAttribute("playsinline", true);
                await videoRef.current.play();
                animationFrameRef.current = requestAnimationFrame(tick);
            }

            if (cameras.length === 0) {
                const devices = await navigator.mediaDevices.enumerateDevices();
                const videoDevices = devices.filter(d => d.kind === "videoinput");
                setCameras(videoDevices);
                if (!deviceId && videoDevices.length > 0) {
                    const back = videoDevices.find(d => /back|rear|environment/i.test(d.label));
                    setSelectedCameraId(back ? back.deviceId : videoDevices[0].deviceId);
                }
            }
        } catch (err) {
            console.error("Error accessing camera:", err);
            setErrorMsg("Gagal mengakses kamera. Pastikan izin kamera diberikan.");
            setIsScanning(false);
        }
    }, [cameras.length, stopStream, tick]);

    useEffect(() => {
        if (isScanning) {
            startCamera(selectedCameraId);
        } else {
            stopStream();
        }
        return stopStream;
    }, [isScanning, selectedCameraId, startCamera, stopStream]);

    const startScanner = () => {
        setIsScanning(true);
        setErrorMsg("");
        setResult(null);
    };

    const stopScanner = () => {
        setIsScanning(false);
    };

    const payload = useMemo(() => getResultPayload(result), [result]);
    const isValid = payload?.valid === true;
    const hasResult = Boolean(result);
    const detailEntries = useMemo(() => collectSignatureDetails(payload), [payload]);

    const resetResult = () => {
        setResult(null);
        setErrorMsg("");
    };

    const performValidation = async (tokenValue) => {
        const trimmedToken = (tokenValue || "").trim();

        if (!trimmedToken) {
            setErrorMsg("Masukkan hasil scan QR Code terlebih dahulu.");
            setResult(null);
            return;
        }

        setIsSubmitting(true);
        setErrorMsg("");
        setResult(null);

        try {
            const response = await validateSignatureToken(trimmedToken);
            const nextPayload = getResultPayload(response);
            setResult(response);

            const message = getValidationMessage(
                nextPayload,
                nextPayload?.valid ? "QR Code valid." : "QR Code tidak valid."
            );

            if (nextPayload?.valid) {
                alert.success(message);
            } else {
                alert.warning(message);
            }
        } catch (error) {
            const message = error?.message || "Gagal memvalidasi QR Code.";
            setErrorMsg(message);
            alert.error(message);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSubmit = async (e) => {
        if (e) e.preventDefault();
        await performValidation(token);
    };

    const handlePaste = async () => {
        if (!navigator.clipboard?.readText) return;

        try {
            const clipboardText = await navigator.clipboard.readText();
            if (clipboardText) {
                setToken(clipboardText);
                resetResult();
            }
        } catch {
            setErrorMsg("Browser tidak mengizinkan akses clipboard.");
        }
    };

    const renderQrPolygon = () => {
        if (!qrLocation) return null;
        const { topLeftCorner, topRightCorner, bottomRightCorner, bottomLeftCorner, videoWidth, videoHeight } = qrLocation;

        const points = `${topLeftCorner.x},${topLeftCorner.y} ${topRightCorner.x},${topRightCorner.y} ${bottomRightCorner.x},${bottomRightCorner.y} ${bottomLeftCorner.x},${bottomLeftCorner.y}`;

        const getCornerPath = (corner, n1, n2, length = 24) => {
            const dist1 = Math.hypot(n1.x - corner.x, n1.y - corner.y);
            const dist2 = Math.hypot(n2.x - corner.x, n2.y - corner.y);
            const r1 = Math.min(length / dist1, 0.4);
            const r2 = Math.min(length / dist2, 0.4);
            const p1 = { x: corner.x + (n1.x - corner.x) * r1, y: corner.y + (n1.y - corner.y) * r1 };
            const p2 = { x: corner.x + (n2.x - corner.x) * r2, y: corner.y + (n2.y - corner.y) * r2 };
            return `M ${p1.x},${p1.y} L ${corner.x},${corner.y} L ${p2.x},${p2.y}`;
        };

        const pathTL = getCornerPath(topLeftCorner, topRightCorner, bottomLeftCorner);
        const pathTR = getCornerPath(topRightCorner, topLeftCorner, bottomRightCorner);
        const pathBR = getCornerPath(bottomRightCorner, topRightCorner, bottomLeftCorner);
        const pathBL = getCornerPath(bottomLeftCorner, topLeftCorner, bottomRightCorner);

        let color = "#eab308"; // Kuning (amber-500)
        if (scanProgress > 50) color = "var(--brand-primary-400)";
        if (scanProgress >= 95) color = "var(--brand-primary-500)";

        return (
            <svg
                viewBox={`0 0 ${videoWidth} ${videoHeight}`}
                style={{
                    position: "absolute", top: 0, left: 0, width: "100%", height: "100%",
                    pointerEvents: "none", zIndex: 5,
                    transform: isMirrored ? "scaleX(-1)" : "none",
                    transition: "transform 0.3s ease"
                }}
                preserveAspectRatio="xMidYMid meet"
            >
                <defs>
                    <mask id="qr-mask">
                        <rect width="100%" height="100%" fill="white" />
                        <polygon points={points} fill="black" />
                    </mask>
                </defs>
                <rect width="100%" height="100%" fill="rgba(0,0,0,0.6)" mask="url(#qr-mask)" style={{ transition: "all 0.3s ease" }} />

                <polygon
                    points={points}
                    fill="rgba(59, 130, 246, 0.1)"
                    stroke={color}
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                    style={{ transition: "stroke 0.3s ease" }}
                />
                <path
                    d={`${pathTL} ${pathTR} ${pathBR} ${pathBL}`}
                    fill="none"
                    stroke={color}
                    strokeWidth="5"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    style={{ transition: "stroke 0.3s ease" }}
                />
            </svg>
        );
    };

    return (
        <div style={{ paddingBottom: "48px" }}>
            {/* ─── Fullscreen Scanner Overlay ─── */}
            {isScanning && (
                <div style={{
                    position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh",
                    backgroundColor: "#000", zIndex: 9999,
                }}>
                    {/* Camera */}
                    <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", overflow: "hidden", zIndex: 1 }}>
                        <video
                            ref={videoRef}
                            style={{ 
                                width: "100%", height: "100%", objectFit: "contain",
                                transform: isMirrored ? "scaleX(-1)" : "none",
                                transition: "transform 0.3s ease"
                            }}
                            autoPlay
                            muted
                        />
                        <canvas ref={canvasRef} style={{ display: "none" }} />

                        {/* Tracking Overlay */}
                        {renderQrPolygon()}
                    </div>

                    {/* Scanner Header */}
                    <div style={{
                        position: "absolute", top: 0, left: 0, width: "100%",
                        display: "flex", justifyContent: "space-between", alignItems: "center",
                        padding: "20px 20px 40px", 
                        background: "linear-gradient(to bottom, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0) 100%)", 
                        zIndex: 10,
                    }}>
                        <div>
                            <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#fff" }}>Pindai QR Code</h3>
                            <p style={{ margin: 0, fontSize: "0.75rem", color: "rgba(255,255,255,0.6)" }}>Posisikan kode QR di area kamera</p>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            {cameras.length > 1 && (
                                <select
                                    value={selectedCameraId}
                                    onChange={(e) => setSelectedCameraId(e.target.value)}
                                    style={{
                                        background: "rgba(255,255,255,0.15)", color: "#fff",
                                        border: "1px solid rgba(255,255,255,0.2)", borderRadius: "8px",
                                        padding: "6px 10px", fontSize: "13px", cursor: "pointer",
                                        maxWidth: "140px", outline: "none",
                                    }}
                                >
                                    {cameras.map((cam) => (
                                        <option key={cam.deviceId} value={cam.deviceId} style={{ color: "#000" }}>
                                            {cam.label || `Kamera ${cameras.indexOf(cam) + 1}`}
                                        </option>
                                    ))}
                                </select>
                            )}
                            <button
                                type="button"
                                onClick={() => setIsMirrored(!isMirrored)}
                                title="Mirror Camera"
                                style={{
                                    background: isMirrored ? "rgba(59, 130, 246, 0.4)" : "rgba(255,255,255,0.15)", 
                                    border: isMirrored ? "1px solid rgba(59, 130, 246, 0.6)" : "none", color: "#fff",
                                    width: "36px", height: "36px", borderRadius: "8px", cursor: "pointer",
                                    fontSize: "16px", display: "flex", alignItems: "center", justifyContent: "center",
                                    transition: "all 0.3s ease"
                                }}
                            >
                                <i className="bi bi-symmetry-vertical"></i>
                            </button>
                            <button
                                type="button"
                                onClick={stopScanner}
                                style={{
                                    background: "rgba(255,255,255,0.15)", border: "none", color: "#fff",
                                    width: "36px", height: "36px", borderRadius: "8px", cursor: "pointer",
                                    fontSize: "18px", display: "flex", alignItems: "center", justifyContent: "center",
                                }}
                            >
                                &times;
                            </button>
                        </div>
                    </div>

                    {/* Scanner Footer */}
                    <div style={{ 
                        position: "absolute", bottom: 0, left: 0, width: "100%",
                        padding: "40px 20px 24px", zIndex: 10, textAlign: "center",
                        background: "linear-gradient(to top, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0) 100%)",
                    }}>
                        <button
                            type="button"
                            onClick={stopScanner}
                            style={{
                                width: "100%", maxWidth: "320px", height: "44px",
                                backgroundColor: "rgba(255,255,255,0.15)", color: "#fff",
                                border: "1px solid rgba(255,255,255,0.2)", borderRadius: "8px",
                                fontSize: "14px", fontWeight: 600, cursor: "pointer",
                                backdropFilter: "blur(10px)",
                            }}
                        >
                            Batal
                        </button>
                    </div>

                    <style>{`
                        @keyframes fadeIn {
                            from { opacity: 0; transform: translate(-50%, -40%); }
                            to { opacity: 1; transform: translate(-50%, -50%); }
                        }
                    `}</style>
                </div>
            )}

            {/* ─── Card 1: Input Token ─── */}
            <Card>
                <CardHeader>
                    <CardTitle>
                        <i className="bi bi-qr-code-scan" style={{ marginRight: "8px", color: "var(--brand-primary-500)" }}></i>
                        Validasi QR Code
                    </CardTitle>
                </CardHeader>
                <CardBody style={{ padding: "20px 24px" }}>
                    <p style={{ fontSize: "13px", color: "var(--text-low-emphasis)", margin: "0 0 16px" }}>
                        Masukkan token QR Code secara manual, tempel dari clipboard, atau gunakan kamera untuk memindai.
                    </p>
                    <form onSubmit={handleSubmit}>
                        <FormInput
                            label="Token QR Code"
                            name="qr-token"
                            value={token}
                            onChange={(e) => {
                                setToken(e.target.value);
                                resetResult();
                            }}
                            placeholder="Masukkan atau tempel token hasil scan QR Code..."
                            disabled={isSubmitting || isScanning}
                            wrapperClassName="mb-3"
                            error={errorMsg || undefined}
                        />

                        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                            <Button
                                type="submit"
                                variant="primary"
                                size="sm"
                                disabled={isSubmitting || isScanning}
                            >
                                <i className="bi bi-check2-circle me-1"></i>
                                {isSubmitting ? "Memvalidasi..." : "Validasi"}
                            </Button>
                            <Button
                                type="button"
                                variant=""
                                size="sm"
                                className="btn-outline-primary"
                                onClick={startScanner}
                                disabled={isSubmitting || isScanning}
                            >
                                <i className="bi bi-camera me-1"></i>
                                Scan QR
                            </Button>
                            <Button
                                type="button"
                                variant=""
                                size="sm"
                                className="btn-outline-secondary"
                                onClick={handlePaste}
                                disabled={isSubmitting || isScanning}
                            >
                                <i className="bi bi-clipboard me-1"></i>
                                Tempel
                            </Button>
                            <Button
                                type="button"
                                variant=""
                                size="sm"
                                className="btn-outline-secondary"
                                onClick={() => { setToken(""); resetResult(); }}
                                disabled={isSubmitting || (!token && !hasResult)}
                            >
                                <i className="bi bi-x-lg me-1"></i>
                                Bersihkan
                            </Button>
                        </div>
                    </form>
                </CardBody>
            </Card>

            {/* ─── Card 2: Hasil Validasi ─── */}
            <Card style={{ marginTop: "16px" }}>
                <CardHeader>
                    <CardTitle>
                        <i className="bi bi-clipboard-check" style={{ marginRight: "8px", color: "var(--brand-primary-500)" }}></i>
                        Hasil Validasi
                    </CardTitle>
                    {hasResult && (
                        <div className="adminlte-card-tools">
                            <Badge variant={isValid ? "success" : "danger"} icon={isValid ? "bi-check-circle-fill" : "bi-x-circle-fill"}>
                                {isValid ? "Valid" : "Tidak Valid"}
                            </Badge>
                        </div>
                    )}
                </CardHeader>
                <CardBody style={{ padding: "20px 24px" }}>
                    {!hasResult ? (
                        /* Empty State */
                        <div style={{
                            padding: "40px 24px", textAlign: "center",
                            backgroundColor: "#f9fafb", borderRadius: "12px",
                            border: "1px dashed #d1d5db",
                        }}>
                            <div style={{
                                width: "60px", height: "60px", borderRadius: "50%",
                                backgroundColor: "#f3f4f6", display: "flex",
                                alignItems: "center", justifyContent: "center",
                                margin: "0 auto 14px", fontSize: "24px", color: "#c4c9d4",
                            }}>
                                <i className="bi bi-qr-code"></i>
                            </div>
                            <p style={{ margin: 0, fontSize: "14px", fontWeight: 600, color: "#6b7280" }}>
                                Belum ada hasil
                            </p>
                            <p style={{ margin: "6px 0 0", fontSize: "13px", color: "#9ca3af" }}>
                                Masukkan token dan klik "Validasi" untuk memulai pengecekan.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Status Banner */}
                            <div style={{
                                display: "flex", alignItems: "center", gap: "16px",
                                padding: "16px 20px", borderRadius: "12px", marginBottom: "20px",
                                background: isValid
                                    ? "linear-gradient(135deg, #F0FDF4 0%, #DCFCE7 100%)"
                                    : "linear-gradient(135deg, #FEF2F2 0%, #FEE2E2 100%)",
                                border: `1px solid ${isValid ? "#BBF7D0" : "#FECACA"}`,
                            }}>
                                <div style={{
                                    width: "48px", height: "48px", borderRadius: "12px",
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                    backgroundColor: isValid ? "#BBF7D0" : "#FECACA",
                                    color: isValid ? "#16A34A" : "#DC2626",
                                    fontSize: "22px", flexShrink: 0,
                                }}>
                                    <i className={isValid ? "bi bi-shield-check" : "bi bi-exclamation-triangle"}></i>
                                </div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontWeight: 700, fontSize: "15px", color: isValid ? "#166534" : "#991B1B" }}>
                                        {isValid ? "Tanda Tangan Digital Terverifikasi" : "Tanda Tangan Digital Tidak Valid"}
                                    </div>
                                    <div style={{ fontSize: "13px", color: isValid ? "#15803D" : "#B91C1C", marginTop: "3px" }}>
                                        {getValidationMessage(payload, isValid ? "Dokumen ini memiliki tanda tangan digital yang sah." : "Tanda tangan digital tidak dapat diverifikasi.")}
                                    </div>
                                </div>
                            </div>

                            {/* Detail Table */}
                            {detailEntries.length > 0 && (
                                <div>
                                    <h6 style={{ fontSize: "13px", fontWeight: 600, color: "#374151", margin: "0 0 10px", display: "flex", alignItems: "center", gap: "6px" }}>
                                        <i className="bi bi-info-circle" style={{ color: "var(--brand-primary-400)" }}></i>
                                        Detail Tanda Tangan
                                    </h6>
                                    <Table className="table-striped-even" style={{ fontSize: "13px" }}>
                                        <Tbody>
                                            {detailEntries.map(([key, value]) => (
                                                <Tr key={key}>
                                                    <Td style={{ fontWeight: 600, width: "200px", color: "#4b5563", whiteSpace: "nowrap" }}>
                                                        {formatKey(key)}
                                                    </Td>
                                                    <Td style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", color: "#1e293b" }}>
                                                        {formatValue(value)}
                                                    </Td>
                                                </Tr>
                                            ))}
                                        </Tbody>
                                    </Table>
                                </div>
                            )}
                        </>
                    )}
                </CardBody>
            </Card>
        </div>
    );
}

export default ValidateQrCode;
