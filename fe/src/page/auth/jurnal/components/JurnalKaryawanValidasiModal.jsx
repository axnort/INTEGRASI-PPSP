import { useState } from "react";
import { useAlert } from "../../../../hooks/useAlert.js";
import Modal from "../../../../components/ui/Modal.jsx";
import FormTextarea from "../../../../components/ui/FormTextarea.jsx";
import Button from "../../../../components/ui/Button.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function JurnalKaryawanValidasiModal({ data, canValidate, canReject, canSign, onClose, onSuccess }) {
    const [catatan, setCatatan] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { success: alertSuccess, error: alertError, confirm } = useAlert();

    if (!data) return null;

    const status = data.status_j_karyawan || "Menunggu";

    const formatDate = (d) => {
        if (!d) return "-";
        return new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    };

    const handleAction = async (action) => {
        let endpoint = "";
        let method = "PUT";
        let body = {};

        let confirmTitle = "";
        let confirmMsg = "";
        let confirmBtnText = "";
        let confirmBtnClass = "btn-primary";

        if (action === "validate") {
            confirmTitle = "Validasi Jurnal";
            confirmMsg = "Apakah Anda yakin ingin menyetujui (memvalidasi) jurnal ini?";
            confirmBtnText = "Ya, Validasi";
            endpoint = `${API_URL}/jurnal-karyawan/validate/${data.id_tr_jurnal_karyawan}`;
            body = { catatan_validasi: catatan || null };
        } else if (action === "reject") {
            if (!catatan.trim()) {
                alertError("Catatan wajib diisi saat menolak jurnal.");
                return;
            }
            confirmTitle = "Tolak Jurnal";
            confirmMsg = "Apakah Anda yakin ingin menolak jurnal ini?";
            confirmBtnText = "Ya, Tolak";
            confirmBtnClass = "btn-danger";
            endpoint = `${API_URL}/jurnal-karyawan/reject/${data.id_tr_jurnal_karyawan}`;
            body = { catatan_validasi: catatan };
        } else if (action === "sign") {
            confirmTitle = "Tandatangan Jurnal";
            confirmMsg = "Apakah Anda yakin ingin menandatangani jurnal ini?";
            confirmBtnText = "Ya, Tandatangani";
            endpoint = `${API_URL}/jurnal-karyawan/sign/${data.id_tr_jurnal_karyawan}`;
            body = {};
        }

        const isConfirmed = await confirm({
            title: confirmTitle,
            message: confirmMsg,
            confirmText: confirmBtnText,
            confirmClassName: confirmBtnClass,
        });

        if (!isConfirmed) return;

        setIsSubmitting(true);

        try {
            const token = localStorage.getItem("token");
            const res = await fetch(endpoint, {
                method,
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                    Accept: "application/json",
                },
                body: JSON.stringify(body),
            });

            const result = await res.json();

            if (!res.ok || !result.status) {
                throw new Error(result.message || "Gagal memproses.");
            }

            const messages = {
                validate: "Jurnal berhasil divalidasi!",
                reject: "Jurnal berhasil ditolak.",
                sign: "Jurnal berhasil ditandatangani!",
            };
            alertSuccess(messages[action]);

            setTimeout(() => {
                if (onSuccess) onSuccess();
            }, 2500);
        } catch (err) {
            alertError(err.message || "Terjadi kesalahan.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const footerButtons = (
        <>
            <Button variant="outline" onClick={onClose}>
                Batal
            </Button>
            {status === "Menunggu" && (canValidate || canReject) && (
                <>
                    {canReject && (
                        <Button
                            variant="danger"
                            disabled={isSubmitting}
                            onClick={() => handleAction("reject")}
                        >
                            {isSubmitting ? "Memproses..." : "Tolak Jurnal"}
                        </Button>
                    )}
                    {canValidate && (
                        <Button
                            variant="primary"
                            disabled={isSubmitting}
                            onClick={() => handleAction("validate")}
                        >
                            {isSubmitting ? "Memproses..." : "Validasi Jurnal"}
                        </Button>
                    )}
                </>
            )}
            {status === "Sudah Divalidasi" && canSign && (
                <Button
                    variant="primary"
                    disabled={isSubmitting}
                    onClick={() => handleAction("sign")}
                >
                    {isSubmitting ? "Memproses..." : "Tandatangani Jurnal"}
                </Button>
            )}
        </>
    );

    return (
        <Modal
            isOpen={true}
            onClose={onClose}
            title={status === "Sudah Divalidasi" ? "Tandatangan Jurnal" : "Validasi Jurnal"}
            size="md"
            footer={footerButtons}
        >
            {/* Summary */}
            <div className="card bg-light p-3 border-0 rounded-3 mb-4">
                <table className="table table-sm table-borderless mb-0" style={{ fontSize: "14px" }}>
                    <tbody>
                        <tr>
                            <td className="text-secondary" style={{ width: "150px" }}>Karyawan</td>
                            <td className="fw-bold">{data.karyawan?.nama_karyawan || data.nip_karyawan || "-"}</td>
                        </tr>
                        <tr>
                            <td className="text-secondary">Ketugasan</td>
                            <td className="fw-bold">{data.ketugasan_karyawan || "-"}</td>
                        </tr>
                        <tr>
                            <td className="text-secondary">Minggu Ke</td>
                            <td className="fw-bold">{data.minggu_karyawan || "-"}</td>
                        </tr>
                        <tr>
                            <td className="text-secondary">Tgl Penyerahan</td>
                            <td className="fw-bold">{formatDate(data.tgl_penyerahan_karyawan)}</td>
                        </tr>
                        <tr>
                            <td className="text-secondary">Jumlah Entri</td>
                            <td className="fw-bold">{data.detail_jurnal ? data.detail_jurnal.length : 0} baris</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            {/* Validate / Reject Notes (when status is Menunggu) */}
            {status === "Menunggu" && (canValidate || canReject) && (
                <FormTextarea
                    label="Catatan Validasi"
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    placeholder="Tuliskan catatan validasi..."
                    helperText={canReject ? "Catatan wajib diisi saat menolak jurnal." : null}
                    rows={3}
                />
            )}
        </Modal>
    );
}

export default JurnalKaryawanValidasiModal;
