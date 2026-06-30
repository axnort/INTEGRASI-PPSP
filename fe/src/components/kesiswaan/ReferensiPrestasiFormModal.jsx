import { useEffect, useState } from "react";
import Modal from "../ui/Modal.jsx";
import FormInput from "../ui/FormInput.jsx";
import FormSelect from "../ui/FormSelect.jsx";
import Button from "../ui/Button.jsx";
import {
    createReferensiPrestasi,
    updateReferensiPrestasi,
} from "../../api/kesiswaan/referensi-prestasi-api.js";
import { getKategoriPrestasi } from "../../api/kesiswaan/kategori-prestasi-api.js";

const INITIAL_FORM = {
    nama_prestasi: "",
    id_kategori_prestasi: "",
    poin_prestasi: "",
};

const getFieldError = (errors = {}, ...keys) => {
    for (const key of keys) {
        const error = errors[key];

        if (Array.isArray(error) && error.length > 0) return error[0];
        if (typeof error === "string" && error) return error;
    }

    return "";
};

const ReferensiPrestasiFormModal = ({ isOpen, onClose, onSuccess, initialData = null }) => {
    const [form, setForm] = useState(INITIAL_FORM);
    const [kategoriOptions, setKategoriOptions] = useState([]);
    const [fieldErrors, setFieldErrors] = useState({});
    const [errorMessage, setErrorMessage] = useState("");
    const [isLoadingKategori, setIsLoadingKategori] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const isEdit = Boolean(initialData?.id_ref_prestasi);

    useEffect(() => {
        if (!isOpen) return;

        setForm({
            nama_prestasi: initialData?.nama_prestasi ?? "",
            id_kategori_prestasi: initialData?.id_kategori_prestasi ? String(initialData.id_kategori_prestasi) : "",
            poin_prestasi: initialData?.poin_prestasi !== undefined && initialData?.poin_prestasi !== null
                ? String(initialData.poin_prestasi)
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
                const response = await getKategoriPrestasi({ per_page: 100 });

                if (!isMounted) return;

                setKategoriOptions(response.data.map((item) => ({
                    value: String(item.id_kategori_prestasi),
                    label: item.jenis_prestasi,
                })));
            } catch (error) {
                if (!isMounted) return;
                setErrorMessage(error.message || "Gagal memuat kategori prestasi.");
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
            NAMA_PRESTASI: undefined,
            ID_REF_KAT_PRESTASI: undefined,
            POIN_PRESTASI: undefined,
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setIsSubmitting(true);
        setFieldErrors({});
        setErrorMessage("");

        try {
            const payload = {
                nama_prestasi: form.nama_prestasi,
                id_kategori_prestasi: form.id_kategori_prestasi,
                poin_prestasi: form.poin_prestasi,
            };

            const response = isEdit
                ? await updateReferensiPrestasi(initialData.id_ref_prestasi, payload)
                : await createReferensiPrestasi(payload);

            onSuccess(response.message || (isEdit ? "Referensi prestasi berhasil diperbarui." : "Referensi prestasi berhasil ditambahkan."));
        } catch (error) {
            if (error.data?.errors) {
                setFieldErrors(error.data.errors);
            }

            setErrorMessage(error.message || "Gagal menyimpan referensi prestasi.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const namaPrestasiError = getFieldError(fieldErrors, "nama_prestasi", "NAMA_PRESTASI");
    const kategoriPrestasiError = getFieldError(fieldErrors, "id_kategori_prestasi", "ID_REF_KAT_PRESTASI");
    const poinPrestasiError = getFieldError(fieldErrors, "poin_prestasi", "POIN_PRESTASI");

    return (
        <Modal
            isOpen={isOpen}
            onClose={isSubmitting ? undefined : onClose}
            title={isEdit ? "Edit Referensi Prestasi" : "Tambah Referensi Prestasi"}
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
                        form="referensi-prestasi-form"
                        variant="primary"
                        disabled={isSubmitting || isLoadingKategori}
                    >
                        {isSubmitting ? "Menyimpan..." : "Simpan"}
                    </Button>
                </>
            )}
        >
            <form id="referensi-prestasi-form" onSubmit={handleSubmit}>
                {errorMessage && (
                    <div className="alert alert-danger py-2 mb-3">
                        {errorMessage}
                    </div>
                )}

                <FormInput
                    label="Nama Prestasi"
                    name="nama_prestasi"
                    value={form.nama_prestasi}
                    onChange={handleChange}
                    placeholder="Contoh: Juara lomba tingkat kota"
                    error={namaPrestasiError}
                    disabled={isSubmitting}
                    required
                    maxLength={255}
                />

                <FormSelect
                    label="Jenis Prestasi"
                    name="id_kategori_prestasi"
                    value={form.id_kategori_prestasi}
                    onChange={handleChange}
                    options={kategoriOptions}
                    placeholder={isLoadingKategori ? "Memuat kategori..." : "-- Pilih jenis prestasi --"}
                    error={kategoriPrestasiError}
                    disabled={isSubmitting || isLoadingKategori}
                    required
                />

                <FormInput
                    label="Poin Prestasi"
                    name="poin_prestasi"
                    type="number"
                    min="0"
                    max="500"
                    value={form.poin_prestasi}
                    onChange={handleChange}
                    placeholder="Contoh: 50"
                    error={poinPrestasiError}
                    disabled={isSubmitting}
                    required
                />
            </form>
        </Modal>
    );
};

export default ReferensiPrestasiFormModal;
