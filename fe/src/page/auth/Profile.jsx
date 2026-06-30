import { useAuth } from "../../context/AuthContext.jsx";
import { Navigate } from "react-router";
import { changePassword } from "../../api/karyawan-api.js";
import { useState } from "react";
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from "framer-motion";

// Reusable Premium UI Components
import { Card, CardBody } from "../../components/ui/Card.jsx";
import Button from "../../components/ui/Button.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import Modal from "../../components/ui/Modal.jsx";
import { useAlert } from "../../hooks/useAlert.js";

const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.1
        }
    }
};

const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
        y: 0,
        opacity: 1,
        transition: {
            type: "spring",
            stiffness: 100,
            damping: 15
        }
    }
};

function ProfileField({ label, value, isMonospace = false, isLink = false, href = "#" }) {
    return (
        <div className="d-flex flex-column border-bottom border-light pb-2">
            <span className="text-secondary small fw-medium mb-1" style={{ fontSize: '12px' }}>{label}</span>
            {isLink && value ? (
                <a href={href} className="text-primary fw-bold text-decoration-none hover-underline text-truncate" style={{ fontSize: '14px' }}>
                    {value}
                </a>
            ) : (
                <span className={`text-dark fw-bold ${isMonospace ? 'font-monospace' : ''}`} style={{ fontSize: '14px' }}>
                    {value || '-'}
                </span>
            )}
        </div>
    );
}

