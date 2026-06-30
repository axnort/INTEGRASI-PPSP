import { useEffect, useState } from "react";
import DocumentViewer from "../../../../components/DocumentViewer.jsx";

function JurnalPdfViewer({ endpoint, filename, title = "File PDF Jurnal" }) {
    const [showPreview, setShowPreview] = useState(false);
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        return () => {
            if (file?.url) URL.revokeObjectURL(file.url);
        };
    }, [file]);

    const loadPreview = async () => {
        if (!endpoint) return;

        if (file?.url) {
            setShowPreview(true);
            return;
        }

        setShowPreview(true);
        setLoading(true);
        setError("");

        try {
            const response = await fetch(endpoint, {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`,
                    Accept: "application/pdf",
                },
            });

            if (!response.ok) {
                const contentType = response.headers.get("content-type") || "";
                if (contentType.includes("application/json")) {
                    const payload = await response.json();
                    throw new Error(payload.message || "Gagal memuat pratinjau PDF.");
                }
                throw new Error("Gagal memuat pratinjau PDF.");
            }

            const blob = await response.blob();
            const pdfBlob = new Blob([blob], { type: "application/pdf" });
            const objectUrl = URL.createObjectURL(pdfBlob);

            setFile({
                url: objectUrl,
                type: "application/pdf",
                name: filename || "Jurnal.pdf",
            });
        } catch (err) {
            setError(err.message || "Gagal memuat pratinjau PDF.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ backgroundColor: "#F8FAFC", padding: "var(--space-2)", borderRadius: "var(--radius-medium)", border: "1px solid #E0E0E0", marginBottom: "var(--space-4)" }}>
            <h4 style={{ margin: "0 0 var(--space-2) 0", color: "var(--brand-primary-500)", borderBottom: "1px solid #E0E0E0", paddingBottom: "var(--space-1)" }}>
                {title}
            </h4>
            {!showPreview ? (
                <div style={{ padding: "32px 24px", textAlign: "center", border: "1px dashed #CBD5E1", borderRadius: "12px", backgroundColor: "#FFFFFF" }}>
                    <p className="text-body-regular" style={{ margin: "0 0 16px 0", color: "var(--text-low-emphasis)" }}>
                        Klik tombol di bawah untuk memuat pratinjau PDF.
                    </p>
                    <button type="button" onClick={loadPreview} className="btn-primary" style={{ padding: "10px 24px", fontWeight: 600 }}>
                        Buka Pratinjau
                    </button>
                </div>
            ) : (
                <DocumentViewer
                    file={file}
                    loading={loading}
                    error={error}
                    height="650px"
                    onOpenNewTab={() => file?.url && window.open(file.url, "_blank", "noopener,noreferrer")}
                />
            )}
        </div>
    );
}

export default JurnalPdfViewer;
