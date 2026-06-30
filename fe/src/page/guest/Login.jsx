import { login as loginApi, selectRole as selectRoleApi } from "../../api/auth-api.js";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAccessibility } from "../../context/AccessibilityContext.jsx";
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from "framer-motion";
import Swal from "sweetalert2";

const SLIDES = [
    {
        url: "/images/login/fotobersama1.jpeg",
        title: "Kebersamaan & Dedikasi",
        desc: "Menciptakan lingkungan kerja yang harmonis dan penuh integritas untuk mencetak generasi unggul."
    },
    {
        url: "/images/login/labkomputer.jpeg",
        title: "Keahlian IT Terdepan",
        desc: "Fasilitas laboratorium komputer modern untuk mendukung pembelajaran teknologi informasi terkini."
    },
    {
        url: "/images/login/perhotelan.jpeg",
        title: "Profesionalisme Perhotelan",
        desc: "Pelatihan praktik industri yang komprehensif untuk siap bersaing di dunia pariwisata global."
    },
    {
        url: "/images/login/ekstrakulikuler.jpeg",
        title: "Eksplorasi Bakat & Kreativitas",
        desc: "Mengembangkan potensi non-akademik siswa melalui berbagai kegiatan ekstrakurikuler yang inspiratif."
    }
];


function Login() {
    const [nip, setNip] = useState("");
    const [password, setPassword] = useState("");
    const [validationErrors, setValidationErrors] = useState({});
    const { login } = useAuth();
    const { preferences } = useAccessibility();
    const [error, setError] = useState("");
    const navigate = useNavigate();

    // Role selection state
    const [showRoleSelection, setShowRoleSelection] = useState(false);
    const [availableRoles, setAvailableRoles] = useState([]);
    const [loginToken, setLoginToken] = useState(null);
    const [loginUserData, setLoginUserData] = useState(null);
    const [selectedRoleId, setSelectedRoleId] = useState(null);
    const [isSelectingRole, setIsSelectingRole] = useState(false);

    // ... variants ...

    // Animation Variants
    const formContainerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1,
                delayChildren: 0.2
            }
        }
    };

    const formItemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { type: "spring", stiffness: 300, damping: 24 }
        }
    };

    // Slideshow state
    const [currentSlide, setCurrentSlide] = useState(0);

    useEffect(() => {
        document.title = "Login - SIMS";
    }, []);

    useEffect(() => {
        if (preferences.reduceMotion) return;

        const timer = setInterval(() => {
            setCurrentSlide((prev) => (prev + 1) % SLIDES.length);
        }, 5000);
        return () => clearInterval(timer);
    }, [preferences.reduceMotion]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setValidationErrors({});

        try {
            const result = await loginApi(nip, password);
            if (result.status && result.data) {
                const token = result.data.token;
                const userData = result.data.user;
                // jabatan_roles bisa ada di result.data.jabatan_roles (baru)
                // atau di result.data.user.jabatan_roles (fallback lama)
                const jabatanRoles = result.data.jabatan_roles ?? userData?.jabatan_roles ?? [];

                if (jabatanRoles.length > 1) {
                    // Lebih dari 1 peran → tampilkan step pilih peran
                    setLoginToken(token);
                    setLoginUserData(userData);
                    setAvailableRoles(jabatanRoles);
                    setShowRoleSelection(true);
                } else {
                    // 0 atau 1 peran → auto-select (jika ada) lalu masuk
                    if (jabatanRoles.length === 1) {
                        await selectRoleApi(token, jabatanRoles[0].id_jabatan);
                    }
                    await login(token);

                    Swal.fire({
                        title: 'Berhasil Masuk',
                        html: 'Sedang mengarahkan ke dashboard...',
                        icon: 'success',
                        timer: 1500,
                        timerProgressBar: true,
                        showConfirmButton: false,
                        allowOutsideClick: false,
                        willClose: () => {
                            navigate("/profile");
                        }
                    });
                }
            }
        } catch (err) {
            console.error("Login gagal.");
            setError(err.message || "Terjadi kesalahan sistem.");
            if (err.data && err.data.errors) {
                setValidationErrors(err.data.errors);
            }
        }
    }

    const handleRoleSelect = async (roleId) => {
        setSelectedRoleId(roleId);
        setIsSelectingRole(true);
        setError("");

        try {
            // Panggil select-role → server upgrade token dengan abilities menu
            await selectRoleApi(loginToken, roleId);

            // Login & fetch user data (menus sudah aktif di token)
            await login(loginToken);

            Swal.fire({
                title: 'Berhasil Masuk',
                html: 'Sedang mengarahkan ke dashboard...',
                icon: 'success',
                timer: 1500,
                timerProgressBar: true,
                showConfirmButton: false,
                allowOutsideClick: false,
                willClose: () => {
                    navigate("/profile");
                }
            });
        } catch (err) {
            console.error("Gagal memilih peran.");
            setError(err.message || "Gagal memilih peran. Silakan coba lagi.");
            setIsSelectingRole(false);
            setSelectedRoleId(null);
        }
    };

    const handleBackToLogin = () => {
        window.location.reload();
    };

    return (
        <div className="flex min-h-screen bg-white font-sans text-[#1A1A1A]">
            {/* Left Sidebar - Login Form / Role Selection */}
            <motion.div
                initial="hidden"
                animate="visible"
                variants={formContainerVariants}
                className="w-full lg:w-[450px] flex flex-col p-8 lg:p-12 shadow-2xl z-10 bg-white border-r border-[#E5E7EB]"
            >
                <div className="flex-1 flex flex-col justify-center">
                    <motion.div variants={formItemVariants} className="mb-10 flex align-middle gap-3">
                        <img src="/logo_school.png" alt="Logo" className="h-20 mb-4 object-contain" />
                        <h3 className="text-xl font-bold text-[#265F9C] font-montserrat">SMK BOPKRI 2 Yogyakarta</h3>
                    </motion.div>

                    <AnimatePresence mode="wait">
                        {!showRoleSelection ? (
                            /* ========== LOGIN FORM ========== */
                            <motion.div
                                key="login-form"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                transition={{ duration: 0.3 }}
                            >
                                <motion.div variants={formItemVariants} className="mt-8 mb-8">
                                    <h3 className="text-xl font-semibold text-[#1A1A1A] font-montserrat">Selamat Datang</h3>
                                    <p className="text-[#585858] text-sm font-roboto">Silakan masuk menggunakan akun Anda</p>
                                </motion.div>

                                {error && (
                                    <motion.div
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        className="bg-[#FEF2F2] border border-[#FCA5A5] text-[#991B1B] px-4 py-3 rounded-lg mb-6 text-sm flex items-start gap-2 font-roboto"
                                    >
                                        <span className="font-bold flex-shrink-0 mt-0.5">!</span>
                                        <span>{error}</span>
                                    </motion.div>
                                )}

                                <motion.form variants={formItemVariants} onSubmit={handleSubmit} className="space-y-6">
                                    <div className="space-y-1">
                                        <label htmlFor="nip" className="block text-sm font-medium text-[#1A1A1A] font-roboto">
                                            Nomor Induk Pegawai
                                        </label>
                                        <input
                                            id="nip"
                                            type="text"
                                            value={nip}
                                            onChange={(e) => setNip(e.target.value)}
                                            placeholder="NIP"
                                            className={`w-full px-4 py-3 rounded-xl border ${validationErrors.nip_karyawan ? 'border-[#C62828] ring-1 ring-[#C62828]' : 'border-[#E5E7EB]'} focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 focus:border-[#265F9C] transition-all bg-[#F6F7F9] font-roboto shadow-sm`}
                                        />
                                        {validationErrors.nip_karyawan && (
                                            <p className="mt-1 text-xs text-[#C62828] font-roboto">{validationErrors.nip_karyawan[0]}</p>
                                        )}
                                    </div>

                                    <div className="space-y-1">
                                        <div className="flex justify-between items-center">
                                            <label htmlFor="password" className="block text-sm font-medium text-[#1A1A1A] font-roboto">
                                                Kata Sandi
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => navigate("/lupa-password")}
                                                className="text-xs text-[#265F9C] hover:underline font-medium focus:outline-none p-0 font-roboto"
                                            >
                                                Lupa Kata Sandi?
                                            </button>
                                        </div>
                                        <input
                                            id="password"
                                            type="password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="••••••••"
                                            className={`w-full px-4 py-3 rounded-xl border ${validationErrors.password_karyawan ? 'border-[#C62828] ring-1 ring-[#C62828]' : 'border-[#E5E7EB]'} focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 focus:border-[#265F9C] transition-all bg-[#F6F7F9] font-roboto shadow-sm`}
                                        />
                                        {validationErrors.password_karyawan && (
                                            <p className="mt-1 text-xs text-[#C62828] font-roboto">{validationErrors.password_karyawan[0]}</p>
                                        )}
                                    </div>

                                    <motion.button
                                        whileHover={{ scale: 1.01, backgroundColor: "#1E4B7D" }}
                                        whileTap={{ scale: 0.99 }}
                                        type="submit"
                                        className="w-full bg-[#265F9C] text-white font-semibold py-3.5 rounded-xl transition-colors shadow-lg shadow-[#265F9C]/20 font-roboto mt-2"
                                    >
                                        Masuk Ke Sistem
                                    </motion.button>
                                </motion.form>

                                <motion.div variants={formItemVariants} className="mt-5 text-center text-sm font-roboto">
                                    <div>
                                        <span className="text-[#585858]">Login sebagai calon siswa? </span>
                                        <button
                                            type="button"
                                            onClick={() => navigate("/calon-siswa/login")}
                                            className="bg-transparent border-0 text-[#265F9C] font-semibold text-decoration-none focus:outline-none p-0"
                                        >
                                            Masuk
                                        </button>
                                    </div>
                                    <div className="mt-1">
                                        <span className="text-[#585858]">Login sebagai siswa atau alumni? </span>
                                        <button
                                            type="button"
                                            onClick={() => navigate("/siswa/login")}
                                            className="bg-transparent border-0 text-[#265F9C] font-semibold text-decoration-none focus:outline-none p-0"
                                        >
                                            Masuk
                                        </button>
                                    </div>
                                    <div className="mt-1">
                                        <span className="text-[#585858]">Login Coffee Shop? </span>
                                        <button
                                            type="button"
                                            onClick={() => navigate("/coffeeshop/login")}
                                            className="bg-transparent border-0 text-[#265F9C] font-semibold text-decoration-none focus:outline-none p-0"
                                        >
                                            Masuk
                                        </button>
                                    </div>
                                </motion.div>
                            </motion.div>
                        ) : (
                            /* ========== ROLE SELECTION ========== */
                            <motion.div
                                key="role-selection"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                transition={{ duration: 0.3 }}
                            >
                                <div className="mt-8 mb-6">
                                    <div className="flex items-center gap-3 mb-2">
                                        <button
                                            onClick={handleBackToLogin}
                                            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
                                            aria-label="Kembali ke login"
                                        >
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                            </svg>
                                        </button>
                                        <h2 className="text-xl font-semibold text-[#1A1A1A] font-montserrat">Pilih Peran</h2>
                                    </div>
                                    <p className="text-[#585858] text-sm font-roboto ml-11">
                                        Anda memiliki beberapa peran. Silakan pilih peran yang ingin digunakan.
                                    </p>
                                </div>

                                {/* Logged-in user info */}
                                <div className="mb-6 p-3 bg-[#F0F7FF] border border-[#265F9C]/10 rounded-xl flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-[#265F9C] text-white flex items-center justify-center font-bold text-sm flex-shrink-0">
                                        {loginUserData?.nama_karyawan?.charAt(0)?.toUpperCase() || "?"}
                                    </div>
                                    <div className="min-w-0">
                                        <div className="text-sm font-semibold text-gray-900 truncate">{loginUserData?.nama_karyawan}</div>
                                        <div className="text-xs text-gray-500">{loginUserData?.nip_karyawan}</div>
                                    </div>
                                </div>

                                {error && (
                                    <motion.div
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        className="bg-[#FEF2F2] border border-[#FCA5A5] text-[#991B1B] px-4 py-3 rounded-lg mb-4 text-sm flex items-start gap-2 font-roboto"
                                    >
                                        <span className="font-bold flex-shrink-0 mt-0.5">!</span>
                                        <span>{error}</span>
                                    </motion.div>
                                )}

                                {/* Role cards */}
                                <div className="space-y-3">
                                    {availableRoles.map((role, index) => (
                                        <motion.button
                                            key={role.id_jabatan}
                                            initial={{ opacity: 0, y: 15 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: index * 0.1, type: "spring", stiffness: 300, damping: 24 }}
                                            whileHover={{ scale: 1.02 }}
                                            whileTap={{ scale: 0.98 }}
                                            onClick={() => handleRoleSelect(role.id_jabatan)}
                                            disabled={isSelectingRole}
                                            className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-200 group relative ${selectedRoleId === role.id_jabatan
                                                ? 'border-[#265F9C] bg-[#F0F7FF] shadow-md'
                                                : 'border-[#E5E7EB] bg-white hover:border-[#265F9C]/50 hover:bg-[#F0F7FF]/30'
                                                } ${isSelectingRole && selectedRoleId !== role.id_jabatan ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                                        >
                                            <div className="flex items-center gap-3 w-full">
                                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${selectedRoleId === role.id_jabatan
                                                    ? 'bg-[#265F9C] text-white'
                                                    : 'bg-gray-100 text-gray-500 group-hover:bg-[#265F9C]/10 group-hover:text-[#265F9C]'
                                                    }`}>
                                                    {selectedRoleId === role.id_jabatan && isSelectingRole ? (
                                                        <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                        </svg>
                                                    ) : (
                                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                                        </svg>
                                                    )}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className={`text-sm font-semibold ${selectedRoleId === role.id_jabatan ? 'text-[#265F9C]' : 'text-gray-800'
                                                        }`}>
                                                        {role.deskripsi_jabatan}
                                                    </div>
                                                    {/* <div className="text-xs text-gray-400 mt-0.5">
                                                        {role.menus.length} akses menu
                                                    </div> */}
                                                </div>
                                                <svg className={`w-5 h-5 transition-colors ${selectedRoleId === role.id_jabatan ? 'text-[#265F9C]' : 'text-gray-300 group-hover:text-[#265F9C]/50'
                                                    }`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                                </svg>
                                            </div>
                                        </motion.button>
                                    ))}
                                </div>


                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                <motion.div variants={formItemVariants} className="mt-auto pt-8 border-t border-[#F6F7F9] text-[#7D7D7E] text-[10px] text-center font-roboto">
                    &copy; {new Date().getFullYear()} SMK BOPKRI 2 Yogyakarta - Universitas Atma Jaya Yogyakarta
                </motion.div>
            </motion.div>

            {/* Right Main - Photo Slideshow */}
            <div className="hidden lg:flex flex-1 relative overflow-hidden bg-[#1A1A1A]">
                <AnimatePresence initial={false}>
                    <motion.div
                        key={currentSlide}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 1.5, ease: "easeInOut" }}
                        className="absolute inset-0"
                    >
                        {/* Scaled Background Container */}
                        <motion.div
                            initial={{ scale: 1 }}
                            animate={{ scale: 1.08 }}
                            transition={{ duration: 8, ease: "linear" }}
                            className="absolute inset-0"
                        >
                            <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A1A]/90 via-[#1A1A1A]/30 to-transparent z-10" />
                            <img
                                src={SLIDES[currentSlide].url}
                                alt={SLIDES[currentSlide].title}
                                className="w-full h-full object-cover"
                            />
                        </motion.div>

                        {/* Static Text Overlay */}
                        <div className="absolute bottom-24 left-24 right-24 z-20 text-white">
                            <motion.h3
                                initial={{ opacity: 0, x: -30 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.5, duration: 0.8 }}
                                className="text-4xl font-bold mb-4 font-montserrat text-white"
                            >
                                {SLIDES[currentSlide].title}
                            </motion.h3>
                            <motion.p
                                initial={{ opacity: 0, x: -30 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.7, duration: 0.8 }}
                                className="text-lg text-white/90 max-w-2xl leading-relaxed font-roboto"
                            >
                                {SLIDES[currentSlide].desc}
                            </motion.p>
                        </div>
                    </motion.div>
                </AnimatePresence>

                {/* Progress Indicators */}
                <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-30 flex gap-3">
                    {SLIDES.map((_, index) => (
                        <div
                            key={index}
                            className={`h-1.5 rounded-full transition-all duration-500 ${index === currentSlide ? 'w-10 bg-[#EDD15B]' : 'w-2 bg-white/40 hover:bg-white/60 cursor-pointer'
                                }`}
                            onClick={() => setCurrentSlide(index)}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}

export default Login;
