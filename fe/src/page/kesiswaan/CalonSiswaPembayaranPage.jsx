import { useCallback, useEffect, useState } from "react";
import {
    getCalonSiswaPendaftaran,
    previewCalonSiswaBuktiBayar,
    uploadCalonSiswaBuktiBayar,
} from "../../api/kesiswaan/calon-siswa-auth-api.js";
import { useAlert } from "../../hooks/useAlert.js";

const latestPendaftaran = (profile) => (
    Array.isArray(profile?.pendaftarans) ? profile.pendaftarans[0] : null
);

const openBlob = (blob) => {
    const url = window.URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    window.setTimeout(() => window.URL.revokeObjectURL(url), 60_000);
};

const paymentMessage = (status) => {
    if (status === "TERVERIFIKASI") return "Pembayaran sudah terverifikasi. Anda dapat melanjutkan pengisian dan pengiriman formulir pendaftaran.";
    if (status === "MENUNGGU_VERIFIKASI") return "Bukti pembayaran sudah dikirim dan sedang menunggu verifikasi Tim PPDB.";
    if (status === "DITOLAK") return "Bukti pembayaran ditolak. Silakan unggah ulang bukti pembayaran yang benar.";
    return "Unggah bukti pembayaran dalam format PDF. Tim PPDB akan melakukan verifikasi setelah file dikirim.";
};

const paymentNoticeClassName = (status) => {
    if (status === "TERVERIFIKASI") return "border-success-subtle bg-success-subtle text-success-emphasis";
    if (status === "DITOLAK") return "border-danger-subtle bg-danger-subtle text-danger-emphasis";
    return "border-primary-subtle bg-primary-subtle text-primary-emphasis";
};

const CalonSiswaPembayaranPage = () => {
    const alert = useAlert();
    const [profile, setProfile] = useState(null);
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const response = await getCalonSiswaPendaftaran();
            setProfile(response.data);
        } catch (loadError) {
            alert.error(loadError.message || "Data pembayaran gagal dimuat.");
        } finally {
            setLoading(false);
        }
    }, [alert]);

    useEffect(() => { load(); }, [load]);

    const latest = latestPendaftaran(profile);
    const status = latest?.status_verif_bayar || "BELUM_UPLOAD";
    const hasUploadedPayment = Boolean(latest?.bukti_bayar);
    const uploadLocked = hasUploadedPayment && status !== "DITOLAK";

    const submit = async (event) => {
        event.preventDefault();
        setError("");

        const form = event.currentTarget;
        const formData = new FormData();
        if (!file) {
            setError("Bukti pembayaran wajib diunggah.");
            return;
        }

        formData.append("BUKTI_BAYAR", file);

        setSaving(true);
        try {
            const response = await uploadCalonSiswaBuktiBayar(formData);
            alert.success(response.message || "Bukti pembayaran berhasil diunggah.");
            setFile(null);
            form.reset();
            await load();
        } catch (submitError) {
            const fieldError = submitError.data?.errors?.BUKTI_BAYAR?.[0];
            setError(fieldError || submitError.message || "Bukti pembayaran gagal diunggah.");
        } finally {
            setSaving(false);
        }
    };

    const previewSelectedFile = () => {
        if (file) openBlob(file);
    };

    const previewUploadedPayment = async () => {
        try {
            const blob = await previewCalonSiswaBuktiBayar();
            openBlob(blob);
        } catch (previewError) {
            alert.error(previewError.message || "Bukti pembayaran gagal dibuka.");
        }
    };

    return (
        <div className="card shadow-sm border-0" style={{ borderRadius: 8 }}>
            <div className="card-body">
                <div className="mb-4">
                    <div>
                        <h5 className="fw-bold mb-1">Unggah Bukti Pembayaran</h5>
                        <p className="text-muted mb-0">Bukti pembayaran akan diverifikasi oleh Tim PPDB setelah berhasil diunggah.</p>
                    </div>
                </div>

                {loading ? (
                    <div className="text-muted">Memuat data pembayaran...</div>
                ) : (
                    <form onSubmit={submit} className="d-flex flex-column gap-3 border rounded bg-white shadow-sm p-4">
                        <div>
                            <label className="form-label">
                                Bukti Pembayaran <span className="text-danger">*</span>
                            </label>
                            <input
                                type="file"
                                accept="application/pdf,.pdf"
                                className={`form-control ${error ? "is-invalid" : ""}`}
                                disabled={saving || uploadLocked}
                                onChange={(event) => {
                                    setError("");
                                    setFile(event.target.files?.[0] || null);
                                }}
                            />
                            {error && <div className="invalid-feedback">{error}</div>}
                            <div className="form-text">Format PDF, maksimal 2 MB.</div>
                        </div>

                        {hasUploadedPayment && (
                            <div className={`border rounded p-3 small ${paymentNoticeClassName(status)}`}>
                                <p className="mb-0">{paymentMessage(status)}</p>
                                <button
                                    type="button"
                                    className="btn btn-sm btn-outline-primary mt-3"
                                    onClick={file ? previewSelectedFile : previewUploadedPayment}
                                >
                                    <i className="bi bi-eye me-1" />
                                    {file ? "Lihat File Dipilih" : "Lihat Bukti Pembayaran"}
                                </button>
                            </div>
                        )}

                        {file && !hasUploadedPayment && !uploadLocked && (
                            <button type="button" className="btn btn-sm btn-outline-primary align-self-start" onClick={previewSelectedFile}>
                                <i className="bi bi-eye me-1" />
                                Lihat File Dipilih
                            </button>
                        )}

                        <div>
                            <button type="submit" className="btn btn-primary" disabled={saving || uploadLocked}>
                                {saving ? "Mengunggah..." : "Kirim Bukti"}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};

export default CalonSiswaPembayaranPage;
