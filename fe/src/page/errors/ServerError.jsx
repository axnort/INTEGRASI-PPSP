import { motion } from 'framer-motion';
import { useNavigate } from 'react-router';
import Button from '../../components/ui/Button';

const ServerError = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 font-roboto relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-[10%] left-[10%] w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-[10%] right-[10%] w-96 h-96 bg-brand-secondary-500/5 rounded-full blur-3xl pointer-events-none"></div>

      <div className="max-w-lg w-full text-center relative z-10 -mt-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="mb-8 flex justify-center">
            <div className="w-24 h-24 bg-amber-50 rounded-full flex items-center justify-center text-amber-500 relative">
              <svg className="w-12 h-12 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
          </div>

          <h1 className="text-8xl font-bold text-slate-900 font-montserrat mb-2">
            500
          </h1>
          <h2 className="text-3xl font-bold text-amber-500 font-montserrat mb-4">
            Kesalahan Sistem
          </h2>
          
          <div className="w-16 h-1 bg-brand-secondary-500 mx-auto mb-6 rounded-full"></div>
          
          <p className="text-slate-500 text-lg mb-10 max-w-md mx-auto">
            Terjadi kesalahan internal pada server kami. Kami sedang berusaha memperbaikinya. Silakan coba muat ulang halaman.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button variant="primary" onClick={() => window.location.reload()} className="px-8 py-3">
              Muat Ulang
            </Button>
            <Button variant="outline" onClick={() => navigate(-1)} className="px-8 py-3">
              Kembali
            </Button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default ServerError;
