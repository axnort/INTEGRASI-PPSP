import { useEffect, useMemo, useState } from "react";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";
import {
    changePasswordCalonSiswa,
    getCalonSiswaPendaftaran,
} from "../../api/kesiswaan/calon-siswa-auth-api.js";
import { Card, CardBody } from "../../components/ui/Card.jsx";
import Button from "../../components/ui/Button.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import Modal from "../../components/ui/Modal.jsx";
import { useCalonSiswaAuth } from "../../context/CalonSiswaAuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";

const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: { staggerChildren: 0.1 },
    },
};

const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
        y: 0,
        opacity: 1,
        transition: { type: "spring", stiffness: 100, damping: 15 },
    },
};

const formatDate = (value) => {
    if (!value) return "-";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
};

const getGenderLabel = (value) => {
    if (value === "L") return "Laki-laki";
    if (value === "P") return "Perempuan";
    return value || "-";
};

const getInitials = (name = "Calon Siswa") => {
    const words = String(name).trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return "CS";

    return words.slice(0, 2).map((word) => word[0]).join("").toUpperCase();
};

const buildAddress = (profile = {}) => {
    return [
        profile.alamat_jalan_calon,
        profile.kelurahan_calon,
        profile.kecamatan_calon,
        profile.kota_kab_calon,
        profile.provinsi_calon,
    ].filter(Boolean).join(", ") || "-";
};

function ProfileField({ label, value, isMonospace = false, isLink = false, href = "#" }) {
    return (
        <div className="d-flex flex-column border-bottom border-light pb-2">
            <span className="text-secondary small fw-medium mb-1" style={{ fontSize: "12px" }}>{label}</span>
            {isLink && value ? (
                <a href={href} className="text-primary fw-bold text-decoration-none hover-underline text-truncate" style={{ fontSize: "14px" }}>
                    {value}
                </a>
            ) : (
                <span className={`text-dark fw-bold ${isMonospace ? "font-monospace" : ""}`} style={{ fontSize: "14px" }}>
                    {value || "-"}
                </span>
            )}
        </div>
    );
}

