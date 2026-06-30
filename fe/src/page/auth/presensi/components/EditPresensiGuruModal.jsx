import { useState, useEffect } from "react";
import { useAlert } from "../../../../hooks/useAlert.js";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function EditPresensiGuruModal({ isOpen, onClose, onSuccess, editingData }) {
    const alert = useAlert();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errors, setErrors] = useState({});
    const [formData, setFormData] = useState({
        jam_masuk: "",
        jam_keluar: "",
        status_presensi_guru: "hadir",
    });

    useEffect(() => {
        if (editingData) {
            setFormData({
                jam_masuk: editingData.jam_masuk || "",
                jam_keluar: editingData.jam_keluar || "",
                status_presensi_guru: editingData.status_presensi_guru || "hadir",
            });
        } else {
            setFormData({
                jam_masuk: "",
                jam_keluar: "",
                status_presensi_guru: "hadir",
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

        setIsSubmitting(true);
        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`${API_URL}/presensi-guru/update/${editingData.id_presensi_guru}`, {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(formData),
            });

            const result = await res.json();
            if (!res.ok || !result.status) {
                throw new Error(result.message || "Gagal menyimpan presensi");
            }

            alert.success(result.message || "Presensi guru berhasil diubah");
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
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Edit Presensi Guru</h2>
                    <button className="modal-close" onClick={onClose}>&times;</button>
                </div>

                <form onSubmit={handleSubmit} className="modal-form">
                    <div className="form-group">
                        <label>Jam Masuk *</label>
                        <input
                            type="time"
                            name="jam_masuk"
                            value={formData.jam_masuk}
                            onChange={handleChange}
                            className={`input-field ${errors.jam_masuk ? "input-error" : ""}`}
                        />
                        {errors.jam_masuk && <span className="error-text">{errors.jam_masuk}</span>}
                    </div>

                    <div className="form-group">
                        <label>Jam Keluar *</label>
                        <input
                            type="time"
                            name="jam_keluar"
                            value={formData.jam_keluar}
                            onChange={handleChange}
                            className={`input-field ${errors.jam_keluar ? "input-error" : ""}`}
                        />
                        {errors.jam_keluar && <span className="error-text">{errors.jam_keluar}</span>}
                    </div>

                    <div className="form-group">
                        <label>Status Presensi</label>
                        <select
                            name="status_presensi_guru"
                            value={formData.status_presensi_guru}
                            onChange={handleChange}
                            className="input-field"
                        >
                            <option value="hadir">Hadir</option>
                            <option value="sakit">Sakit</option>
                            <option value="izin">Izin</option>
                            <option value="alpa">Alpa</option>
                        </select>
                    </div>

                    <div className="modal-actions">
                        <button type="button" className="btn btn-secondary" onClick={onClose}>
                            Batal
                        </button>
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? "Menyimpan..." : "Simpan"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default EditPresensiGuruModal;
