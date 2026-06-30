import { useEffect, useState } from "react";
import Modal from "../ui/Modal.jsx";
import FormInput from "../ui/FormInput.jsx";
import FormSelect from "../ui/FormSelect.jsx";
import Button from "../ui/Button.jsx";
import {
    createReferensiPelanggaran,
    updateReferensiPelanggaran,
} from "../../api/kesiswaan/referensi-pelanggaran-api.js";
import { getKategoriPelanggaran } from "../../api/kesiswaan/kategori-pelanggaran-api.js";

const INITIAL_FORM = {
    nama_pelanggaran: "",
    id_kategori_pelanggaran: "",
    poin_pelanggaran: "",
};

const getFieldError = (errors = {}, ...keys) => {
    for (const key of keys) {
        const error = errors[key];

        if (Array.isArray(error) && error.length > 0) return error[0];
        if (typeof error === "string" && error) return error;
    }

    return "";
};

const ReferensiPelanggaranFormModal = ({ isOpen, onClose, onSuccess, initialData = null }) => {
    const [form, setForm] = useState(INITIAL_FORM);
    const [kategoriOptions, setKategoriOptions] = useState([]);
    const [fieldErrors, setFieldErrors] = useState({});
    const [errorMessage, setErrorMessage] = useState("");
    const [isLoadingKategori, setIsLoadingKategori] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const isEdit = Boolean(initialData?.id_ref_pelanggaran);

    useEffect(() => {
        if (!isOpen) return;

        setForm({
            nama_pelanggaran: initialData?.nama_pelanggaran ?? "",
            id_kategori_pelanggaran: initialData?.id_kategori_pelanggaran ? String(initialData.id_kategori_pelanggaran) : "",
            poin_pelanggaran: initialData?.poin_pelanggaran !== undefined && initialData?.poin_pelanggaran !== null
                ? String(initialData.poin_pelanggaran)
                : "",
        });
        setFieldErrors({});
        setErrorMessage("");
        setIsSubmitting(false);
    }, [initialData, isOpen]);

    useEffect(() => {
        if (!isOpen) return;

        let isMounted = true;

        const fetchKategori = async () => {
            setIsLoadingKategori(true);

            try {
                const response = await getKategoriPelanggaran({ per_page: 100 });

                if (!isMounted) return;

                setKategoriOptions(response.data.map((item) => ({
                    value: String(item.id_kategori_pelanggaran),
                    label: item.jenis_pelanggaran,
                })));
            } catch (error) {
                if (!isMounted) return;
                setErrorMessage(error.message || "Gagal memuat kategori pelanggaran.");
            } finally {
                if (isMounted) {
                    setIsLoadingKategori(false);
                }
            }
        };

        fetchKategori();

        return () => {
            isMounted = false;
        };
    }, [isOpen]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((current) => ({
            ...current,
            [name]: value,
        }));

        setFieldErrors((current) => ({
            ...current,
            [name]: undefined,
            NAMA_PELANGGARAN: undefined,
            ID_REF_KAT_PELANGGARAN: undefined,
            POIN_PELANGGARAN: undefined,
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setIsSubmitting(true);
        setFieldErrors({});
        setErrorMessage("");

        try {
            const payload = {
                nama_pelanggaran: form.nama_pelanggaran,
                id_kategori_pelanggaran: form.id_kategori_pelanggaran,
                poin_pelanggaran: form.poin_pelanggaran,
            };

            const response = isEdit
                ? await updateReferensiPelanggaran(initialData.id_ref_pelanggaran, payload)
                : await createReferensiPelanggaran(payload);

            onSuccess(response.message || (isEdit ? "Referensi pelanggaran berhasil diperbarui." : "Referensi pelanggaran berhasil ditambahkan."));
        } catch (error) {
            if (error.data?.errors) {
                setFieldErrors(error.data.errors);
            }

            setErrorMessage(error.message || "Gagal menyimpan referensi pelanggaran.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const namaPelanggaranError = getFieldError(fieldErrors, "nama_pelanggaran", "NAMA_PELANGGARAN");
    const kategoriPelanggaranError = getFieldError(fieldErrors, "id_kategori_pelanggaran", "ID_REF_KAT_PELANGGARAN");
    const poinPelanggaranError = getFieldError(fieldErrors, "poin_pelanggaran", "POIN_PELANGGARAN");

    return (
        <Modal
            isOpen={isOpen}
            onClose={isSubmitting ? undefined : onClose}
            title={isEdit ? "Edit Referensi Pelanggaran" : "Tambah Referensi Pelanggaran"}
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
                        form="referensi-pelanggaran-form"
                        variant="primary"
                        disabled={isSubmitting || isLoadingKategori}
                    >
                        {isSubmitting ? "Menyimpan..." : "Simpan"}
                    </Button>
                </>
            )}
        >
            <form id="referensi-pelanggaran-form" onSubmit={handleSubmit}>
                {errorMessage && (
                    <div className="alert alert-danger py-2 mb-3">
                        {errorMessage}
                    </div>
                )}

                <FormInput
                    label="Nama Pelanggaran"
                    name="nama_pelanggaran"
                    value={form.nama_pelanggaran}
                    onChange={handleChange}
                    placeholder="Contoh: Tidak memakai atribut lengkap"
                    error={namaPelanggaranError}
                    disabled={isSubmitting}
                    required
                    maxLength={255}
                />

                <FormSelect
                    label="Kategori Pelanggaran"
                    name="id_kategori_pelanggaran"
                    value={form.id_kategori_pelanggaran}
                    onChange={handleChange}
                    options={kategoriOptions}
                    placeholder={isLoadingKategori ? "Memuat kategori..." : "-- Pilih kategori pelanggaran --"}
                    error={kategoriPelanggaranError}
                    disabled={isSubmitting || isLoadingKategori}
                    required
                />

                <FormInput
                    label="Poin Pelanggaran"
                    name="poin_pelanggaran"
                    type="number"
                    min="0"
                    max="500"
                    value={form.poin_pelanggaran}
                    onChange={handleChange}
                    placeholder="Contoh: 10"
                    error={poinPelanggaranError}
                    disabled={isSubmitting}
                    required
                />
            </form>
        </Modal>
    );
};

export default ReferensiPelanggaranFormModal;
