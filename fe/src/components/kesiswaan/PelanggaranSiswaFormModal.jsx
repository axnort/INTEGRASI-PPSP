import { useCallback, useEffect, useMemo, useState } from "react";
import Select from "react-select";
import Modal from "../ui/Modal.jsx";
import Button from "../ui/Button.jsx";
import NisnBarcodeScanner from "./NisnBarcodeScanner.jsx";
import { createPelanggaranSiswa, lookupSiswaPelanggaran } from "../../api/kesiswaan/pelanggaran-siswa-api.js";
import { getReferensiPelanggaran } from "../../api/kesiswaan/referensi-pelanggaran-api.js";

const INITIAL_FORM = {
    nisn_siswa: "",
    id_siswa_tercatat: "",
    id_ref_pelanggaran: "",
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

const selectStyles = {
    control: (base, state) => ({
        ...base,
        borderRadius: "0.375rem",
        borderColor: state.selectProps["aria-invalid"] ? "#dc3545" : (state.isFocused ? "#86b7fe" : "#ced4da"),
        boxShadow: "none",
        minHeight: "40px",
        backgroundColor: state.isDisabled ? "#e9ecef" : "#fff",
        "&:hover": {
            borderColor: state.selectProps["aria-invalid"] ? "#dc3545" : "#adb5bd",
        },
    }),
    valueContainer: (base) => ({
        ...base,
        padding: "2px 10px",
    }),
    placeholder: (base) => ({
        ...base,
        color: "#6c757d",
    }),
    input: (base) => ({
        ...base,
        color: "#212529",
    }),
    menu: (base) => ({
        ...base,
        zIndex: 1060,
        marginTop: "2px",
        border: "1px solid #ced4da",
        borderRadius: "0.375rem",
        boxShadow: "0 0.5rem 1rem rgba(0, 0, 0, 0.15)",
    }),
    menuList: (base) => ({
        ...base,
        maxHeight: "220px",
        paddingTop: 0,
        paddingBottom: 0,
    }),
    option: (base, state) => ({
        ...base,
        whiteSpace: "normal",
        wordBreak: "break-word",
        backgroundColor: state.isSelected ? "#0d6efd" : (state.isFocused ? "#e9ecef" : "#fff"),
        color: state.isSelected ? "#fff" : "#212529",
        cursor: "pointer",
        padding: "0.375rem 0.75rem",
    }),
    singleValue: (base) => ({
        ...base,
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
        color: "#212529",
    }),
    indicatorSeparator: () => ({
        display: "none",
    }),
    dropdownIndicator: (base) => ({
        ...base,
        color: "#495057",
        padding: "8px 10px",
        "&:hover": {
            color: "#212529",
        },
    }),
    clearIndicator: (base) => ({
        ...base,
        padding: "8px 4px",
    }),
};

const PelanggaranSiswaFormModal = ({ isOpen, onClose, onSuccess }) => {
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
                const response = await getReferensiPelanggaran({ per_page: 100 });

                if (!isMounted) return;

                setReferensiOptions(response.data.map((item) => ({
                    value: String(item.id_ref_pelanggaran),
                    label: `${item.nama_pelanggaran} (${item.jenis_pelanggaran}, ${item.poin_pelanggaran} poin)`,
                })));
            } catch (error) {
                if (!isMounted) return;
                setErrorMessage(error.message || "Gagal memuat referensi pelanggaran.");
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
            ID_REF_PELANGGARAN: undefined,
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
            const response = await lookupSiswaPelanggaran(nisn);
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
                id_ref_pelanggaran: form.id_ref_pelanggaran,
            };

            const response = await createPelanggaranSiswa(payload);
            onSuccess(response.message || "Poin pelanggaran siswa berhasil dicatat.");
        } catch (error) {
            if (error.data?.errors) {
                setFieldErrors(error.data.errors);
            }

            setErrorMessage(error.message || "Gagal menyimpan poin pelanggaran siswa.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const nisnError = getFieldError(fieldErrors, "nisn_siswa", "ID_SISWA_TERCATAT");
    const referensiError = getFieldError(fieldErrors, "id_ref_pelanggaran", "ID_REF_PELANGGARAN");
    const selectedReferensiOption = useMemo(
        () => referensiOptions.find((option) => option.value === form.id_ref_pelanggaran) ?? null,
        [form.id_ref_pelanggaran, referensiOptions]
    );

    return (
        <Modal
            isOpen={isOpen}
            onClose={isSubmitting ? undefined : onClose}
            title="Tambah Poin Pelanggaran Siswa"
            size="lg"
            footer={(
                <>
                    <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
                        Batal
                    </Button>
                    <Button
                        type="submit"
                        form="pelanggaran-siswa-form"
                        variant="primary"
                        disabled={isSubmitting || isLoadingReferensi || isLookingUp}
                    >
                        {isSubmitting ? "Menyimpan..." : "Simpan"}
                    </Button>
                </>
            )}
        >
            <form id="pelanggaran-siswa-form" onSubmit={handleSubmit}>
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

                <div className="mb-3">
                    <label className="form-label">
                        Referensi Pelanggaran <span className="text-danger">*</span>
                    </label>
                    <Select
                        inputId="id_ref_pelanggaran"
                        name="id_ref_pelanggaran"
                        value={selectedReferensiOption}
                        onChange={(selectedOption) => {
                            setForm((current) => ({
                                ...current,
                                id_ref_pelanggaran: selectedOption?.value ?? "",
                            }));
                            setFieldErrors((current) => ({
                                ...current,
                                id_ref_pelanggaran: undefined,
                                ID_REF_PELANGGARAN: undefined,
                            }));
                        }}
                        options={referensiOptions}
                        placeholder={isLoadingReferensi ? "Memuat referensi..." : "-- Pilih referensi pelanggaran --"}
                        isDisabled={isSubmitting || isLoadingReferensi}
                        isClearable={false}
                        isSearchable
                        noOptionsMessage={() => "Referensi pelanggaran tidak ditemukan."}
                        styles={selectStyles}
                        classNamePrefix="react-select"
                        aria-invalid={Boolean(referensiError)}
                    />
                    {referensiError && (
                        <div className="d-block invalid-feedback" style={{ marginTop: "0.25rem" }}>
                            {referensiError}
                        </div>
                    )}
                </div>
            </form>
        </Modal>
    );
};

export default PelanggaranSiswaFormModal;
