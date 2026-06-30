import { useState, useEffect } from "react";
import { updateSi } from "../../../api/si-api.js";
import Modal from "../../../components/ui/Modal.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import FormTextarea from "../../../components/ui/FormTextarea.jsx";
import Button from "../../../components/ui/Button.jsx";
import { useAlert } from "../../../hooks/useAlert.js";

function UpdateSiModal({ isOpen, onClose, onSuccess, initialData }) {
    const alert = useAlert();
    const [formData, setFormData] = useState({ id_si: "", nama_si: "", deskripsi_si: "" });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [validationErrors, setValidationErrors] = useState({});
    const [errorMsg, setErrorMsg] = useState("");

    // Populate form data whenever the modal opens or initial data changes
    useEffect(() => {
        if (initialData) {
            setFormData({
                id_si: initialData.id_si || "",
                nama_si: initialData.nama_si || "",
                deskripsi_si: initialData.deskripsi_si || ""
            });
            setErrorMsg("");
            setValidationErrors({});
        }
    }, [initialData, isOpen]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        if (validationErrors[e.target.name]) {
            const errors = { ...validationErrors };
            delete errors[e.target.name];
            setValidationErrors(errors);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const confirmed = await alert.confirm({
            title: "Simpan Perubahan",
            message: "Apakah Anda yakin ingin menyimpan perubahan data sistem informasi ini?",
            confirmText: "Ya, simpan",
            cancelText: "Batal",
            confirmClassName: "btn-primary",
        });
        if (!confirmed) return;

        setIsSubmitting(true);
        setErrorMsg("");
        setValidationErrors({});

        const payload = { ...formData };
        if (payload.deskripsi_si === "") {
            delete payload.deskripsi_si; // Make optional fields missing rather than empty string if backend prefers
        }

        try {
            await updateSi(formData.id_si, payload);
            onSuccess("SI berhasil diperbarui.");
        } catch (error) {
            if (error.data && error.data.errors) {
                setValidationErrors(error.data.errors);
            }
            setErrorMsg(error.message || "Terjadi kesalahan saat memperbarui SI.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Edit Sistem Informasi"
            subtitle="Perbarui detail sistem informasi."
            footer={
                <>
                    <Button variant="outline" onClick={onClose}>
                        Batal
                    </Button>
                    <Button type="submit" form="editSiForm" disabled={isSubmitting}>
                        {isSubmitting ? "Menyimpan..." : "Update SI"}
                    </Button>
                </>
            }
        >
            {errorMsg && (
                <div style={{ color: "var(--error)", padding: "12px 16px", border: "1px solid var(--error)", backgroundColor: "#FCE8E8", marginBottom: "16px", borderRadius: "8px" }} className="text-body-small">
                    {errorMsg}
                </div>
            )}

            <form id="editSiForm" onSubmit={handleSubmit}>
                <FormInput
                    label="Nama SI (Tidak dapat diubah)"
                    id="edit_nama_si"
                    name="nama_si"
                    value={formData.nama_si}
                    onChange={handleChange}
                    disabled
                    style={{ backgroundColor: "#F5F5F5", cursor: "not-allowed", color: "var(--text-low-emphasis)" }}
                    error={validationErrors.nama_si}
                />

                <FormTextarea
                    label="Deskripsi"
                    id="edit_deskripsi_si"
                    name="deskripsi_si"
                    placeholder="Contoh: Mengelola transaksi keuangan sekolah"
                    value={formData.deskripsi_si}
                    onChange={handleChange}
                    rows={3}
                    maxLength="100"
                    error={validationErrors.deskripsi_si}
                />
            </form>
        </Modal>
    );
}

export default UpdateSiModal;
