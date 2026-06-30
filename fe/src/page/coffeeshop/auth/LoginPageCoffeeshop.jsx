import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion'
import Swal from 'sweetalert2'
import { useAccessibility } from '../../../context/AccessibilityContext.jsx'
import { useCoffeeshopAuth } from '../../../context/CoffeeshopAuthContext.jsx'
import {
  clearStoredAuthSession,
  getDefaultPathForRole,
} from '../../../api/coffeeshop/auth-session.js'

const SLIDES = [
  {
    url: '/images/login/fotobersama1.jpeg',
    title: 'Layanan Ramah & Konsisten',
    desc: 'Bangun pengalaman pelayanan Coffee Shop yang hangat, tertib, dan konsisten untuk setiap pelanggan.',
  },
  {
    url: '/images/login/labkomputer.jpeg',
    title: 'Operasional yang Terkelola',
    desc: 'Akses sistem untuk membantu transaksi, pencatatan, dan aktivitas harian Coffee Shop berjalan rapi.',
  },
  {
    url: '/images/login/perhotelan.jpeg',
    title: 'Kolaborasi Siswa & Petugas',
    desc: 'Satu halaman login untuk mendukung kerja sama siswa dan petugas dalam operasional Coffee Shop.',
  },
  {
    url: '/images/login/ekstrakulikuler.jpeg',
    title: 'Belajar Sambil Berkarya',
    desc: 'Coffee Shop menjadi ruang praktik, pelayanan, dan pengembangan tanggung jawab dalam satu alur kerja.',
  },
]

