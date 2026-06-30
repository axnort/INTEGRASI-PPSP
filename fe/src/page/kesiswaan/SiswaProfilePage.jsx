import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";
import {
    changePasswordSiswa,
    downloadSiswaKartuPelajar,
    getSiswaPasFotoPreview,
    getSiswaProfile,
} from "../../api/kesiswaan/siswa-auth-api.js";
import { Card, CardBody } from "../../components/ui/Card.jsx";
import Button from "../../components/ui/Button.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import Modal from "../../components/ui/Modal.jsx";
import { useSiswaAlumniAuth } from "../../context/SiswaAlumniAuthContext.jsx";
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
        transition: {
            type: "spring",
            stiffness: 100,
            damping: 15,
        },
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

const getInitials = (name = "Siswa") => {
    const words = String(name).trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return "S";

    return words.slice(0, 2).map((word) => word[0]).join("").toUpperCase();
};

const buildAddress = (alamat = {}) => {
    return [
        alamat.jalan,
        alamat.kelurahan,
        alamat.kecamatan,
        alamat.kota_kabupaten,
        alamat.provinsi,
    ].filter(Boolean).join(", ") || "-";
};

function ProfileField({ label, value, isMonospace = false, isLink = false, href = "#" }) {
    return (
        <div className="d-flex flex-column border-bottom border-light pb-2">
            <span className="text-secondary small fw-medium mb-1" style={{ fontSize: "12px" }}>{label}</span>
            {isLink && value ? (
                <a
                    href={href}
                    className="text-primary fw-bold text-decoration-none hover-underline text-truncate"
                    style={{ fontSize: "14px" }}
                >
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

const SiswaProfilePage = () => {
    const { user: siswa, actorType, loading, fetchUserData } = useSiswaAlumniAuth();
    const alert = useAlert();
    const [profile, setProfile] = useState(null);
    const [photoUrl, setPhotoUrl] = useState("");
    const [isLoadingProfile, setIsLoadingProfile] = useState(true);
    const [profileError, setProfileError] = useState("");
    const [activeTab, setActiveTab] = useState("profil");
    const [isGeneratingCard, setIsGeneratingCard] = useState(false);
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
    const [passwordFormData, setPasswordFormData] = useState({
        password_lama: "",
        password_baru: "",
        password_baru_confirmation: "",
    });
    const [isPasswordSubmitting, setIsPasswordSubmitting] = useState(false);
    const [validationErrors, setValidationErrors] = useState({});
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    useEffect(() => {
        let objectUrl = "";
        let isMounted = true;

        const fetchProfile = async () => {
            setIsLoadingProfile(true);
            setProfileError("");

            try {
                const [profileResponse, photoBlob] = await Promise.all([
                    getSiswaProfile(),
                    getSiswaPasFotoPreview(),
                ]);

                if (!isMounted) return;

                setProfile(profileResponse.data);

                if (photoBlob) {
                    objectUrl = URL.createObjectURL(photoBlob);
                    setPhotoUrl(objectUrl);
                }
            } catch (error) {
                if (isMounted) {
                    setProfileError(error.message || "Profil siswa gagal dimuat.");
                }
            } finally {
                if (isMounted) {
                    setIsLoadingProfile(false);
                }
            }
        };

        fetchProfile();

        return () => {
            isMounted = false;
            if (objectUrl) {
                URL.revokeObjectURL(objectUrl);
            }
        };
    }, []);

    const displayProfile = profile || siswa || {};
    const siswaName = displayProfile.nama || displayProfile.nama_siswa_tetap || displayProfile.nama_siswa || "Siswa";
    const siswaNisn = displayProfile.nisn || displayProfile.nisn_siswa || "-";
    const kelasAktif = displayProfile.kelas_aktif || {};
    const programKeahlian = displayProfile.program_keahlian || {};
    const programKeahlianName = programKeahlian.nama || programKeahlian.NAMA_PROG_KEAHLIAN || displayProfile.program_keahlian_nama || "-";
    const alamat = displayProfile.alamat || {};
    const initials = useMemo(() => getInitials(siswaName), [siswaName]);
    const tempatTanggalLahir = [
        displayProfile.tempat_lahir,
        displayProfile.tanggal_lahir ? formatDate(displayProfile.tanggal_lahir) : null,
    ].filter(Boolean).join(", ") || "-";
    const rtRw = alamat.rt || alamat.rw ? [alamat.rt, alamat.rw].filter(Boolean).join(" / ") : "-";

    const handleDownloadStudentCard = async () => {
        if (!profile || isGeneratingCard) return;

        setIsGeneratingCard(true);

        try {
            const { blob, filename } = await downloadSiswaKartuPelajar();
            const downloadUrl = URL.createObjectURL(blob);
            const anchor = document.createElement("a");

            anchor.href = downloadUrl;
            anchor.download = filename;
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            URL.revokeObjectURL(downloadUrl);
        } catch (error) {
            alert.error(error.message || "Kartu pelajar gagal dicetak.");
        } finally {
            setIsGeneratingCard(false);
        }
    };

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
            await changePasswordSiswa(passwordFormData);
            await fetchUserData?.();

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

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="w-10 h-10 border-4 border-brand-primary-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    if (!siswa || actorType !== "siswa") {
        return <Navigate to="/siswa/login" replace />;
    }

    if (isLoadingProfile) {
        return (
            <div className="d-flex justify-content-center align-items-center py-5">
                <div className="spinner-border spinner-border-sm text-primary me-2" role="status">
                    <span className="visually-hidden">Memuat...</span>
                </div>
                <span className="text-muted small">Memuat profil siswa...</span>
            </div>
        );
    }

    return (
        <motion.div
            initial="hidden"
            animate="visible"
            variants={containerVariants}
            className="pb-5 w-100"
        >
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
                                    <div
                                        style={{
                                            height: "110px",
                                            background: "linear-gradient(135deg, var(--brand-primary-500) 0%, #1e3a8a 100%)",
                                            borderTopLeftRadius: "8px",
                                            borderTopRightRadius: "8px",
                                        }}
                                    />
                                    <div style={{ marginTop: "-55px" }} className="position-relative z-2 d-flex justify-content-center">
                                        {photoUrl ? (
                                            <img
                                                src={photoUrl}
                                                alt="Pas foto siswa"
                                                className="rounded-circle border border-4 border-white shadow object-fit-cover bg-white"
                                                style={{ width: "110px", height: "110px" }}
                                            />
                                        ) : (
                                            <div
                                                className="rounded-circle border border-4 border-white shadow bg-light d-inline-flex align-items-center justify-content-center text-secondary"
                                                style={{ width: "110px", height: "110px" }}
                                            >
                                                <span className="fw-bold text-primary" style={{ fontSize: "2rem" }}>{initials}</span>
                                            </div>
                                        )}
                                    </div>

                                    <h5 className="mt-3 mb-1 fw-bold text-dark px-3">{siswaName}</h5>
                                    <p className="text-secondary mb-2 small font-monospace">{siswaNisn}</p>

                                    <div className="d-flex justify-content-center flex-wrap gap-1 px-3 mb-3">
                                        {programKeahlianName && programKeahlianName !== "-" && (
                                            <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-1 text-xs">
                                                {programKeahlianName}
                                            </span>
                                        )}
                                        {kelasAktif.kode_kelas && (
                                            <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-1 text-xs">
                                                {kelasAktif.kode_kelas}
                                            </span>
                                        )}
                                    </div>

                                    <div className="px-4 mt-4 d-flex flex-column gap-2">
                                        <Button
                                            onClick={handleDownloadStudentCard}
                                            disabled={isGeneratingCard}
                                            className="w-100 d-flex justify-content-center align-items-center gap-2"
                                            style={{ borderRadius: "8px" }}
                                        >
                                            <i className={`bi ${isGeneratingCard ? "bi-hourglass-split" : "bi-person-badge"}`}></i>
                                            {isGeneratingCard ? "Menyiapkan PDF..." : "Cetak Kartu Pelajar"}
                                        </Button>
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
                                        { key: "profil", label: "Profil Siswa", icon: "bi-person-vcard" },
                                        { key: "alamat", label: "Alamat Siswa", icon: "bi-geo-alt-fill" },
                                    ].map((tab) => (
                                        <li className="nav-item" role="presentation" key={tab.key}>
                                            <button
                                                className={`nav-link fw-bold d-flex align-items-center gap-2 px-3 py-2.5 border-0 ${activeTab === tab.key ? "text-primary active" : "text-secondary bg-transparent"}`}
                                                onClick={() => setActiveTab(tab.key)}
                                                type="button"
                                                style={{
                                                    borderRadius: "0",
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
                                            <h5 className="mb-0 fw-bold text-dark" style={{ fontSize: "15px" }}>Profil Siswa</h5>
                                        </div>
                                        <div className="row g-3" style={{ gap: 0 }}>
                                            <div className="col-12 col-md-6">
                                                <div className="d-flex flex-column gap-3">
                                                    <ProfileField label="NISN" value={siswaNisn} isMonospace />
                                                    <ProfileField label="Nama Siswa" value={siswaName} />
                                                    <ProfileField label="Program Keahlian" value={programKeahlianName} />
                                                    <ProfileField label="Kode Kelas" value={kelasAktif.kode_kelas} />
                                                    <ProfileField label="Tempat, Tanggal Lahir" value={tempatTanggalLahir} />
                                                </div>
                                            </div>
                                            <div className="col-12 col-md-6">
                                                <div className="d-flex flex-column gap-3">
                                                    <ProfileField label="Gender" value={getGenderLabel(displayProfile.gender)} />
                                                    <ProfileField label="Golongan Darah" value={displayProfile.golongan_darah} />
                                                    <ProfileField label="Nomor HP" value={displayProfile.no_hp} />
                                                    <ProfileField label="Email" value={displayProfile.email} isLink href={`mailto:${displayProfile.email}`} />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {activeTab === "alamat" && (
                                    <div>
                                        <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom border-light">
                                            <i className="bi bi-geo-alt-fill text-primary fs-5"></i>
                                            <h5 className="mb-0 fw-bold text-dark" style={{ fontSize: "15px" }}>Alamat Siswa</h5>
                                        </div>
                                        <div className="row g-3" style={{ gap: 0 }}>
                                            <div className="col-12 col-md-6">
                                                <div className="d-flex flex-column gap-3">
                                                    <ProfileField label="Alamat Lengkap" value={buildAddress(alamat)} />
                                                    <ProfileField label="RT / RW" value={rtRw} />
                                                </div>
                                            </div>
                                            <div className="col-12 col-md-6">
                                                <div className="d-flex flex-column gap-3">
                                                    <ProfileField label="Kode Pos" value={alamat.kode_pos} />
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
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsPasswordModalOpen(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            form="siswaPasswordForm"
                            disabled={isPasswordSubmitting}
                        >
                            {isPasswordSubmitting ? "Menyimpan..." : "Simpan Password"}
                        </Button>
                    </>
                }
            >
                <form id="siswaPasswordForm" onSubmit={submitPassword}>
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

                    <FormInput
                        label="Password Lama"
                        type="password"
                        id="password_lama"
                        name="password_lama"
                        value={passwordFormData.password_lama}
                        onChange={handlePasswordChange}
                        required
                        placeholder="Masukkan password saat ini"
                        error={validationErrors.password_lama}
                    />
                    <FormInput
                        label="Password Baru"
                        type="password"
                        id="password_baru"
                        name="password_baru"
                        value={passwordFormData.password_baru}
                        onChange={handlePasswordChange}
                        required
                        placeholder="Buat password baru"
                        error={validationErrors.password_baru}
                    />
                    <FormInput
                        label="Konfirmasi Password Baru"
                        type="password"
                        id="password_baru_confirmation"
                        name="password_baru_confirmation"
                        value={passwordFormData.password_baru_confirmation}
                        onChange={handlePasswordChange}
                        required
                        placeholder="Ketik ulang password baru"
                        error={validationErrors.password_baru_confirmation}
                    />
                </form>
            </Modal>
        </motion.div>
    );
};

export default SiswaProfilePage;
