import { useState, useEffect } from "react";
import { useAlert } from "../../../../hooks/useAlert.js";
import Modal from "../../../../components/ui/Modal.jsx";
import Button from "../../../../components/ui/Button.jsx";
import FormSelect from "../../../../components/ui/FormSelect.jsx";
import FormInput from "../../../../components/ui/FormInput.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function CreatePresensiKaryawanModal({ isOpen, onClose, onSuccess, editingData, canUpdate }) {
    const alert = useAlert();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errors, setErrors] = useState({});
    const [karyawanList, setKaryawanList] = useState([]);
    const [isLoadingKaryawan, setIsLoadingKaryawan] = useState(false);
    const [formData, setFormData] = useState({
        nip_karyawan: "",
        tgl_masuk: "",
        jam_masuk: "",
        jam_keluar: "",
    });

    const isEditMode = editingData && canUpdate;

    // Fetch karyawan list when modal opens in create mode
    useEffect(() => {
        if (isOpen && !isEditMode) {
            fetchKaryawanList();
        }
    }, [isOpen, isEditMode]);

    const fetchKaryawanList = async () => {
        try {
            setIsLoadingKaryawan(true);
            const token = localStorage.getItem("token");
            const res = await fetch(`${API_URL}/presensi-karyawan/daftar`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json"
                }
            });
            console.log("Karyawan list response status:", res.status);
            const result = await res.json();
            console.log("Karyawan list response:", result);
            if (result.status && result.data) {
                setKaryawanList(result.data);
                console.log("Karyawan list set:", result.data);
            }
        } catch (err) {
            console.error("Failed to fetch karyawan list:", err);
        } finally {
            setIsLoadingKaryawan(false);
        }
    };

    useEffect(() => {
        if (isEditMode) {
            setFormData({
                nip_karyawan:
                    editingData.nip_karyawan || "",

                tgl_masuk:
                    editingData.waktu_masuk?.split(" ")[0] || "",

                jam_masuk:
                    editingData.waktu_masuk
                        ?.split(" ")[1]
                        ?.substring(0, 5) || "",

                jam_keluar:
                    editingData.waktu_keluar
                        ?.split(" ")[1]
                        ?.substring(0, 5) || "",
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
        if (!isEditMode && !formData.nip_karyawan) newErrors.nip_karyawan = "Pilih Karyawan terlebih dahulu";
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
                ? `/presensi-karyawan/update/${editingData.id_presensi_karyawan}`
                : "/presensi-karyawan/create";

            const body = isEditMode 
                ? {
                    tgl_masuk: formData.tgl_masuk,
                    jam_masuk: formData.jam_masuk,
                    jam_keluar: formData.jam_keluar,
                    status_presensi_karyawan: formData.status_presensi_karyawan,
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
                        form="form-presensi-karyawan"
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
                id="form-presensi-karyawan"
                onSubmit={handleSubmit}
            >
                {!isEditMode && (
                    <FormSelect
                        label="Karyawan"
                        name="nip_karyawan"
                        value={formData.nip_karyawan}
                        onChange={handleChange}
                        error={errors.nip_karyawan}
                        disabled={isLoadingKaryawan}
                        required
                        options={karyawanList.map(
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

export default CreatePresensiKaryawanModal;