function Profile() {
    const { user, loading } = useAuth();
    const STORAGE_URL = import.meta.env.VITE_STORAGE_URL || import.meta.env.STORAGE_URL || "http://127.0.0.1:8000/storage";

    const alert = useAlert();
    const [activeTab, setActiveTab] = useState("kepegawaian");
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
    const [passwordFormData, setPasswordFormData] = useState({ password_lama: "", password_baru: "", password_baru_confirmation: "" });
    const [isPasswordSubmitting, setIsPasswordSubmitting] = useState(false);
    const [validationErrors, setValidationErrors] = useState({});
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
            <div className="w-10 h-10 border-4 border-brand-primary-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
    );
    if (!user) return <Navigate to="/login" replace />;

    const handlePasswordChange = (e) => {
        setPasswordFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const submitPassword = async (e) => {
        e.preventDefault();
        setValidationErrors({});
        setErrorMsg("");
        setSuccessMsg("");
        setIsPasswordSubmitting(true);

        const confirm = await alert.confirm({
            title: "Ubah Password",
            message: "Apakah Anda yakin ingin mengubah password?",
            confirmText: "Ya, Ubah"
        })

        try {
            await changePassword(
                passwordFormData.password_lama,
                passwordFormData.password_baru,
                passwordFormData.password_baru_confirmation
            );

            alert.success("Password berhasil diubah");

            setSuccessMsg("Password berhasil diubah.");
            setPasswordFormData({ password_lama: "", password_baru: "", password_baru_confirmation: "" });
            setTimeout(() => {
                setIsPasswordModalOpen(false);
                setSuccessMsg("");
            }, 2000);
        } catch (error) {
            if (error.data && error.data.errors) {
                setValidationErrors(error.data.errors);
            }
            setErrorMsg(error.message || "Terjadi kesalahan sistem saat menghubungi server.");
        } finally {
            setIsPasswordSubmitting(false);
        }
    };

    return (
        <motion.div
            initial="hidden"
            animate="visible"
            variants={containerVariants}
            className="pb-5 w-100"
        >
            <div className="row g-4" style={{ gap: 0 }}>
                {/* Right Column - Profile Card */}
                <div className="col-12 col-lg-4">
                    <motion.div variants={itemVariants}>
                        <Card className="shadow-sm border-0" style={{ borderRadius: '8px', overflow: 'hidden' }}>
                            <CardBody className="p-0">
                                <div className="position-relative text-center pb-4">
                                    {/* Cover Banner */}
                                    <div 
                                        style={{ 
                                            height: '110px', 
                                            backgroundImage: 'linear-gradient(135deg, rgba(30, 58, 138, 0.75) 0%, rgba(2, 6, 23, 0.85) 100%), url(/images/profilebg.jpeg)',
                                            backgroundSize: 'cover',
                                            backgroundPosition: 'center',
                                            borderTopLeftRadius: '8px', 
                                            borderTopRightRadius: '8px' 
                                        }} 
                                    />
                                    {/* Avatar overlapping cover */}
                                    <div style={{ marginTop: '-55px' }} className="position-relative z-2">
                                        {user.link_foto_karyawan ? (
                                            <img
                                                src={`${STORAGE_URL.replace(/\/$/, '')}/${user.link_foto_karyawan.replace(/^\//, '')}`}
                                                alt="Foto Karyawan"
                                                className="rounded-circle border border-4 border-white shadow object-fit-cover bg-white mx-auto d-block"
                                                style={{ width: '110px', height: '110px' }}
                                            />
                                        ) : (
                                            <div
                                                className="rounded-circle border border-4 border-white shadow bg-light d-inline-flex align-items-center justify-content-center text-secondary mx-auto"
                                                style={{ width: '110px', height: '110px' }}
                                            >
                                                <i className="bi bi-person-fill" style={{ fontSize: '3.5rem', opacity: 0.5 }}></i>
                                            </div>
                                        )}
                                    </div>
                                    
                                    {/* Employee details */}
                                    <h5 className="mt-3 mb-1 fw-bold text-dark px-3">{user.nama_lengkap_gelar || user.nama_karyawan || 'Tanpa Nama'}</h5>
                                    <p className="text-secondary mb-2 small font-monospace">{user.nip_karyawan}</p>
                                    
                                    <div className="d-flex justify-content-center flex-wrap gap-1 px-3 mb-3">
                                        {user.unit?.nama_unit && (
                                            <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-1 text-xs">
                                                {user.unit.nama_unit}
                                            </span>
                                        )}
                                        {user.status_kepegawaian && (
                                            <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-1 text-xs">
                                                {user.status_kepegawaian}
                                            </span>
                                        )}
                                    </div>

                                    <div className="px-4 mt-4">
                                        <Button
                                            onClick={() => setIsPasswordModalOpen(true)}
                                            variant="outline"
                                            className="w-100 d-flex justify-content-center align-items-center gap-2"
                                            style={{ borderRadius: '8px' }}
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

                {/* Left Column - Tabbed Details Card */}
                <div className="col-12 col-lg-8">
                    <motion.div variants={itemVariants}>
                        <Card className="shadow-sm border-0" style={{ borderRadius: '8px' }}>
                            <div className="card-header bg-white border-bottom-0 p-0">
                                <ul className="nav nav-tabs px-3 pt-2 border-bottom-0" role="tablist">
                                    <li className="nav-item" role="presentation">
                                        <button
                                            className={`nav-link fw-bold d-flex align-items-center gap-2 px-3 py-2.5 border-0 ${activeTab === 'kepegawaian' ? 'text-primary active' : 'text-secondary bg-transparent'}`}
                                            onClick={() => setActiveTab('kepegawaian')}
                                            type="button"
                                            style={{
                                                borderRadius: '0',
                                                borderBottom: activeTab === 'kepegawaian' ? '3px solid var(--brand-primary-500)' : '3px solid transparent',
                                                color: activeTab === 'kepegawaian' ? 'var(--brand-primary-600)' : '#64748b',
                                                fontSize: '15px'
                                            }}
                                        >
                                            <i className="bi bi-card-list"></i>
                                            Data Kepegawaian
                                        </button>
                                    </li>
                                    <li className="nav-item" role="presentation">
                                        <button
                                            className={`nav-link fw-bold d-flex align-items-center gap-2 px-3 py-2.5 border-0 ${activeTab === 'pribadi' ? 'text-primary active' : 'text-secondary bg-transparent'}`}
                                            onClick={() => setActiveTab('pribadi')}
                                            type="button"
                                            style={{
                                                borderRadius: '0',
                                                borderBottom: activeTab === 'pribadi' ? '3px solid var(--brand-primary-500)' : '3px solid transparent',
                                                color: activeTab === 'pribadi' ? 'var(--brand-primary-600)' : '#64748b',
                                                fontSize: '15px'
                                            }}
                                        >
                                            <i className="bi bi-person-fill-exclamation"></i>
                                            Data Pribadi
                                        </button>
                                    </li>
                                    <li className="nav-item" role="presentation">
                                        <button
                                            className={`nav-link fw-bold d-flex align-items-center gap-2 px-3 py-2.5 border-0 ${activeTab === 'riwayat' ? 'text-primary active' : 'text-secondary bg-transparent'}`}
                                            onClick={() => setActiveTab('riwayat')}
                                            type="button"
                                            style={{
                                                borderRadius: '0',
                                                borderBottom: activeTab === 'riwayat' ? '3px solid var(--brand-primary-500)' : '3px solid transparent',
                                                color: activeTab === 'riwayat' ? 'var(--brand-primary-600)' : '#64748b',
                                                fontSize: '15px'
                                            }}
                                        >
                                            <i className="bi bi-briefcase-fill"></i>
                                            Riwayat Jabatan
                                        </button>
                                    </li>
                                </ul>
                            </div>
                            <CardBody className="p-4 bg-white" style={{ borderTop: '1px solid #f1f5f9' }}>
                                {activeTab === 'kepegawaian' && (
                                    <div>
                                        <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom border-light">
                                            <i className="bi bi-card-list text-primary fs-5"></i>
                                            <h5 className="mb-0 fw-bold text-dark" style={{ fontSize: '15px' }}>Data Kepegawaian</h5>
                                        </div>
                                        <div className="row g-3" style={{ gap: 0 }}>
                                            <div className="col-12 col-md-6">
                                                <div className="d-flex flex-column gap-3">
                                                    <ProfileField label="NIP" value={user.nip_karyawan} isMonospace />
                                                    <ProfileField label="NIK" value={user.nik_karyawan} />
                                                    <ProfileField label="Golongan" value={user.golongan_karyawan} />
                                                    <ProfileField label="Status Pegawai" value={user.status_kepegawaian} />
                                                </div>
                                            </div>
                                            <div className="col-12 col-md-6">
                                                <div className="d-flex flex-column gap-3">
                                                    <ProfileField label="Jabatan Fungsional" value={user.jabatan_fungsional} />
                                                    <ProfileField label="Tanggal Masuk" value={user.tgl_masuk ? new Date(user.tgl_masuk).toLocaleDateString("id-ID", { day: 'numeric', month: 'long', year: 'numeric' }) : '-'} />
                                                    <ProfileField label="Sertifikat Pendidik" value={user.sertifikat_pendidik} />
                                                    <ProfileField label="Unit Kerja" value={user.unit?.nama_unit} />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {activeTab === 'pribadi' && (
                                    <div>
                                        <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom border-light">
                                            <i className="bi bi-person-fill-exclamation text-primary fs-5"></i>
                                            <h5 className="mb-0 fw-bold text-dark" style={{ fontSize: '15px' }}>Data Pribadi</h5>
                                        </div>
                                        <div className="row g-3" style={{ gap: 0 }}>
                                            <div className="col-12 col-md-6">
                                                <div className="d-flex flex-column gap-3">
                                                    <ProfileField label="Tempat Lahir" value={user.tempat_lahir_karyawan} />
                                                    <ProfileField label="Tanggal Lahir" value={user.tgl_lahir_karyawan ? new Date(user.tgl_lahir_karyawan).toLocaleDateString("id-ID", { day: 'numeric', month: 'long', year: 'numeric' }) : '-'} />
                                                    <ProfileField label="Gender" value={user.gender_karyawan === 'L' ? 'Laki-laki' : (user.gender_karyawan === 'P' ? 'Perempuan' : '-')} />
                                                </div>
                                            </div>
                                            <div className="col-12 col-md-6">
                                                <div className="d-flex flex-column gap-3">
                                                    <ProfileField label="No. HP" value={user.no_hp_karyawan} />
                                                    <ProfileField label="Email" value={user.email_karyawan} isLink href={`mailto:${user.email_karyawan}`} />
                                                    <ProfileField label="Pendidikan" value={`${user.pendidikan_terakhir_karyawan || '-'} ${user.prodi_karyawan ? `- ${user.prodi_karyawan}` : ''}`} />
                                                    <ProfileField label="Alamat" value={user.alamat_karyawan} />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {activeTab === 'riwayat' && (
                                    <div>
                                        <div className="d-flex align-items-center gap-2 mb-4 pb-2 border-bottom border-light">
                                            <i className="bi bi-briefcase text-primary fs-5"></i>
                                            <h5 className="mb-0 fw-bold text-dark" style={{ fontSize: '15px' }}>Riwayat Jabatan Struktural</h5>
                                        </div>
                                        {user.jabatan && user.jabatan.length > 0 ? (
                                            <div className="position-relative ps-4 py-2" style={{ borderLeft: '3px solid #e2e8f0', marginLeft: '12px' }}>
                                                {user.jabatan.map((jabatan, index) => {
                                                    const roleMatch = user.jabatan_roles?.find(r => r.id_jabatan === jabatan.id_jabatan);
                                                    const pivot = jabatan.pivot || roleMatch?.pivot;

                                                    const startYear = pivot?.tgl_mulai_jabatan ? new Date(pivot.tgl_mulai_jabatan).getFullYear() : '-';
                                                    let endYear = pivot?.tgl_selesai_jabatan ? new Date(pivot.tgl_selesai_jabatan).getFullYear() : 'Sekarang';
                                                    if (endYear === 9999) endYear = 'Sekarang';

                                                    const colors = [
                                                        { bg: 'var(--brand-primary-500)', text: '#fff' },
                                                        { bg: '#EDA60F', text: '#fff' },
                                                        { bg: '#EF4444', text: '#fff' },
                                                        { bg: '#22C55E', text: '#fff' },
                                                        { bg: '#8B5CF6', text: '#fff' }
                                                    ];
                                                    const color = colors[index % colors.length];

                                                    return (
                                                        <div key={index} className="position-relative mb-4">
                                                            {/* Timeline Dot Indicator */}
                                                            <div 
                                                                className="position-absolute rounded-circle shadow-sm"
                                                                style={{
                                                                    left: '-29px',
                                                                    top: '4px',
                                                                    width: '15px',
                                                                    height: '15px',
                                                                    backgroundColor: color.bg,
                                                                    border: '3px solid #fff'
                                                                }}
                                                            />
                                                            
                                                            {/* Timeline Card */}
                                                            <div className="card border shadow-xs" style={{ borderRadius: '8px' }}>
                                                                <div className="card-header py-2 px-3 bg-light border-0 d-flex justify-content-between align-items-center flex-wrap gap-2">
                                                                    <span className="badge fw-bold" style={{ backgroundColor: color.bg, color: color.text }}>
                                                                        {startYear} - {endYear}
                                                                    </span>
                                                                    <span className="text-secondary font-monospace" style={{ fontSize: '11px' }}>
                                                                        SK: {pivot?.no_sk_jabatan || '-'}
                                                                    </span>
                                                                </div>
                                                                <div className="card-body py-2 px-3">
                                                                    <h6 className="mb-1 fw-bold text-dark">{jabatan.deskripsi_jabatan}</h6>
                                                                    <p className="mb-0 text-secondary small">
                                                                        Menjabat sebagai <strong>{jabatan.deskripsi_jabatan}</strong> sejak {pivot?.tgl_mulai_jabatan ? new Date(pivot.tgl_mulai_jabatan).toLocaleDateString("id-ID", { day: 'numeric', month: 'long', year: 'numeric' }) : '-'}.
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <div className="text-center py-5">
                                                <i className="bi bi-briefcase text-secondary" style={{ fontSize: '2.5rem', opacity: 0.3 }}></i>
                                                <p className="text-secondary italic mt-2 small">Belum ada data riwayat jabatan struktural</p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </CardBody>
                        </Card>
                    </motion.div>
                </div>
            </div>
            
            {/* Modal Ubah Password */}
            <Modal
                isOpen={isPasswordModalOpen}
                onClose={() => setIsPasswordModalOpen(false)}
                title="Ubah Password"
                subtitle="Pastikan password baru anda kuat dan tidak mudah ditebak."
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
                            form="passwordForm"
                            disabled={isPasswordSubmitting}
                        >
                            {isPasswordSubmitting ? "Menyimpan..." : "Simpan Password"}
                        </Button>
                    </>
                }
            >
                <form id="passwordForm" onSubmit={submitPassword}>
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
}

export default Profile;

