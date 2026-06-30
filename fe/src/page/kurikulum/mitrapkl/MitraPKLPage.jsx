import { useState, useMemo, useCallback, useEffect } from "react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useSiswaAuth } from "../../../context/SiswaAuthContext.jsx";
import { Navigate, useLocation } from "react-router";
import NavbarMenu from "../../../components/kurikulum/NavbarMenu.jsx";
import SemuaPerusahaan from "./SemuaMitra.jsx";
import Aktif from "./Aktif.jsx";
import PengajuanKoord from "./PengajuanKoord.jsx";
import PengajuanSiswa from "./PengajuanSiswa.jsx";

function MitraPKLPage() {
  const { user, loading: loadingKaryawan } = useAuth();
  const { siswa, loading: loadingSiswa } = useSiswaAuth();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState("");

  const isSiswaPath = useMemo(() => location.pathname.startsWith("/siswa"), [location.pathname]);
  const isSiswa = useMemo(() => !!siswa && isSiswaPath, [siswa, isSiswaPath]);
  const loading = loadingKaryawan || loadingSiswa;

  const userMenus = useMemo(
    () => (user && Array.isArray(user.menus) ? user.menus.map((menu) => menu?.nama_menu).filter(Boolean) : []),
    [user],
  );

  const hasMenuAccess = useCallback(
    (...menuNames) => menuNames.some((menuName) => userMenus.includes(menuName)),
    [userMenus],
  );

  const tabs = useMemo(() => {
    if (isSiswa) {
      return [
        { id: "semua", label: "Semua Perusahaan" },
        { id: "pengajuan-siswa", label: "Pengajuan Saya" },
      ];
    }

    const list = [];
    
    // Semua Perusahaan is visible if they have mitra_pkl_read
    if (hasMenuAccess("mitra_pkl_read")) {
      list.push({ id: "semua", label: "Semua Perusahaan" });
    }
    
    // Pengajuan Koord is visible if they have mitra_pkl_pengajuan
    if (hasMenuAccess("mitra_pkl_pengajuan")) {
      list.push({ id: "pengajuan-koord", label: "Pengajuan" });
    }
    
    // Aktif Mitra is visible if they have CRUD rights
    if (hasMenuAccess("mitra_pkl_create", "mitra_pkl_update", "mitra_pkl_delete")) {
      list.push({ id: "aktif", label: "Mitra Aktif" });
    }
    
    // Pengajuan Siswa is visible for non-coordinators
    if (!hasMenuAccess("mitra_pkl_pengajuan")) {
      list.push({ id: "pengajuan-siswa", label: "Pengajuan Siswa" });
    }
    
    return list;
  }, [isSiswa, hasMenuAccess]);

  // Set default active tab once tabs are computed
  useEffect(() => {
    if (tabs.length > 0 && !activeTab) {
      Promise.resolve().then(() => {
        setActiveTab(tabs[0].id);
      });
    }
  }, [tabs, activeTab]);

  if (loading) return <div className="p-8 text-center text-slate-500">Memuat...</div>;
  
  if (isSiswaPath) {
    if (!siswa) return <Navigate to="/siswa/login" replace />;
  } else {
    if (!user) return <Navigate to="/login" replace />;
  }

  const navbar = tabs.length > 0 ? (
    <NavbarMenu
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    />
  ) : null;

  return (
    <div className="p-0">
      {activeTab === "semua" && <SemuaPerusahaan title={navbar} />}
      {activeTab === "aktif" && <Aktif title={navbar} />}
      {activeTab === "pengajuan-koord" && <PengajuanKoord title={navbar} />}
      {activeTab === "pengajuan-siswa" && <PengajuanSiswa title={navbar} />}
    </div>
  );
}

export default MitraPKLPage;
