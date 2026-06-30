import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion } from "framer-motion";
import Swal from "sweetalert2";
import { loginSiswaAlumni } from "../../api/kesiswaan/siswa-auth-api.js";
import { useAccessibility } from "../../context/AccessibilityContext.jsx";
import { useSiswaAlumniAuth } from "../../context/SiswaAlumniAuthContext.jsx";

const SLIDES = [
    {
        url: "/images/login/fotobersama1.jpeg",
        title: "Kebersamaan & Dedikasi",
        desc: "Menciptakan lingkungan belajar yang harmonis dan penuh integritas untuk mencetak generasi unggul.",
    },
    {
        url: "/images/login/labkomputer.jpeg",
        title: "Keahlian IT Terdepan",
        desc: "Fasilitas laboratorium komputer modern untuk mendukung pembelajaran teknologi informasi terkini.",
    },
    {
        url: "/images/login/perhotelan.jpeg",
        title: "Profesionalisme Perhotelan",
        desc: "Pelatihan praktik industri yang komprehensif untuk siap bersaing di dunia pariwisata global.",
    },
    {
        url: "/images/login/ekstrakulikuler.jpeg",
        title: "Eksplorasi Bakat & Kreativitas",
        desc: "Mengembangkan potensi non-akademik siswa melalui berbagai kegiatan ekstrakurikuler yang inspiratif.",
    },
];

const SiswaAlumniLogin = () => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [validationErrors, setValidationErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [currentSlide, setCurrentSlide] = useState(0);

    const navigate = useNavigate();
    const { login } = useSiswaAlumniAuth();
    const { preferences } = useAccessibility();

    const formContainerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1,
                delayChildren: 0.2,
            },
        },
    };

    const formItemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { type: "spring", stiffness: 300, damping: 24 },
        },
    };

    useEffect(() => {
        document.title = "Login Siswa dan Alumni - SIMS";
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
        setIsSubmitting(true);

        try {
            const result = await loginSiswaAlumni(email, password);
            const actorType = result.data.actor_type;

            await login(result.data.token, actorType);

            Swal.fire({
                title: "Berhasil Masuk",
                html: `Sedang mengarahkan ke profil ${actorType}...`,
                icon: "success",
                timer: 1500,
                timerProgressBar: true,
                showConfirmButton: false,
                allowOutsideClick: false,
                willClose: () => {
                    navigate(actorType === "alumni" ? "/alumni/profile" : "/siswa/profile");
                },
            });
        } catch (err) {
            setError(err.message || "Terjadi kesalahan sistem.");
            if (err.data?.errors) {
                setValidationErrors(err.data.errors);
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="flex min-h-screen bg-white font-sans text-[#1A1A1A]">
            <motion.div
                initial="hidden"
                animate="visible"
                variants={formContainerVariants}
                className="w-full lg:w-[450px] flex flex-col p-8 lg:p-12 shadow-2xl z-10 bg-white border-r border-[#E5E7EB]"
            >
                <div className="flex-1 flex flex-col justify-center">
                    <motion.div variants={formItemVariants} className="mb-10 flex align-middle gap-3">
                        <img src="/logo_school.png" alt="Logo" className="h-16 mb-4 object-contain" />
                        <h3 className="text-xl font-bold text-[#265F9C] font-montserrat">SMK BOPKRI 2 Yogyakarta</h3>
                    </motion.div>

                    <AnimatePresence mode="wait">
                        <motion.div
                            key="siswa-alumni-login-form"
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.3 }}
                        >
                            <motion.div variants={formItemVariants} className="mt-8 mb-8">
                                <h3 className="text-xl font-semibold text-[#1A1A1A] font-montserrat">Selamat Datang</h3>
                                <p className="text-[#585858] text-sm font-roboto">Silakan masuk menggunakan akun siswa atau alumni</p>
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
                                    <label htmlFor="email" className="block text-sm font-medium text-[#1A1A1A] font-roboto">
                                        Email
                                    </label>
                                    <input
                                        id="email"
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="Masukkan email"
                                        className={`w-full px-4 py-3 rounded-xl border ${validationErrors.email ? "border-[#C62828] ring-1 ring-[#C62828]" : "border-[#E5E7EB]"} focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 focus:border-[#265F9C] transition-all bg-[#F6F7F9] font-roboto shadow-sm`}
                                    />
                                    {validationErrors.email && (
                                        <p className="mt-1 text-xs text-[#C62828] font-roboto">{validationErrors.email[0]}</p>
                                    )}
                                </div>

                                <div className="space-y-1">
                                    <div className="flex justify-between items-center">
                                        <label htmlFor="password" className="block text-sm font-medium text-[#1A1A1A] font-roboto">
                                            Kata Sandi
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => navigate("/siswa/lupa-password")}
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
                                        placeholder="********"
                                        className={`w-full px-4 py-3 rounded-xl border ${validationErrors.password ? "border-[#C62828] ring-1 ring-[#C62828]" : "border-[#E5E7EB]"} focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 focus:border-[#265F9C] transition-all bg-[#F6F7F9] font-roboto shadow-sm`}
                                    />
                                    {validationErrors.password && (
                                        <p className="mt-1 text-xs text-[#C62828] font-roboto">{validationErrors.password[0]}</p>
                                    )}
                                </div>

                                <motion.button
                                    whileHover={{ scale: 1.01, backgroundColor: "#1E4B7D" }}
                                    whileTap={{ scale: 0.99 }}
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="w-full bg-[#265F9C] text-white font-semibold py-3.5 rounded-xl transition-colors shadow-lg shadow-[#265F9C]/20 font-roboto mt-2 disabled:opacity-70 disabled:cursor-not-allowed"
                                >
                                    {isSubmitting ? "Memproses..." : "Masuk Ke Sistem"}
                                </motion.button>
                            </motion.form>

                            <motion.div variants={formItemVariants} className="mt-5 text-center text-sm font-roboto">
                                <div>
                                    <span className="text-[#585858]">Login sebagai karyawan? </span>
                                    <button
                                        type="button"
                                        onClick={() => navigate("/login")}
                                        className="bg-transparent border-0 text-[#265F9C] font-semibold text-decoration-none focus:outline-none p-0"
                                    >
                                        Masuk
                                    </button>
                                </div>
                                <div className="mt-1">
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
                    </AnimatePresence>
                </div>

                <motion.div variants={formItemVariants} className="mt-auto pt-8 border-t border-[#F6F7F9] text-[#7D7D7E] text-[10px] text-center font-roboto">
                    &copy; {new Date().getFullYear()} SMK BOPKRI 2 Yogyakarta - Universitas Atma Jaya Yogyakarta
                </motion.div>
            </motion.div>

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

                <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-30 flex gap-3">
                    {SLIDES.map((_, index) => (
                        <div
                            key={index}
                            className={`h-1.5 rounded-full transition-all duration-500 ${index === currentSlide ? "w-10 bg-[#EDD15B]" : "w-2 bg-white/40 hover:bg-white/60 cursor-pointer"}`}
                            onClick={() => setCurrentSlide(index)}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
};

export default SiswaAlumniLogin;
