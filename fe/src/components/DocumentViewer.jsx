function getFileKind(file) {
    const type = String(file?.type || "").toLowerCase();
    const name = String(file?.name || "").toLowerCase();

    if (type.includes("pdf") || name.endsWith(".pdf")) return "pdf";
    if (type.startsWith("image/") || /\.(png|jpe?g|webp|gif|bmp)$/i.test(name)) return "image";
    return "unsupported";
}

function getKindLabel(kind) {
    switch (kind) {
        case "pdf":
            return "PDF";
        case "image":
            return "Gambar";
        default:
            return "File";
    }
}

function downloadFile(file) {
    if (!file?.url) return;
    const link = document.createElement("a");
    link.href = file.url;
    link.download = file.name || "dokumen-bukti";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

export default function DocumentViewer({ file, loading = false, error = "", onOpenNewTab, height = "900px", style = {}, hideActions = false }) {
    if (loading) {
        return (
            <div style={{ padding: "24px", border: "1px solid #E5E7EB", borderRadius: "12px", backgroundColor: "#F8FAFC", color: "var(--text-low-emphasis)" }}>
                Memuat pratinjau dokumen...
            </div>
        );
    }

    if (error) {
        return (
            <div style={{ padding: "16px", border: "1px solid #F3B5B5", borderRadius: "12px", backgroundColor: "#FCE8E8", color: "var(--error)" }}>
                {error}
            </div>
        );
    }

    if (!file?.url) return null;

    const kind = getFileKind(file);

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "16px", border: "1px solid #E5E7EB", borderRadius: "12px", backgroundColor: "#FFFFFF", overflow: "hidden", ...style }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", padding: "12px 14px", borderBottom: "1px solid #E5E7EB", backgroundColor: "#F8FAFC" }}>
                <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "var(--text-high-emphasis)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {file.name || "Dokumen bukti"}
                    </div>
                    <div style={{ marginTop: "2px", fontSize: "11px", color: "var(--text-low-emphasis)", fontWeight: 500 }}>
                        {getKindLabel(kind)}{file.type ? ` - ${file.type}` : ""}
                    </div>
                </div>
                {!hideActions && (
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        <button type="button" className="btn-secondary" onClick={() => downloadFile(file)} style={{ padding: "8px 14px", backgroundColor: "#FFFFFF", border: "1px solid #ccc", color: "var(--text-high-emphasis)" }}>
                            Download
                        </button>
                        <button type="button" className="btn-secondary" onClick={onOpenNewTab} style={{ padding: "8px 14px", backgroundColor: "#FFFFFF", border: "1px solid #ccc", color: "var(--text-high-emphasis)" }}>
                            Buka di Tab Baru
                        </button>
                    </div>
                )}
            </div>

            {kind === "pdf" && (
                <iframe
                    title={file.name || "Pratinjau PDF"}
                    src={file.url}
                    style={{ width: "100%", height: height === "100%" ? "100%" : height, flex: 1, border: "none", backgroundColor: "#FFFFFF" }}
                />
            )}

            {kind === "image" && (
                <div style={{ backgroundColor: "#F8FAFC", padding: "12px", textAlign: "center", flex: 1 }}>
                    <img src={file.url} alt={file.name || "Pratinjau dokumen"} style={{ maxWidth: "100%", maxHeight: height === "100%" ? "100%" : height, objectFit: "contain" }} />
                </div>
            )}

            {kind === "unsupported" && (
                <div style={{ padding: "16px", backgroundColor: "#F8FAFC", color: "var(--text-low-emphasis)" }}>
                    File ini tidak dapat dipratinjau langsung. Gunakan tombol download atau buka di tab baru untuk melihat dokumen.
                </div>
            )}
        </div>
    );
}
