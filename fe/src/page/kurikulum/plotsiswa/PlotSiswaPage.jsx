import { useState, useMemo, useCallback, useEffect } from "react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { Navigate } from "react-router";
import NavbarMenu from "../../../components/kurikulum/NavbarMenu.jsx";
import SemuaPKLSiswa from "./SemuaPKLSiswa.jsx";
import AktifSiswa from "./AktifSiswa.jsx";
import PengajuanSiswa from "./PengajuanSiswa.jsx";

function PlotSiswaPage() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState("");

  const userMenus = useMemo(
    () => (user && Array.isArray(user.menus) ? user.menus.map((menu) => menu?.nama_menu).filter(Boolean) : []),
    [user],
  );

  const hasMenuAccess = useCallback(
    (...menuNames) => menuNames.some((menuName) => userMenus.includes(menuName)),
    [userMenus],
  );

  const tabs = useMemo(() => {
    const list = [];
    
    // Semua PKL Siswa is visible if they have pkl_siswa_read
    if (hasMenuAccess("pkl_siswa_read")) {
      list.push({ id: "semua", label: "Semua Siswa" });
    }
    
    // Aktif Siswa is visible if they have pkl_siswa_read
    if (hasMenuAccess("pkl_siswa_read", "pkl_siswa_create", "pkl_siswa_update", "pkl_siswa_delete", "pkl_siswa_export")) {
      list.push({ id: "aktif", label: "PKL Siswa Aktif" });
    }
    
    // Pengajuan Siswa is visible if they have pkl_siswa_update
    if (hasMenuAccess("pkl_siswa_update")) {
      list.push({ id: "pengajuan", label: "Pengajuan PKL Siswa" });
    }
    
    return list;
  }, [hasMenuAccess]);

  // Set default active tab once tabs are computed
  useEffect(() => {
    if (tabs.length > 0 && !activeTab) {
      Promise.resolve().then(() => {
        setActiveTab(tabs[0].id);
      });
    }
  }, [tabs, activeTab]);

  if (loading) return <div className="p-8 text-center text-slate-500">Memuat...</div>;
  if (!user) return <Navigate to="/login" replace />;

  const navbar = tabs.length > 0 ? (
    <NavbarMenu
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    />
  ) : null;

  return (
    <div className="p-0">
      {activeTab === "semua" && <SemuaPKLSiswa title={navbar} />}
      {activeTab === "aktif" && <AktifSiswa title={navbar} />}
      {activeTab === "pengajuan" && <PengajuanSiswa title={navbar} />}
    </div>
  );
}

export default PlotSiswaPage;
