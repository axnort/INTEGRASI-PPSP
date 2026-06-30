import { useEffect, useState } from "react";
import Modal from "../ui/Modal.jsx";
import FormInput from "../ui/FormInput.jsx";
import Button from "../ui/Button.jsx";
import {
    createKategoriPelanggaran,
    updateKategoriPelanggaran,
} from "../../api/kesiswaan/kategori-pelanggaran-api.js";

const INITIAL_FORM = {
    jenis_pelanggaran: "",
};

const getFieldError = (errors = {}, ...keys) => {
    for (const key of keys) {
        const error = errors[key];

        if (Array.isArray(error) && error.length > 0) return error[0];
        if (typeof error === "string" && error) return error;
    }

    return "";
};

const KategoriPelanggaranFormModal = ({ isOpen, onClose, onSuccess, initialData = null }) => {
    const [form, setForm] = useState(INITIAL_FORM);
    const [fieldErrors, setFieldErrors] = useState({});
    const [errorMessage, setErrorMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const isEdit = Boolean(initialData?.id_kategori_pelanggaran);

    useEffect(() => {
        if (!isOpen) return;

        setForm({
            jenis_pelanggaran: initialData?.jenis_pelanggaran ?? "",
        });
        setFieldErrors({});
        setErrorMessage("");
        setIsSubmitting(false);
    }, [initialData, isOpen]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((current) => ({
            ...current,
            [name]: value,
        }));

        setFieldErrors((current) => ({
            ...current,
            [name]: undefined,
            NAMA_KAT_PELANGGARAN: undefined,
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setIsSubmitting(true);
        setFieldErrors({});
        setErrorMessage("");

        try {
            const payload = {
                jenis_pelanggaran: form.jenis_pelanggaran,
            };

            const response = isEdit
                ? await updateKategoriPelanggaran(initialData.id_kategori_pelanggaran, payload)
                : await createKategoriPelanggaran(payload);

            onSuccess(response.message || (isEdit ? "Kategori pelanggaran berhasil diperbarui." : "Kategori pelanggaran berhasil ditambahkan."));
        } catch (error) {
            if (error.data?.errors) {
                setFieldErrors(error.data.errors);
            }

            setErrorMessage(error.message || "Gagal menyimpan kategori pelanggaran.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const jenisPelanggaranError = getFieldError(
        fieldErrors,
        "jenis_pelanggaran",
        "NAMA_KAT_PELANGGARAN",
    );

    return (
        <Modal
            isOpen={isOpen}
            onClose={isSubmitting ? undefined : onClose}
            title={isEdit ? "Edit Kategori Pelanggaran" : "Tambah Kategori Pelanggaran"}
            size="md"
            footer={(
                <>
                    <Button
                        variant="secondary"
                        onClick={onClose}
                        disabled={isSubmitting}
                    >
                        Batal
                    </Button>
                    <Button
                        type="submit"
                        form="kategori-pelanggaran-form"
                        variant="primary"
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? "Menyimpan..." : "Simpan"}
                    </Button>
                </>
            )}
        >
            <form id="kategori-pelanggaran-form" onSubmit={handleSubmit}>
                {errorMessage && (
                    <div className="alert alert-danger py-2 mb-3">
                        {errorMessage}
                    </div>
                )}

                <FormInput
                    label="Jenis Pelanggaran"
                    name="jenis_pelanggaran"
                    value={form.jenis_pelanggaran}
                    onChange={handleChange}
                    placeholder="Contoh: Disiplin"
                    error={jenisPelanggaranError}
                    disabled={isSubmitting}
                    required
                    maxLength={100}
                />
            </form>
        </Modal>
    );
};

export default KategoriPelanggaranFormModal;