function LoginPageCoffeeshop({ onLoginSuccess = undefined }) {
  const navigate = useNavigate()
  const { preferences } = useAccessibility()
  const { isAuthenticated, loading, login, role } = useCoffeeshopAuth()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [currentSlide, setCurrentSlide] = useState(0)

  const formContainerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  }

  const formItemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { type: 'spring', stiffness: 300, damping: 24 },
    },
  }

  useEffect(() => {
    document.title = 'Login Coffee Shop - SIMS'
  }, [])

  useEffect(() => {
    if (loading || !isAuthenticated) {
      return
    }

    navigate(getDefaultPathForRole(role), { replace: true })
  }, [isAuthenticated, loading, navigate, role])

  useEffect(() => {
    if (preferences.reduceMotion) {
      return undefined
    }

    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % SLIDES.length)
    }, 5000)

    return () => clearInterval(timer)
  }, [preferences.reduceMotion])

  const handleSubmit = async (event) => {
    event.preventDefault()

    const trimmedIdentifier = identifier.trim()

    if (!trimmedIdentifier || !password) {
      setErrorMessage('NIP / NISN dan kata sandi wajib diisi.')
      return
    }

    setIsSubmitting(true)
    setErrorMessage('')

    try {
      const nextSession = await login({
        username: trimmedIdentifier,
        password,
      })

      if (!nextSession?.role) {
        clearStoredAuthSession()
        throw new Error('Login berhasil, tetapi role akun tidak dikenali.')
      }

      onLoginSuccess?.(nextSession)

      await Swal.fire({
        title: 'Berhasil Masuk',
        html: 'Sedang mengarahkan ke dashboard Coffee Shop...',
        icon: 'success',
        timer: 1500,
        timerProgressBar: true,
        showConfirmButton: false,
        allowOutsideClick: false,
      })

      navigate(getDefaultPathForRole(nextSession.role), { replace: true })
    } catch (error) {
      let message = error?.message || 'Login gagal. Silakan coba lagi.'

      if (error?.status === 429 && error?.data?.retry_after_seconds) {
        message = `Terlalu banyak percobaan login. Coba lagi dalam ${error.data.retry_after_seconds} detik.`
      }

      setErrorMessage(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen bg-white font-sans text-[#1A1A1A]">
      <motion.div
        initial="hidden"
        animate="visible"
        variants={formContainerVariants}
        className="z-10 flex w-full flex-col border-r border-[#E5E7EB] bg-white p-8 shadow-2xl lg:w-[450px] lg:p-12"
      >
        <div className="flex flex-1 flex-col justify-center">
          <motion.div variants={formItemVariants} className="mb-10 flex items-center gap-3">
            <img src="/logo_school.png" alt="Logo" className="mb-4 h-16 object-contain" />
            <h3 className="font-montserrat text-xl font-bold text-[#265F9C]">
              Coffee Shop SMK BOPKRI 2 Yogyakarta
            </h3>
          </motion.div>

          <motion.div
            key="login-form"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            <motion.div variants={formItemVariants} className="mb-8 mt-8">
              <h3 className="font-montserrat text-xl font-semibold text-[#1A1A1A]">
                Login Coffee Shop
              </h3>
              <p className="font-roboto text-sm text-[#585858]">
                Silakan masuk menggunakan akun Coffee Shop Anda
              </p>
            </motion.div>

            {errorMessage ? (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="mb-6 flex items-start gap-2 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 font-roboto text-sm text-[#991B1B]"
              >
                <span className="mt-0.5 flex-shrink-0 font-bold">!</span>
                <span>{errorMessage}</span>
              </motion.div>
            ) : null}

            <motion.form variants={formItemVariants} onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-1">
                <label htmlFor="identifier" className="block font-roboto text-sm font-medium text-[#1A1A1A]">
                  NIP / NISN
                </label>
                <input
                  id="identifier"
                  type="text"
                  value={identifier}
                  onChange={(event) => {
                    setIdentifier(event.target.value)
                    if (errorMessage) {
                      setErrorMessage('')
                    }
                  }}
                  placeholder="Masukkan NIP atau NISN"
                  autoComplete="username"
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F9] px-4 py-3 font-roboto shadow-sm transition-all focus:border-[#265F9C] focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="block font-roboto text-sm font-medium text-[#1A1A1A]">
                    Kata Sandi
                  </label>
                </div>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    if (errorMessage) {
                      setErrorMessage('')
                    }
                  }}
                  placeholder="Masukkan password"
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F6F7F9] px-4 py-3 font-roboto shadow-sm transition-all focus:border-[#265F9C] focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20"
                />
              </div>

              <motion.button
                whileHover={{ scale: isSubmitting || loading ? 1 : 1.01, backgroundColor: '#1E4B7D' }}
                whileTap={{ scale: isSubmitting || loading ? 1 : 0.99 }}
                type="submit"
                disabled={isSubmitting || loading}
                className="mt-2 w-full rounded-xl bg-[#265F9C] py-3.5 font-roboto font-semibold text-white shadow-lg shadow-[#265F9C]/20 transition-colors disabled:cursor-not-allowed disabled:bg-[#9fb3d1] disabled:shadow-none"
              >
                {isSubmitting || loading ? 'Memproses Login...' : 'Masuk ke Coffee Shop'}
              </motion.button>
            </motion.form>

            <motion.div variants={formItemVariants} className="mt-5 text-center font-roboto text-sm">
              <div>
                <span className="text-[#585858]">Login sebagai karyawan? </span>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="border-0 bg-transparent p-0 font-semibold text-[#265F9C] text-decoration-none focus:outline-none"
                >
                  Masuk
                </button>
              </div>
              <div className="mt-1">
                <span className="text-[#585858]">Login sebagai siswa atau alumni? </span>
                <button
                  type="button"
                  onClick={() => navigate('/siswa/login')}
                  className="border-0 bg-transparent p-0 font-semibold text-[#265F9C] text-decoration-none focus:outline-none"
                >
                  Masuk
                </button>
              </div>
            </motion.div>
          </motion.div>
        </div>

        <motion.div variants={formItemVariants} className="mt-auto border-t border-[#F6F7F9] pt-8 text-center font-roboto text-[10px] text-[#7D7D7E]">
          &copy; {new Date().getFullYear()} Sistem Informasi Coffee Shop SMK BOPKRI 2 Yogyakarta
        </motion.div>
      </motion.div>

      <div className="relative hidden flex-1 overflow-hidden bg-[#1A1A1A] lg:flex">
        <AnimatePresence initial={false}>
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.5, ease: 'easeInOut' }}
            className="absolute inset-0"
          >
            <motion.div
              initial={{ scale: 1 }}
              animate={{ scale: 1.08 }}
              transition={{ duration: 8, ease: 'linear' }}
              className="absolute inset-0"
            >
              <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#1A1A1A]/90 via-[#1A1A1A]/30 to-transparent" />
              <img
                src={SLIDES[currentSlide].url}
                alt={SLIDES[currentSlide].title}
                className="h-full w-full object-cover"
              />
            </motion.div>

            <div className="absolute bottom-24 left-24 right-24 z-20 text-white">
              <motion.h3
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5, duration: 0.8 }}
                className="mb-4 font-montserrat text-4xl font-bold text-white"
              >
                {SLIDES[currentSlide].title}
              </motion.h3>
              <motion.p
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.7, duration: 0.8 }}
                className="max-w-2xl font-roboto text-lg leading-relaxed text-white/90"
              >
                {SLIDES[currentSlide].desc}
              </motion.p>
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="absolute bottom-10 left-1/2 z-30 flex -translate-x-1/2 gap-3">
          {SLIDES.map((_, index) => (
            <div
              key={index}
              className={`h-1.5 rounded-full transition-all duration-500 ${index === currentSlide ? 'w-10 bg-[#EDD15B]' : 'w-2 cursor-pointer bg-white/40 hover:bg-white/60'
                }`}
              onClick={() => setCurrentSlide(index)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

export default LoginPageCoffeeshop
