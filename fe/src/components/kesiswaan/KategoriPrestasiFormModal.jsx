import { useEffect, useState } from "react";
import Modal from "../ui/Modal.jsx";
import FormInput from "../ui/FormInput.jsx";
import Button from "../ui/Button.jsx";
import {
    createKategoriPrestasi,
    updateKategoriPrestasi,
} from "../../api/kesiswaan/kategori-prestasi-api.js";

const INITIAL_FORM = {
    jenis_prestasi: "",
};

const getFieldError = (errors = {}, ...keys) => {
    for (const key of keys) {
        const error = errors[key];

        if (Array.isArray(error) && error.length > 0) return error[0];
        if (typeof error === "string" && error) return error;
    }

    return "";
};

const KategoriPrestasiFormModal = ({ isOpen, onClose, onSuccess, initialData = null }) => {
    const [form, setForm] = useState(INITIAL_FORM);
    const [fieldErrors, setFieldErrors] = useState({});
    const [errorMessage, setErrorMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const isEdit = Boolean(initialData?.id_kategori_prestasi);

    useEffect(() => {
        if (!isOpen) return;

        setForm({
            jenis_prestasi: initialData?.jenis_prestasi ?? "",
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
            NAMA_KAT_PRESTASI: undefined,
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setIsSubmitting(true);
        setFieldErrors({});
        setErrorMessage("");

        try {
            const payload = {
                jenis_prestasi: form.jenis_prestasi,
            };

            const response = isEdit
                ? await updateKategoriPrestasi(initialData.id_kategori_prestasi, payload)
                : await createKategoriPrestasi(payload);

            onSuccess(response.message || (isEdit ? "Kategori prestasi berhasil diperbarui." : "Kategori prestasi berhasil ditambahkan."));
        } catch (error) {
            if (error.data?.errors) {
                setFieldErrors(error.data.errors);
            }

            setErrorMessage(error.message || "Gagal menyimpan kategori prestasi.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const jenisPrestasiError = getFieldError(
        fieldErrors,
        "jenis_prestasi",
        "NAMA_KAT_PRESTASI",
    );

    return (
        <Modal
            isOpen={isOpen}
            onClose={isSubmitting ? undefined : onClose}
            title={isEdit ? "Edit Kategori Prestasi" : "Tambah Kategori Prestasi"}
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
                        form="kategori-prestasi-form"
                        variant="primary"
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? "Menyimpan..." : "Simpan"}
                    </Button>
                </>
            )}
        >
            <form id="kategori-prestasi-form" onSubmit={handleSubmit}>
                {errorMessage && (
                    <div className="alert alert-danger py-2 mb-3">
                        {errorMessage}
                    </div>
                )}

                <FormInput
                    label="Jenis Prestasi"
                    name="jenis_prestasi"
                    value={form.jenis_prestasi}
                    onChange={handleChange}
                    placeholder="Contoh: Akademik"
                    error={jenisPrestasiError}
                    disabled={isSubmitting}
                    required
                    maxLength={100}
                />
            </form>
        </Modal>
    );
};

export default KategoriPrestasiFormModal;