const CalonSiswaProfilePage = () => {
    const { calonSiswa, fetchCalonSiswaData } = useCalonSiswaAuth();
    const alert = useAlert();
    const [profile, setProfile] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [profileError, setProfileError] = useState("");
    const [activeTab, setActiveTab] = useState("profil");
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
    const [isPasswordSubmitting, setIsPasswordSubmitting] = useState(false);
    const [passwordFormData, setPasswordFormData] = useState({
        password_lama: "",
        password_baru: "",
        password_baru_confirmation: "",
    });
    const [validationErrors, setValidationErrors] = useState({});
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    useEffect(() => {
        let isMounted = true;

        const loadProfile = async () => {
            setIsLoading(true);
            setProfileError("");

            try {
                const response = await getCalonSiswaPendaftaran();
                if (isMounted) {
                    setProfile(response.data);
                }
            } catch (error) {
                if (isMounted) {
                    setProfileError(error.message || "Profil calon siswa gagal dimuat.");
                    alert.error(error.message || "Profil calon siswa gagal dimuat.");
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        loadProfile();

        return () => {
            isMounted = false;
        };
    }, [alert]);

    const displayProfile = profile || calonSiswa || {};
    const calonName = displayProfile.nama_calon || displayProfile.nama || "Calon Siswa";
    const calonNisn = displayProfile.nisn_calon || displayProfile.nisn || "-";
    const tahunAjaran = displayProfile.tahun_ajaran
        ? [displayProfile.tahun_ajaran.ta, displayProfile.tahun_ajaran.semester].filter(Boolean).join(" - ")
        : displayProfile.kode_ta;
    const tempatTanggalLahir = [
        displayProfile.tempat_lahir_calon,
        displayProfile.tgl_lahir_calon ? formatDate(displayProfile.tgl_lahir_calon) : null,
    ].filter(Boolean).join(", ") || "-";
    const initials = useMemo(() => getInitials(calonName), [calonName]);
    const rtRw = displayProfile.rt_calon || displayProfile.rw_calon
        ? [displayProfile.rt_calon, displayProfile.rw_calon].filter(Boolean).join(" / ")
        : "-";

    const handlePasswordChange = (event) => {
        setPasswordFormData((previous) => ({
            ...previous,
            [event.target.name]: event.target.value,
        }));
    };

    const submitPassword = async (event) => {
        event.preventDefault();
        setValidationErrors({});
        setErrorMsg("");
        setSuccessMsg("");

        const confirmed = await alert.confirm({
            title: "Ubah Password",
            message: "Apakah Anda yakin ingin mengubah password?",
            confirmText: "Ya, Ubah",
        });

        if (!confirmed) return;

        setIsPasswordSubmitting(true);

        try {
            await changePasswordCalonSiswa(passwordFormData);
            await fetchCalonSiswaData?.();

            alert.success("Password berhasil diubah");
            setSuccessMsg("Password berhasil diubah.");
            setPasswordFormData({
                password_lama: "",
                password_baru: "",
                password_baru_confirmation: "",
            });

            setTimeout(() => {
                setIsPasswordModalOpen(false);
                setSuccessMsg("");
            }, 1500);
        } catch (error) {
            if (error.data?.errors) {
                setValidationErrors(error.data.errors);
            }

            setErrorMsg(error.message || "Terjadi kesalahan sistem saat menghubungi server.");
        } finally {
            setIsPasswordSubmitting(false);
        }
    };

    if (isLoading) {
        return (
            <div className="d-flex justify-content-center align-items-center py-5">
                <div className="spinner-border spinner-border-sm text-primary me-2" role="status">
                    <span className="visually-hidden">Memuat...</span>
                </div>
                <span className="text-muted small">Memuat profil calon siswa...</span>
            </div>
        );
    }

    return (
        <motion.div initial="hidden" animate="visible" variants={containerVariants} className="pb-5 w-100">
            {profileError && (
                <div className="alert alert-danger py-2 mb-3 text-sm">
                    <i className="bi bi-exclamation-triangle me-2"></i>
                    {profileError}
                </div>
            )}

            <div className="row g-4" style={{ gap: 0 }}>
                <div className="col-12 col-lg-4">
                    <motion.div variants={itemVariants}>
                        <Card className="shadow-sm border-0" style={{ borderRadius: "8px", overflow: "hidden" }}>
                            <CardBody className="p-0">
                                <div className="position-relative text-center pb-4">
                                    <div style={{ height: "110px", background: "linear-gradient(135deg, var(--brand-primary-500) 0%, #1e3a8a 100%)", borderTopLeftRadius: "8px", borderTopRightRadius: "8px" }} />
                                    <div style={{ marginTop: "-55px" }} className="position-relative z-2 d-flex justify-content-center">
                                        <div className="rounded-circle border border-4 border-white shadow bg-light d-inline-flex align-items-center justify-content-center text-secondary" style={{ width: "110px", height: "110px" }}>
                                            <span className="fw-bold text-primary" style={{ fontSize: "2rem" }}>{initials}</span>
                                        </div>
                                    </div>

                                    <h5 className="mt-3 mb-1 fw-bold text-dark px-3">{calonName}</h5>
                                    <p className="text-secondary mb-2 small font-monospace">{calonNisn}</p>

                                    <div className="px-4 mt-4">
                                        <Button
                                            onClick={() => setIsPasswordModalOpen(true)}
                                            variant="outline"
                                            className="w-100 d-flex justify-content-center align-items-center gap-2"
                                            style={{ borderRadius: "8px" }}
                                        >
                                            <i className="bi bi-key-fill"></i>
                                            Ubah Password
                                        </Button>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </motion.div>
                </div>

                <div className="col-12 col-lg-8">
                    <motion.div variants={itemVariants}>
                        <Card className="shadow-sm border-0" style={{ borderRadius: "8px" }}>
                            <div className="card-header bg-white border-bottom-0 p-0">
                                <ul className="nav nav-tabs px-3 pt-2 border-bottom-0" role="tablist">
                                    {[
                                        { key: "profil", label: "Profil Calon Siswa", icon: "bi-person-vcard" },
                                        { key: "alamat", label: "Alamat Calon Siswa", icon: "bi-geo-alt-fill" },
                                        { key: "orangtua", label: "Orang Tua/Wali", icon: "bi-people-fill" },
                                    ].map((tab) => (
                                        <li className="nav-item" role="presentation" key={tab.key}>
                                            <button
                                                className={`nav-link fw-bold d-flex align-items-center gap-2 px-3 py-2.5 border-0 ${activeTab === tab.key ? "text-primary active" : "text-secondary bg-transparent"}`}
                                                onClick={() => setActiveTab(tab.key)}
                                                type="button"
                                                style={{
                                                    borderRadius: 0,
                                                    borderBottom: activeTab === tab.key ? "3px solid var(--brand-primary-500)" : "3px solid transparent",
                                                    color: activeTab === tab.key ? "var(--brand-primary-600)" : "#64748b",
                                                    fontSize: "15px",
                                                }}
                                            >
                                                <i className={`bi ${tab.icon}`}></i>
                                                {tab.label}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <CardBody className="p-4 bg-white" style={{ borderTop: "1px solid #f1f5f9" }}>
                                {activeTab === "profil" && (
                                    <div>
                                        <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom border-light">
                                            <i className="bi bi-person-vcard text-primary fs-5"></i>
                                            <h5 className="mb-0 fw-bold text-dark" style={{ fontSize: "15px" }}>Profil Calon Siswa</h5>
                                        </div>
                                        <div className="row g-3" style={{ gap: 0 }}>
                                            <div className="col-12 col-md-6">
                                                <div className="d-flex flex-column gap-3">
                                                    <ProfileField label="Nama Calon Siswa" value={calonName} />
                                                    <ProfileField label="NISN" value={calonNisn} isMonospace />
                                                    <ProfileField label="NIK" value={displayProfile.nik_calon} isMonospace />
                                                    <ProfileField label="Tempat, Tanggal Lahir" value={tempatTanggalLahir} />
                                                    <ProfileField label="Gender" value={getGenderLabel(displayProfile.gender_calon)} />
                                                </div>
                                            </div>
                                            <div className="col-12 col-md-6">
                                                <div className="d-flex flex-column gap-3">
                                                    <ProfileField label="Tahun Ajaran" value={tahunAjaran} />
                                                    <ProfileField label="Golongan Darah" value={displayProfile.goldar_calon} />
                                                    <ProfileField label="Nomor HP" value={displayProfile.no_hp_calon} />
                                                    <ProfileField label="Email" value={displayProfile.email_calon_siswa || displayProfile.email} isLink href={`mailto:${displayProfile.email_calon_siswa || displayProfile.email}`} />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {activeTab === "alamat" && (
                                    <div>
                                        <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom border-light">
                                            <i className="bi bi-geo-alt-fill text-primary fs-5"></i>
                                            <h5 className="mb-0 fw-bold text-dark" style={{ fontSize: "15px" }}>Alamat Calon Siswa</h5>
                                        </div>
                                        <div className="row g-3" style={{ gap: 0 }}>
                                            <div className="col-12 col-md-6">
                                                <div className="d-flex flex-column gap-3">
                                                    <ProfileField label="Alamat Lengkap" value={buildAddress(displayProfile)} />
                                                    <ProfileField label="RT / RW" value={rtRw} />
                                                    <ProfileField label="Kode Pos" value={displayProfile.kode_pos_calon} />
                                                </div>
                                            </div>
                                            <div className="col-12 col-md-6">
                                                <div className="d-flex flex-column gap-3">
                                                    <ProfileField label="Status Tinggal" value={displayProfile.status_tinggal} />
                                                    <ProfileField label="Jarak Rumah" value={displayProfile.jarak_rumah} />
                                                    <ProfileField label="Transportasi" value={displayProfile.jenis_transportasi} />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {activeTab === "orangtua" && (
                                    <div>
                                        <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom border-light">
                                            <i className="bi bi-people-fill text-primary fs-5"></i>
                                            <h5 className="mb-0 fw-bold text-dark" style={{ fontSize: "15px" }}>Orang Tua/Wali</h5>
                                        </div>
                                        <div className="row g-3" style={{ gap: 0 }}>
                                            <div className="col-12 col-md-6">
                                                <div className="d-flex flex-column gap-3">
                                                    <ProfileField label="Nama Ayah" value={displayProfile.nama_ayah} />
                                                    <ProfileField label="Pekerjaan Ayah" value={displayProfile.pekerjaan_ayah} />
                                                    <ProfileField label="Nama Ibu" value={displayProfile.nama_ibu} />
                                                    <ProfileField label="Pekerjaan Ibu" value={displayProfile.pekerjaan_ibu} />
                                                </div>
                                            </div>
                                            <div className="col-12 col-md-6">
                                                <div className="d-flex flex-column gap-3">
                                                    <ProfileField label="Nama Wali" value={displayProfile.nama_wali} />
                                                    <ProfileField label="Pekerjaan Wali" value={displayProfile.pekerjaan_wali} />
                                                    <ProfileField label="Alamat Wali" value={displayProfile.alamat_wali} />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </CardBody>
                        </Card>
                    </motion.div>
                </div>
            </div>

            <Modal
                isOpen={isPasswordModalOpen}
                onClose={() => setIsPasswordModalOpen(false)}
                title="Ubah Password"
                subtitle="Pastikan password baru Anda kuat dan tidak mudah ditebak."
                maxWidth="450px"
                footer={
                    <>
                        <Button type="button" variant="outline" onClick={() => setIsPasswordModalOpen(false)}>
                            Batal
                        </Button>
                        <Button type="submit" form="calonSiswaPasswordForm" disabled={isPasswordSubmitting}>
                            {isPasswordSubmitting ? "Menyimpan..." : "Simpan Password"}
                        </Button>
                    </>
                }
            >
                <form id="calonSiswaPasswordForm" onSubmit={submitPassword}>
                    {errorMsg && (
                        <div className="p-2 text-sm text-danger bg-danger-subtle border border-danger-subtle rounded-lg flex items-start gap-2 mb-3">
                            <i className="bi bi-exclamation-triangle-fill"></i>
                            <span>{errorMsg}</span>
                        </div>
                    )}
                    {successMsg && (
                        <div className="p-2 text-sm text-success bg-success-subtle border border-success-subtle rounded-lg flex items-start gap-2 mb-3">
                            <i className="bi bi-check-circle-fill"></i>
                            <span>{successMsg}</span>
                        </div>
                    )}

                    <FormInput label="Password Lama" type="password" id="password_lama" name="password_lama" value={passwordFormData.password_lama} onChange={handlePasswordChange} required placeholder="Masukkan password saat ini" error={validationErrors.password_lama} />
                    <FormInput label="Password Baru" type="password" id="password_baru" name="password_baru" value={passwordFormData.password_baru} onChange={handlePasswordChange} required placeholder="Buat password baru" error={validationErrors.password_baru} />
                    <FormInput label="Konfirmasi Password Baru" type="password" id="password_baru_confirmation" name="password_baru_confirmation" value={passwordFormData.password_baru_confirmation} onChange={handlePasswordChange} required placeholder="Ketik ulang password baru" error={validationErrors.password_baru_confirmation} />
                </form>
            </Modal>
        </motion.div>
    );
};

export default CalonSiswaProfilePage;
