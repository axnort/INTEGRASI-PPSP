import { useState, useEffect } from "react";
import { useAlert } from "../../../../hooks/useAlert.js";
import Modal from "../../../../components/ui/Modal.jsx";
import Button from "../../../../components/ui/Button.jsx";
import FormSelect from "../../../../components/ui/FormSelect.jsx";
import FormInput from "../../../../components/ui/FormInput.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function CreatePresensiGuruModal({ isOpen, onClose, onSuccess, editingData, canUpdate }) {
    const alert = useAlert();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errors, setErrors] = useState({});
    const [guruList, setGuruList] = useState([]);
    const [isLoadingGuru, setIsLoadingGuru] = useState(false);
    const [formData, setFormData] = useState({
        nip_karyawan: "",
        tgl_masuk: "",
        jam_masuk: "",
        jam_keluar: "",
    });

    const isEditMode = Boolean(editingData && canUpdate);

    const splitDateTime = (value) => {
        if (!value) return { date: "", time: "" };

        const normalized = String(value).replace("T", " ");
        const [datePart = "", timePart = ""] = normalized.split(" ");

        return {
            date: datePart,
            time: timePart.slice(0, 5),
        };
    };

    // Fetch guru list when modal opens in create mode
    useEffect(() => {
        if (isOpen && !isEditMode) {
            fetchGuruList();
        }
    }, [isOpen, isEditMode]);

    const fetchGuruList = async () => {
        try {
            setIsLoadingGuru(true);
            const token = localStorage.getItem("token");
            const res = await fetch(`${API_URL}/presensi-guru/daftar`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json"
                }
            });
            console.log("Guru list response status:", res.status);
            const result = await res.json();
            console.log("Guru list response:", result);
            if (result.status && result.data) {
                setGuruList(result.data);
                console.log("Guru list set:", result.data);
            }
        } catch (err) {
            console.error("Failed to fetch guru list:", err);
        } finally {
            setIsLoadingGuru(false);
        }
    };

    useEffect(() => {
        if (isEditMode) {
            const masuk =
                splitDateTime(editingData.tgl_masuk || editingData.waktu_masuk);
            const keluar =
                splitDateTime(editingData.waktu_keluar);

            setFormData({
                nip_karyawan: editingData.nip_karyawan || "",
                tgl_masuk: masuk.date,
                jam_masuk: editingData.jam_masuk || masuk.time,
                jam_keluar: editingData.jam_keluar || keluar.time,
            });
        } else {
            setFormData({
                nip_karyawan: "",
                tgl_masuk: "",
                jam_masuk: "",
                jam_keluar: "",
            });
        }

        setErrors({});
    }, [editingData, isOpen]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: "" }));
        }
    };

    const validateForm = () => {
        const newErrors = {};
        if (!isEditMode && !formData.nip_karyawan) newErrors.nip_karyawan = "Pilih Guru terlebih dahulu";
        if (!formData.tgl_masuk) newErrors.tgl_masuk = "Tanggal masuk wajib diisi";
        if (!formData.jam_masuk) newErrors.jam_masuk = "Jam masuk wajib diisi";
        if (!formData.jam_keluar) newErrors.jam_keluar = "Jam keluar wajib diisi";
        return newErrors;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const newErrors = validateForm();
        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        const confirmed = await alert.confirm({
            title: "Simpan Presensi",
            message: "Apakah Anda yakin ingin menyimpan presensi ini?",
            confirmText: "Ya, simpan",
            confirmClassName: "btn-primary"
        });

        if (!confirmed) return;

        setIsSubmitting(true);
        try {
            const token = localStorage.getItem("token");
            const method = isEditMode ? "PUT" : "POST";
            const endpoint = isEditMode 
                ? `/presensi-guru/update/${
                    editingData.id_presensi_guru ??
                    editingData.id_presensi_karyawan ??
                    editingData.id
                }`
                : "/presensi-guru/create";

            const body = isEditMode
                ? {
                    tgl_masuk: formData.tgl_masuk,
                    jam_masuk: formData.jam_masuk,
                    jam_keluar: formData.jam_keluar,
                  }
                : {
                    nip_karyawan: formData.nip_karyawan,
                    tgl_masuk: formData.tgl_masuk,
                    jam_masuk: formData.jam_masuk,
                    jam_keluar: formData.jam_keluar,
                  };

            console.log("Form submission - sending body:", body);

            const res = await fetch(`${API_URL}${endpoint}`, {
                method,
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(body),
            });

            console.log("Form submission response status:", res.status);
            const result = await res.json();
            console.log("Form submission response:", result);
            
            if (!res.ok || !result.status) {
                const errorMsg = result.message || "Gagal menyimpan presensi";
                console.error("Form submission error:", errorMsg, result.errors);
                
                // Set form errors from backend validation errors
                if (result.errors) {
                    const backendErrors = {};
                    Object.keys(result.errors).forEach(field => {
                        backendErrors[field] = Array.isArray(result.errors[field]) 
                            ? result.errors[field][0] 
                            : result.errors[field];
                    });
                    setErrors(backendErrors);
                }
                
                throw new Error(errorMsg);
            }

            alert.success(result.message || "Presensi berhasil disimpan");
            onSuccess();
        } catch (err) {
            console.error(err);
            alert.error(err.message || "Gagal menyimpan presensi");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditMode
                    ? "Edit Presensi"
                    : "Catat Presensi"
            }
            size="lg"
            footer={
                <>
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isSubmitting}
                    >
                        Tutup
                    </Button>

                    <Button
                        type="submit"
                        form="form-presensi-guru"
                        variant="primary"
                        disabled={isSubmitting}
                    >
                        {isSubmitting
                            ? "Menyimpan..."
                            : "Simpan"}
                    </Button>
                </>
            }
        >
            <form
                id="form-presensi-guru"
                onSubmit={handleSubmit}
            >
                {!isEditMode && (
                    <FormSelect
                        label="Guru"
                        name="nip_karyawan"
                        value={formData.nip_karyawan}
                        onChange={handleChange}
                        error={errors.nip_karyawan}
                        disabled={isLoadingGuru}
                        required
                        options={guruList.map(
                            (item) => ({
                                value:
                                    item.nip_karyawan,
                                label: `${item.nip_karyawan} - ${item.nama_karyawan}`,
                            })
                        )}
                    />
                )}

                <FormInput
                    label="Tanggal Masuk"
                    type="date"
                    name="tgl_masuk"
                    value={formData.tgl_masuk}
                    onChange={handleChange}
                    error={errors.tgl_masuk}
                    required
                />

                <FormInput
                    label="Jam Masuk"
                    type="time"
                    name="jam_masuk"
                    value={formData.jam_masuk}
                    onChange={handleChange}
                    error={errors.jam_masuk}
                    required
                />

                <FormInput
                    label="Jam Keluar"
                    type="time"
                    name="jam_keluar"
                    value={formData.jam_keluar}
                    onChange={handleChange}
                    error={errors.jam_keluar}
                    required
                />
            </form>
        </Modal>
    );
}

export default CreatePresensiGuruModal;
