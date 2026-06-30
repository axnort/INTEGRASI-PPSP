import { useState } from "react";
import { createSi } from "../../../api/si-api.js";
import Modal from "../../../components/ui/Modal.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import FormTextarea from "../../../components/ui/FormTextarea.jsx";
import Button from "../../../components/ui/Button.jsx";
import { useAlert } from "../../../hooks/useAlert.js";

function CreateSiModal({ isOpen, onClose, onSuccess }) {
    const alert = useAlert();
    const [formData, setFormData] = useState({ nama_si: "", deskripsi_si: "" });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [validationErrors, setValidationErrors] = useState({});
    const [errorMsg, setErrorMsg] = useState("");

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
            title: "Tambah Sistem Informasi",
            message: "Apakah Anda yakin ingin menambahkan sistem informasi baru ini?",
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
            delete payload.deskripsi_si;
        }

        try {
            await createSi(payload);
            onSuccess("SI berhasil ditambahkan.");
            setFormData({ nama_si: "", deskripsi_si: "" });
        } catch (error) {
            if (error.data && error.data.errors) {
                setValidationErrors(error.data.errors);
            }
            setErrorMsg(error.message || "Terjadi kesalahan saat menyimpan SI.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Tambah Sistem Informasi"
            subtitle="Masukkan detail sistem informasi baru."
            footer={
                <>
                    <Button variant="outline" onClick={onClose}>
                        Batal
                    </Button>
                    <Button type="submit" form="createSiForm" disabled={isSubmitting}>
                        {isSubmitting ? "Menyimpan..." : "Simpan SI"}
                    </Button>
                </>
            }
        >
            {errorMsg && (
                <div style={{ color: "var(--error)", padding: "12px 16px", border: "1px solid var(--error)", backgroundColor: "#FCE8E8", marginBottom: "16px", borderRadius: "8px" }} className="text-body-small">
                    {errorMsg}
                </div>
            )}

            <form id="createSiForm" onSubmit={handleSubmit}>
                <FormInput
                    label="Nama SI"
                    required
                    id="create_nama_si"
                    name="nama_si"
                    placeholder="Contoh: Keuangan, Akademik"
                    value={formData.nama_si}
                    onChange={handleChange}
                    maxLength="25"
                    error={validationErrors.nama_si}
                />

                <FormTextarea
                    label="Deskripsi"
                    id="create_deskripsi_si"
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

export default CreateSiModal;
