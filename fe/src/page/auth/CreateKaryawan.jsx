import { useState, useEffect } from "react";
import { createKaryawan } from "../../api/karyawan-api.js";
import { getUnit } from "../../api/unit-api.js";
import { getJabatan } from "../../api/jabatan-api.js";
import { useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext.jsx";
import { Navigate } from "react-router";
import { useAlert } from "../../hooks/useAlert.js";
import { Card, CardBody, CardFooter } from "../../components/ui/Card.jsx";
import Button from "../../components/ui/Button.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import FormTextarea from "../../components/ui/FormTextarea.jsx";
import FormFileInput from "../../components/ui/FormFileInput.jsx";

function CreateKaryawan() {
    const statusKepegawaianOptions = ["Tetap", "Honorer", "Kontrak", "Dipecat", "Pensiun"];

    const navigate = useNavigate();
    const { user, loading } = useAuth();
    const alert = useAlert();

    const [formData, setFormData] = useState({
        nip_karyawan: "",
        nama_karyawan: "",
        nama_lengkap_gelar: "",
        golongan_karyawan: "",
        jabatan_fungsional: "",
        tgl_masuk: "",
        status_kepegawaian: "",
        status_kepegawaian_lainnya: "",
        nik_karyawan: "",
        tempat_lahir_karyawan: "",
        gender_karyawan: "",
        tgl_lahir_karyawan: "",
        alamat_karyawan: "",
        no_hp_karyawan: "",
        email_karyawan: "",
        password_karyawan: "",
        password_karyawan_confirmation: "",
        pendidikan_terakhir_karyawan: "",
        prodi_karyawan: "",
        sertifikat_pendidik: "",
        id_unit: "",
        is_delete: 0
    });

    const [foto, setFoto] = useState(null);
    const [unitList, setUnitList] = useState([]);
    const [jabatanList, setJabatanList] = useState([]);
    const [validationErrors, setValidationErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Load form draft from sessionStorage
    useEffect(() => {
        const savedDraft = sessionStorage.getItem("formKaryawanDraft");
        if (savedDraft) {
            try {
                const parsed = JSON.parse(savedDraft);
                setFormData(prev => ({
                    ...prev,
                    ...parsed,
                    password_karyawan: "",
                    password_karyawan_confirmation: ""
                }));
            } catch (e) {
                console.error("Gagal load draft", e);
            }
        }
    }, []);

    // Save form draft to sessionStorage
    useEffect(() => {
        const draftToSave = { ...formData };
        delete draftToSave.password_karyawan;
        delete draftToSave.password_karyawan_confirmation;
        sessionStorage.setItem("formKaryawanDraft", JSON.stringify(draftToSave));
    }, [formData]);

    // Load units and jabatans list
    useEffect(() => {
        const fetchUnits = async () => {
            try {
                const res = await getUnit();
                let list = [];
                if (res && res.data) {
                    if (res.data[0] && Array.isArray(res.data[0].data)) list = res.data[0].data;
                    else if (Array.isArray(res.data[0])) list = res.data[0];
                    else if (res.data.data && Array.isArray(res.data.data)) list = res.data.data;
                    else if (Array.isArray(res.data)) list = res.data;
                } else if (Array.isArray(res)) list = res;
                setUnitList(list.filter(u => u !== null && typeof u === 'object'));
            } catch (e) {
                console.error('Gagal memuat unit', e);
            }
        };

        const fetchJabatan = async () => {
            try {
                const res = await getJabatan(1, 1000, '');
                let list = [];
                if (res && res.data) {
                    if (Array.isArray(res.data[0])) list = res.data[0];
                    else if (res.data[0] && Array.isArray(res.data[0].jabatan)) list = res.data[0].jabatan;
                    else if (res.data.data && Array.isArray(res.data.data)) list = res.data.data;
                    else if (Array.isArray(res.data)) list = res.data;
                } else if (Array.isArray(res)) list = res;
                setJabatanList(list.filter(j => j !== null && typeof j === 'object'));
            } catch (e) {
                console.error('Gagal memuat jabatan', e);
            }
        };

        fetchUnits();
        fetchJabatan();
    }, []);

    if (loading) return <div>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => {
            if (name === "status_kepegawaian") {
                return {
                    ...prev,
                    status_kepegawaian: value,
                    status_kepegawaian_lainnya: value === "Lainnya" ? prev.status_kepegawaian_lainnya : ""
                };
            }
            return { ...prev, [name]: value };
        });

        // Clear error for this field
        if (validationErrors[name]) {
            const errors = { ...validationErrors };
            delete errors[name];
            setValidationErrors(errors);
        }
    };

    const validateForm = () => {
        const errors = {};
        
        // Pribadi
        if (!formData.nik_karyawan || formData.nik_karyawan.length !== 16) {
            errors.nik_karyawan = ["NIK wajib 16 digit."];
        }
        if (!formData.nama_karyawan) {
            errors.nama_karyawan = ["Nama wajib diisi."];
        }
        if (!formData.gender_karyawan) {
            errors.gender_karyawan = ["Gender wajib dipilih."];
        }
        if (!formData.tempat_lahir_karyawan) {
            errors.tempat_lahir_karyawan = ["Tempat lahir wajib diisi."];
        }
        if (!formData.tgl_lahir_karyawan) {
            errors.tgl_lahir_karyawan = ["Tanggal lahir wajib diisi."];
        }

        // Kepegawaian
        if (!formData.nip_karyawan) {
            errors.nip_karyawan = ["NIP wajib diisi."];
        }
        if (!formData.status_kepegawaian) {
            errors.status_kepegawaian = ["Status kepegawaian wajib dipilih."];
        }
        if (formData.status_kepegawaian === "Lainnya" && !formData.status_kepegawaian_lainnya) {
            errors.status_kepegawaian_lainnya = ["Status kepegawaian lainnya wajib diisi."];
        }
        if (!formData.tgl_masuk) {
            errors.tgl_masuk = ["Tanggal masuk wajib diisi."];
        }

        // Kontak & Akun
        if (!formData.email_karyawan) {
            errors.email_karyawan = ["Email wajib diisi."];
        }
        if (!formData.no_hp_karyawan) {
            errors.no_hp_karyawan = ["Nomor HP wajib diisi."];
        }
        if (!formData.password_karyawan || formData.password_karyawan.length < 8) {
            errors.password_karyawan = ["Password minimal 8 karakter."];
        }
        if (formData.password_karyawan !== formData.password_karyawan_confirmation) {
            errors.password_karyawan_confirmation = ["Konfirmasi password tidak cocok."];
        }
        if (!formData.alamat_karyawan) {
            errors.alamat_karyawan = ["Alamat wajib diisi."];
        }

        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            return false;
        }
        setValidationErrors({});
        return true;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setValidationErrors({});

        if (!validateForm()) {
            alert.error("Harap periksa kembali isian formulir Anda.");
            return;
        }

        const confirmed = await alert.confirm({
            title: "Simpan Akun Karyawan",
            message: "Apakah Anda yakin data yang diisi sudah benar dan ingin menyimpan akun karyawan baru ini?",
            confirmText: "Ya, simpan",
            cancelText: "Batal",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        setIsSubmitting(true);

        const submitData = {
            ...formData,
            status_kepegawaian: formData.status_kepegawaian === "Lainnya"
                ? formData.status_kepegawaian_lainnya
                : formData.status_kepegawaian
        };

        const data = new FormData();
        Object.keys(submitData).forEach(key => {
            if (key === "status_kepegawaian_lainnya") return;
            if (submitData[key] !== null && submitData[key] !== "") {
                data.append(key, submitData[key]);
            }
        });

        if (foto) {
            data.append("foto_karyawan", foto);
        }

        try {
            await createKaryawan(data);
            sessionStorage.removeItem("formKaryawanDraft");
            alert.success("Data karyawan berhasil ditambahkan.");
            navigate("/karyawan");
        } catch (error) {
            if (error.data && error.data.errors) {
                setValidationErrors(error.data.errors);
            }
            alert.error(error.message || "Terjadi kesalahan sistem saat menyimpan data.");
            window.scrollTo(0, 0);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div style={{ padding: "0", maxWidth: "100%", margin: "0 auto" }}>
            <Card style={{ padding: "0", maxWidth: "100%", margin: "0 auto", boxShadow: "var(--elevation-1)" }}>
                <form onSubmit={handleSubmit}>
                    <CardBody style={{ padding: "2rem" }}>
                        <h3 style={{ marginBottom: "2rem", fontSize: "1.25rem", fontWeight: 600, color: "#212529", borderBottom: "2px solid var(--brand-primary-500)", paddingBottom: "8px", display: "inline-block" }}>
                            Tambah Akun Karyawan Baru
                        </h3>

                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: "24px", marginBottom: "var(--space-4)" }}>
                            
                            {/* Left Column: Personal & Education Info */}
                            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                                <h5 style={{ fontSize: "16px", color: "var(--brand-primary-500)", borderBottom: "1px solid #E0E0E0", paddingBottom: "8px", margin: "0 0 8px 0", fontWeight: 700 }}>
                                    I. Informasi Pribadi & Pendidikan
                                </h5>

                                <FormInput 
                                    label="NIK (16 Digit)" 
                                    name="nik_karyawan" 
                                    value={formData.nik_karyawan} 
                                    onChange={handleChange} 
                                    maxLength="16" 
                                    placeholder="Masukkan 16 digit NIK" 
                                    required
                                    error={validationErrors.nik_karyawan} 
                                />

                                <FormInput 
                                    label="Nama Lengkap" 
                                    name="nama_karyawan" 
                                    value={formData.nama_karyawan} 
                                    onChange={handleChange} 
                                    required 
                                    placeholder="Nama sesuai KTP" 
                                    error={validationErrors.nama_karyawan} 
                                />

                                <FormInput 
                                    label="Nama Lengkap & Gelar" 
                                    name="nama_lengkap_gelar" 
                                    value={formData.nama_lengkap_gelar} 
                                    onChange={handleChange} 
                                    placeholder="Contoh: Budi Santoso, S.Kom" 
                                    error={validationErrors.nama_lengkap_gelar} 
                                />

                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                                    <FormSelect 
                                        label="Gender"
                                        name="gender_karyawan" 
                                        value={formData.gender_karyawan} 
                                        onChange={handleChange} 
                                        required
                                        options={[
                                            { value: "L", label: "Laki-laki (L)" },
                                            { value: "P", label: "Perempuan (P)" }
                                        ]}
                                        error={validationErrors.gender_karyawan}
                                    />
                                    <FormSelect 
                                        label="Sertifikat Pendidik"
                                        name="sertifikat_pendidik" 
                                        value={formData.sertifikat_pendidik} 
                                        onChange={handleChange}
                                        options={[
                                            { value: "Ya", label: "Ya" },
                                            { value: "Tidak", label: "Tidak" }
                                        ]}
                                        error={validationErrors.sertifikat_pendidik}
                                    />
                                </div>

                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                                    <FormInput 
                                        label="Tempat Lahir" 
                                        name="tempat_lahir_karyawan" 
                                        value={formData.tempat_lahir_karyawan} 
                                        onChange={handleChange} 
                                        required
                                        placeholder="Kota lahir"
                                        error={validationErrors.tempat_lahir_karyawan}
                                    />
                                    <FormInput 
                                        label="Tanggal Lahir" 
                                        type="date" 
                                        name="tgl_lahir_karyawan" 
                                        value={formData.tgl_lahir_karyawan} 
                                        onChange={handleChange} 
                                        required
                                        error={validationErrors.tgl_lahir_karyawan}
                                    />
                                </div>

                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginTop: "8px" }}>
                                    <FormInput 
                                        label="Pendidikan Terakhir" 
                                        name="pendidikan_terakhir_karyawan" 
                                        value={formData.pendidikan_terakhir_karyawan} 
                                        onChange={handleChange} 
                                        placeholder="Contoh: S1"
                                        error={validationErrors.pendidikan_terakhir_karyawan}
                                    />
                                    <FormInput 
                                        label="Program Studi" 
                                        name="prodi_karyawan" 
                                        value={formData.prodi_karyawan} 
                                        onChange={handleChange} 
                                        placeholder="Contoh: Informatika"
                                        error={validationErrors.prodi_karyawan}
                                    />
                                </div>
                            </div>

                            {/* Right Column: Work Info & Account/Contact Info */}
                            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                                <h5 style={{ fontSize: "16px", color: "var(--brand-primary-500)", borderBottom: "1px solid #E0E0E0", paddingBottom: "8px", margin: "0 0 8px 0", fontWeight: 700 }}>
                                    II. Kepegawaian & Kontak Akun
                                </h5>

                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                                    <FormInput 
                                        label="NIP Karyawan" 
                                        name="nip_karyawan"
                                        value={formData.nip_karyawan} 
                                        onChange={handleChange} 
                                        required
                                        placeholder="Masukkan NIP" 
                                        error={validationErrors.nip_karyawan}
                                    />
                                    <FormInput 
                                        label="Tanggal Masuk" 
                                        type="date" 
                                        name="tgl_masuk" 
                                        value={formData.tgl_masuk} 
                                        onChange={handleChange} 
                                        required 
                                        error={validationErrors.tgl_masuk}
                                    />
                                </div>

                                <FormSelect 
                                    label="Status Kepegawaian"
                                    name="status_kepegawaian" 
                                    value={formData.status_kepegawaian} 
                                    onChange={handleChange} 
                                    required
                                    options={[
                                        ...statusKepegawaianOptions.map(option => ({ value: option, label: option })),
                                        { value: "Lainnya", label: "Lainnya" }
                                    ]}
                                    error={validationErrors.status_kepegawaian}
                                />
                                {formData.status_kepegawaian === "Lainnya" && (
                                    <FormInput 
                                        name="status_kepegawaian_lainnya" 
                                        value={formData.status_kepegawaian_lainnya} 
                                        onChange={handleChange} 
                                        placeholder="Sebutkan status kepegawaian..." 
                                        required 
                                        error={validationErrors.status_kepegawaian_lainnya}
                                    />
                                )}

                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                                    <FormSelect 
                                        label="Unit Kerja"
                                        name="id_unit" 
                                        value={formData.id_unit} 
                                        onChange={handleChange}
                                        required
                                        options={unitList.map(u => ({ value: String(u.id_unit), label: u.nama_unit }))}
                                        error={validationErrors.id_unit}
                                    />
                                    <FormInput 
                                        label="Golongan" 
                                        name="golongan_karyawan" 
                                        value={formData.golongan_karyawan} 
                                        onChange={handleChange} 
                                        placeholder="Contoh: IIIA"
                                        error={validationErrors.golongan_karyawan}
                                    />
                                </div>

                                <FormSelect 
                                    label="Jabatan Fungsional"
                                    name="jabatan_fungsional" 
                                    value={formData.jabatan_fungsional} 
                                    onChange={handleChange}
                                    options={jabatanList.map(j => ({ value: j.deskripsi_jabatan, label: j.deskripsi_jabatan }))}
                                    error={validationErrors.jabatan_fungsional}
                                />

                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                                    <FormInput 
                                        label="Email" 
                                        type="email" 
                                        name="email_karyawan" 
                                        value={formData.email_karyawan} 
                                        onChange={handleChange} 
                                        required 
                                        placeholder="email@example.com"
                                        error={validationErrors.email_karyawan}
                                    />
                                    <FormInput 
                                        label="No. HP" 
                                        name="no_hp_karyawan" 
                                        value={formData.no_hp_karyawan} 
                                        onChange={handleChange} 
                                        required 
                                        maxLength="15" 
                                        placeholder="0812xxxxxx"
                                        error={validationErrors.no_hp_karyawan}
                                    />
                                </div>

                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                                    <FormInput 
                                        label="Password Akun" 
                                        type="password" 
                                        name="password_karyawan" 
                                        value={formData.password_karyawan} 
                                        onChange={handleChange} 
                                        required 
                                        placeholder="Min 8 karakter"
                                        error={validationErrors.password_karyawan}
                                    />
                                    <FormInput 
                                        label="Konfirmasi Password" 
                                        type="password" 
                                        name="password_karyawan_confirmation" 
                                        value={formData.password_karyawan_confirmation} 
                                        onChange={handleChange} 
                                        required 
                                        placeholder="Ulangi password"
                                        error={validationErrors.password_karyawan_confirmation}
                                    />
                                </div>
                            </div>
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginTop: "16px" }}>
                            <FormTextarea 
                                label="Alamat Lengkap"
                                name="alamat_karyawan" 
                                value={formData.alamat_karyawan} 
                                onChange={handleChange} 
                                required
                                rows={2} 
                                placeholder="Alamat tinggal saat ini sesuai KTP/domisili"
                                error={validationErrors.alamat_karyawan}
                            />

                            <FormFileInput 
                                label="Unggah Foto Profil"
                                id="foto_karyawan"
                                accept=".jpg,.jpeg,.png" 
                                onChange={e => setFoto(e.target.files[0])} 
                                helperText="Format file: JPG, PNG. Ukuran file maksimal: 2MB"
                                error={validationErrors.foto_karyawan}
                            />
                        </div>
                    </CardBody>

                    <CardFooter style={{ padding: "1.5rem 2rem", display: "flex", justifyContent: "flex-end", gap: "12px" }}>
                        <Button type="button" variant="outline" onClick={() => navigate("/karyawan")}>
                            Batal
                        </Button>
                        <Button type="submit" variant="primary" disabled={isSubmitting}>
                            {isSubmitting ? "Menyimpan Akun..." : "Simpan Akun Karyawan"}
                        </Button>
                    </CardFooter>
                </form>
            </Card>
        </div>
    );
}

export default CreateKaryawan;
