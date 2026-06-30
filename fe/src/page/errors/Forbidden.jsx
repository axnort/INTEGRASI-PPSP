import { motion } from 'framer-motion';
import { useNavigate } from 'react-router';
import Button from '../../components/ui/Button';

const Forbidden = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 font-roboto relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-[10%] left-[10%] w-64 h-64 bg-red-500/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-[10%] right-[10%] w-96 h-96 bg-brand-secondary-500/5 rounded-full blur-3xl pointer-events-none"></div>

      <div className="max-w-lg w-full text-center relative z-10 -mt-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Security Icon/Graphic */}
          <div className="mb-8 flex justify-center">
            <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center text-red-500">
              <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m0 0v2m0-2h2m-2 0H8m13 0a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>

          <h1 className="text-8xl font-bold text-slate-900 font-montserrat mb-2">
            403
          </h1>
          <h2 className="text-3xl font-bold text-red-500 font-montserrat mb-4">
            Akses Ditolak
          </h2>
          
          <div className="w-16 h-1 bg-brand-secondary-500 mx-auto mb-6 rounded-full"></div>
          
          <p className="text-slate-500 text-lg mb-10 max-w-md mx-auto">
            Maaf, Anda tidak memiliki izin yang diperlukan untuk mengakses halaman ini. Silakan hubungi administrator jika Anda merasa ini adalah kesalahan.
          </p>

          <Button variant="primary" onClick={() => navigate(-1)} className="px-8 py-3">
            Kembali
          </Button>
        </motion.div>
      </div>
    </div>
  );
};

export default Forbidden;
