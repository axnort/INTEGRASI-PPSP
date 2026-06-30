import { useCallback, useEffect, useState } from "react";
import Modal from "../ui/Modal.jsx";
import FormSelect from "../ui/FormSelect.jsx";
import Button from "../ui/Button.jsx";
import NisnBarcodeScanner from "./NisnBarcodeScanner.jsx";
import { createPrestasiSiswa, lookupSiswaPrestasi } from "../../api/kesiswaan/prestasi-siswa-api.js";
import { getReferensiPrestasi } from "../../api/kesiswaan/referensi-prestasi-api.js";

const INITIAL_FORM = {
    nisn_siswa: "",
    id_siswa_tercatat: "",
    id_ref_prestasi: "",
};

const normalizeNisn = (value) => String(value ?? "").replace(/\D/g, "").trim();

const getFieldError = (errors = {}, ...keys) => {
    for (const key of keys) {
        const error = errors[key];
        if (Array.isArray(error) && error.length > 0) return error[0];
        if (typeof error === "string" && error) return error;
    }

    return "";
};

const PrestasiSiswaFormModal = ({ isOpen, onClose, onSuccess }) => {
    const [form, setForm] = useState(INITIAL_FORM);
    const [selectedSiswa, setSelectedSiswa] = useState(null);
    const [referensiOptions, setReferensiOptions] = useState([]);
    const [fieldErrors, setFieldErrors] = useState({});
    const [errorMessage, setErrorMessage] = useState("");
    const [isLookingUp, setIsLookingUp] = useState(false);
    const [isLoadingReferensi, setIsLoadingReferensi] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isScannerOpen, setIsScannerOpen] = useState(false);

    useEffect(() => {
        if (!isOpen) return;

        setForm(INITIAL_FORM);
        setSelectedSiswa(null);
        setFieldErrors({});
        setErrorMessage("");
        setIsSubmitting(false);
        setIsScannerOpen(false);
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;

        let isMounted = true;

        const fetchReferensi = async () => {
            setIsLoadingReferensi(true);
            try {
                const response = await getReferensiPrestasi({ per_page: 100 });

                if (!isMounted) return;

                setReferensiOptions(response.data.map((item) => ({
                    value: String(item.id_ref_prestasi),
                    label: `${item.nama_prestasi} (${item.jenis_prestasi}, ${item.poin_prestasi} poin)`,
                })));
            } catch (error) {
                if (!isMounted) return;
                setErrorMessage(error.message || "Gagal memuat referensi prestasi.");
            } finally {
                if (isMounted) setIsLoadingReferensi(false);
            }
        };

        fetchReferensi();

        return () => {
            isMounted = false;
        };
    }, [isOpen]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((current) => ({
            ...current,
            [name]: value,
            ...(name === "nisn_siswa" ? { id_siswa_tercatat: "" } : {}),
        }));

        if (name === "nisn_siswa") {
            setSelectedSiswa(null);
            setIsScannerOpen(false);
        }

        setFieldErrors((current) => ({
            ...current,
            [name]: undefined,
            ID_SISWA_TERCATAT: undefined,
            ID_REF_PRESTASI: undefined,
        }));
    };

    const handleLookupSiswa = useCallback(async (nisnValue = form.nisn_siswa) => {
        const nisn = normalizeNisn(nisnValue);
        if (!nisn) {
            setFieldErrors((current) => ({
                ...current,
                nisn_siswa: "NISN siswa wajib diisi.",
            }));
            return;
        }

        setIsLookingUp(true);
        setErrorMessage("");
        setForm((current) => ({
            ...current,
            nisn_siswa: nisn,
        }));

        try {
            const response = await lookupSiswaPrestasi(nisn);
            const siswa = response.data?.data?.[0] || null;

            if (!siswa) {
                setSelectedSiswa(null);
                setForm((current) => ({ ...current, id_siswa_tercatat: "" }));
                setFieldErrors((current) => ({
                    ...current,
                    nisn_siswa: "Siswa dengan NISN tersebut tidak ditemukan.",
                }));
                return;
            }

            setSelectedSiswa(siswa);
            setForm((current) => ({
                ...current,
                id_siswa_tercatat: String(siswa.ID_SISWA_TETAP),
            }));
            setFieldErrors((current) => ({
                ...current,
                nisn_siswa: undefined,
                ID_SISWA_TERCATAT: undefined,
            }));
        } catch (error) {
            setErrorMessage(error.message || "Gagal mencari data siswa.");
        } finally {
            setIsLookingUp(false);
        }
    }, [form.nisn_siswa]);

    const handleScanNisn = useCallback((nisn) => {
        setIsScannerOpen(false);
        handleLookupSiswa(nisn);
    }, [handleLookupSiswa]);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setIsSubmitting(true);
        setFieldErrors({});
        setErrorMessage("");

        try {
            const payload = {
                nisn_siswa: form.nisn_siswa,
                id_siswa_tercatat: form.id_siswa_tercatat,
                id_ref_prestasi: form.id_ref_prestasi,
            };

            const response = await createPrestasiSiswa(payload);
            onSuccess(response.message || "Poin prestasi siswa berhasil dicatat.");
        } catch (error) {
            if (error.data?.errors) {
                setFieldErrors(error.data.errors);
            }

            setErrorMessage(error.message || "Gagal menyimpan poin prestasi siswa.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const nisnError = getFieldError(fieldErrors, "nisn_siswa", "ID_SISWA_TERCATAT");
    const referensiError = getFieldError(fieldErrors, "id_ref_prestasi", "ID_REF_PRESTASI");

    return (
        <Modal
            isOpen={isOpen}
            onClose={isSubmitting ? undefined : onClose}
            title="Tambah Poin Prestasi Siswa"
            size="lg"
            footer={(
                <>
                    <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
                        Batal
                    </Button>
                    <Button
                        type="submit"
                        form="prestasi-siswa-form"
                        variant="primary"
                        disabled={isSubmitting || isLoadingReferensi || isLookingUp}
                    >
                        {isSubmitting ? "Menyimpan..." : "Simpan"}
                    </Button>
                </>
            )}
        >
            <form id="prestasi-siswa-form" onSubmit={handleSubmit}>
                {errorMessage && (
                    <div className="alert alert-danger py-2 mb-3">
                        {errorMessage}
                    </div>
                )}

                <div className="mb-3">
                    <label className="form-label">
                        NISN Siswa <span className="text-danger">*</span>
                    </label>
                    <div className="d-flex flex-column flex-sm-row gap-2 align-items-sm-start">
                        <div className="flex-grow-1">
                            <input
                                type="text"
                                className={`form-control ${nisnError ? "is-invalid" : ""}`}
                                name="nisn_siswa"
                                value={form.nisn_siswa}
                                onChange={handleChange}
                                placeholder="Masukkan NISN siswa"
                                disabled={isSubmitting || isLookingUp}
                                inputMode="numeric"
                                required
                            />
                            {nisnError && (
                                <div className="invalid-feedback d-block">{nisnError}</div>
                            )}
                        </div>
                        <Button
                            type="button"
                            variant="secondary"
                            className="px-4 flex-shrink-0"
                            style={{ minWidth: "10rem" }}
                            onClick={() => handleLookupSiswa()}
                            disabled={isSubmitting || isLookingUp}
                        >
                            {isLookingUp ? "Mencari..." : "Cari Siswa"}
                        </Button>
                        <Button
                            type="button"
                            variant="primary"
                            className="px-4 flex-shrink-0"
                            style={{ minWidth: "10rem" }}
                            onClick={() => setIsScannerOpen((current) => !current)}
                            disabled={isSubmitting || isLookingUp}
                        >
                            {isScannerOpen ? "Tutup Scan" : "Scan Barcode"}
                        </Button>
                    </div>
                </div>

                <NisnBarcodeScanner
                    isActive={isScannerOpen}
                    onScan={handleScanNisn}
                />

                {selectedSiswa && (
                    <div className="alert alert-success py-2">
                        <div className="fw-semibold">{selectedSiswa.NAMA_SISWA_TETAP}</div>
                        <div className="small">
                            NISN {selectedSiswa.NISN_SISWA}
                            {selectedSiswa.kelas?.KODE_KELAS ? ` - Kelas ${selectedSiswa.kelas.KODE_KELAS}` : ""}
                            {selectedSiswa.JURUSAN ? ` - ${selectedSiswa.JURUSAN}` : ""}
                        </div>
                    </div>
                )}

                <FormSelect
                    label="Referensi Prestasi"
                    name="id_ref_prestasi"
                    value={form.id_ref_prestasi}
                    onChange={handleChange}
                    options={referensiOptions}
                    placeholder={isLoadingReferensi ? "Memuat referensi..." : "-- Pilih referensi prestasi --"}
                    error={referensiError}
                    disabled={isSubmitting || isLoadingReferensi}
                    required
                />
            </form>
        </Modal>
    );
};

export default PrestasiSiswaFormModal;
