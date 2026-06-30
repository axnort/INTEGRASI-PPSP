import { useState, useMemo, useCallback, useEffect } from "react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { Navigate } from "react-router";
import NavbarMenu from "../../../components/kurikulum/NavbarMenu.jsx";
import SemuaNilai from "./SemuaNilai.jsx";
import MenungguValidasi from "./MenungguValidasi.jsx";
import MenungguVerifikasi from "./MenungguVerifikasi.jsx";

function KelolaNilaiPKLPage() {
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
    
    if (hasMenuAccess("nilai_pkl_read")) {
      list.push({ id: "semua", label: "Semua Nilai" });
    }
    
    if (hasMenuAccess("nilai_pkl_validate")) {
      list.push({ id: "validasi", label: "Menunggu Validasi" });
    }
    
    if (hasMenuAccess("nilai_pkl_verify")) {
      list.push({ id: "verifikasi", label: "Menunggu Verifikasi" });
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
      {activeTab === "semua" && <SemuaNilai title={navbar} />}
      {activeTab === "validasi" && <MenungguValidasi title={navbar} />}
      {activeTab === "verifikasi" && <MenungguVerifikasi title={navbar} />}
    </div>
  );
}

export default KelolaNilaiPKLPage;
