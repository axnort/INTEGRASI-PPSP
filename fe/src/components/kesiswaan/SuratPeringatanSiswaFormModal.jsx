import { useEffect, useState } from "react";
import Modal from "../ui/Modal.jsx";
import FormInput from "../ui/FormInput.jsx";
import Button from "../ui/Button.jsx";
import {
    createSuratPeringatanSiswa,
    getNomorSuratPeringatanBerikutnya,
    updateSuratPeringatanSiswa,
} from "../../api/kesiswaan/surat-peringatan-siswa-api.js";

const getFieldError = (errors = {}, ...keys) => {
    for (const key of keys) {
        const error = errors[key];

        if (Array.isArray(error) && error.length > 0) return error[0];
        if (typeof error === "string" && error) return error;
    }

    return "";
};

const SuratPeringatanSiswaFormModal = ({ isOpen, onClose, onSuccess, initialData = null }) => {
    const [form, setForm] = useState({
        NOMOR_SURAT: "",
    });
    const [fieldErrors, setFieldErrors] = useState({});
    const [errorMessage, setErrorMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoadingNumber, setIsLoadingNumber] = useState(false);

    const isEdit = Boolean(initialData?.ID_SURAT_PERINGATAN && !initialData?.is_virtual && initialData.ID_SURAT_PERINGATAN > 0);
    const siswa = initialData?.siswa || {};

    useEffect(() => {
        if (!isOpen) return;

        setFieldErrors({});
        setErrorMessage("");
        setIsSubmitting(false);

        setForm({
            NOMOR_SURAT: initialData?.NOMOR_SURAT || "",
        });

        if (!isEdit && !initialData?.NOMOR_SURAT) {
            setIsLoadingNumber(true);
            getNomorSuratPeringatanBerikutnya()
                .then((response) => {
                    setForm((current) => ({
                        ...current,
                        NOMOR_SURAT: response.data.data.NOMOR_SURAT,
                    }));
                })
                .catch((error) => {
                    setErrorMessage(error.message || "Gagal memuat nomor surat berikutnya.");
                })
                .finally(() => {
                    setIsLoadingNumber(false);
                });
        }
    }, [initialData, isEdit, isOpen]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((current) => ({
            ...current,
            [name]: value,
        }));

        setFieldErrors((current) => ({
            ...current,
            [name]: undefined,
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setIsSubmitting(true);
        setFieldErrors({});
        setErrorMessage("");

        try {
            const siswaId = initialData.ID_SISWA_TETAP || siswa.ID_SISWA_TETAP;
            const payload = {
                KODE_TA: initialData.KODE_TA,
                ID_SISWA_TETAP: siswaId,
                NOMOR_SURAT: form.NOMOR_SURAT,
                TINGKAT_SURAT: initialData.TINGKAT_SURAT,
                STATUS_SURAT: "BELUM CETAK",
            };

            const response = isEdit
                ? await updateSuratPeringatanSiswa(initialData.ID_SURAT_PERINGATAN, payload)
                : await createSuratPeringatanSiswa(payload);

            onSuccess(response.message || "Nomor surat berhasil disiapkan.", response.data || initialData);
        } catch (error) {
            if (error.data?.errors) {
                setFieldErrors(error.data.errors);
            }

            setErrorMessage(error.message || "Gagal menyiapkan nomor surat peringatan siswa.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const nomorSuratError = getFieldError(fieldErrors, "NOMOR_SURAT", "nomor_surat");

    return (
        <Modal
            isOpen={isOpen}
            onClose={isSubmitting ? undefined : onClose}
            title="Nomor Surat Peringatan"
            size="md"
            footer={(
                <>
                    <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
                        Batal
                    </Button>
                    <Button type="submit" form="surat-peringatan-form" variant="primary" disabled={isSubmitting || isLoadingNumber}>
                        {isSubmitting ? "Memproses..." : "Lihat Preview"}
                    </Button>
                </>
            )}
        >
            <form id="surat-peringatan-form" onSubmit={handleSubmit}>
                {errorMessage && (
                    <div className="alert alert-danger py-2 mb-3">
                        {errorMessage}
                    </div>
                )}

                <div className="alert alert-light border mb-3">
                    <div className="fw-semibold">{siswa.NAMA_SISWA_TETAP || "-"}</div>
                    <div className="small text-muted">
                        NISN {siswa.NISN_SISWA || "-"} - Kelas {initialData?.kelas?.KODE_KELAS || "-"} - SP {initialData?.TINGKAT_SURAT || "-"}
                    </div>
                </div>

                <FormInput
                    label="Nomor Surat"
                    name="NOMOR_SURAT"
                    value={form.NOMOR_SURAT}
                    onChange={handleChange}
                    placeholder={isLoadingNumber ? "Memuat nomor surat..." : "Masukkan nomor surat"}
                    error={nomorSuratError}
                    disabled={isSubmitting || isLoadingNumber}
                    required
                    maxLength={100}
                />

                <p className="small text-muted mb-0">
                    Nomor surat otomatis diambil dari urutan terakhir dan masih bisa disesuaikan sebelum dicetak.
                </p>
            </form>
        </Modal>
    );
};

export default SuratPeringatanSiswaFormModal;
