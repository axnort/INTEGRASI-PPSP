import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { forgotPassword } from "../../api/auth-api.js";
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

function ForgotPassword() {
    const navigate = useNavigate();
    const [nip, setNip] = useState("");
    const { preferences } = useAccessibility();
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");
    const [validationErrors, setValidationErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [currentSlide, setCurrentSlide] = useState(0);

    useEffect(() => {
        document.title = "Lupa Kata Sandi - SIMS";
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
        setErrorMsg("");
        setSuccessMsg("");
        setValidationErrors({});
        setIsSubmitting(true);

        Swal.fire({
            title: 'Memproses...',
            html: 'Sedang mengirim instruksi reset kata sandi ke email Anda.',
            allowOutsideClick: false,
            didOpen: () => {
                Swal.showLoading();
            }
        });

        try {
            const result = await forgotPassword(nip);
            Swal.fire({
                icon: 'success',
                title: 'Berhasil',
                text: result.message || "Instruksi untuk mengatur ulang sandi telah dikirim ke email terkait NIP Anda.",
                timer: 3000,
                timerProgressBar: true,
                showConfirmButton: false
            });
            setSuccessMsg(result.message || "Instruksi untuk mengatur ulang sandi telah dikirim ke email terkait NIP Anda.");
            setNip("");
        } catch (error) {
            Swal.close();
            if (error.data && error.data.errors) {
                setValidationErrors(error.data.errors);
            }
            setErrorMsg(error.message || "Terjadi kesalahan sistem saat memproses permintaan.");
        } finally {
            setIsSubmitting(false);
        }
    }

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

    return (
        <div className="flex min-h-screen bg-white font-sans text-[#1A1A1A]">
            {/* Left Sidebar - Form */}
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

                    <motion.div variants={formItemVariants} className="mt-8 mb-8">
                        <h3 className="text-xl font-semibold text-[#1A1A1A] font-montserrat">Lupa Kata Sandi</h3>
                        <p className="text-[#585858] text-sm font-roboto">Masukkan NIP Anda untuk mengatur ulang kata sandi</p>
                    </motion.div>

                    {errorMsg && (
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="bg-[#FEF2F2] border border-[#FCA5A5] text-[#991B1B] px-4 py-3 rounded-lg mb-6 text-sm flex items-start gap-2 font-roboto"
                        >
                            <span className="font-bold flex-shrink-0 mt-0.5">!</span>
                            <span>{errorMsg}</span>
                        </motion.div>
                    )}

                    {successMsg && (
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] px-4 py-3 rounded-lg mb-6 text-sm flex items-start gap-2 font-roboto"
                        >
                            <span className="font-bold flex-shrink-0 mt-0.5">✓</span>
                            <span>{successMsg}</span>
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
                                required
                                className={`w-full px-4 py-3 rounded-xl border ${validationErrors.nip_karyawan ? 'border-[#C62828] ring-1 ring-[#C62828]' : 'border-[#E5E7EB]'} focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 focus:border-[#265F9C] transition-all bg-[#F6F7F9] font-roboto shadow-sm`}
                            />
                            {validationErrors.nip_karyawan && (
                                <p className="mt-1 text-xs text-[#C62828] font-roboto">{validationErrors.nip_karyawan[0]}</p>
                            )}
                        </div>

                        <div className="space-y-4">
                            <motion.button
                                whileHover={{ scale: 1.01, backgroundColor: "#1E4B7D" }}
                                whileTap={{ scale: 0.99 }}
                                type="submit"
                                disabled={isSubmitting}
                                className="w-full bg-[#265F9C] text-white font-semibold py-3.5 rounded-xl transition-colors shadow-lg shadow-[#265F9C]/20 font-roboto disabled:opacity-70 disabled:cursor-not-allowed"
                            >
                                {isSubmitting ? "Memproses..." : "Kirim Email Reset"}
                            </motion.button>

                            <button
                                type="button"
                                onClick={() => navigate("/login")}
                                className="w-full text-sm mt-3 text-[#265F9C] hover:underline font-medium focus:outline-none p-0 font-roboto text-center"
                            >
                                Kembali ke Halaman Login
                            </button>
                        </div>
                    </motion.form>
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

export default ForgotPassword;
