import { useMemo, useState } from "react";
import { Navigate, useLocation } from "react-router";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useSiswaAuth } from "../../../context/SiswaAuthContext.jsx";
import { useMenuAccess } from "../../../utils/hasMenuAccess.js";
import NavbarMenu from "../../../components/kurikulum/NavbarMenu.jsx";
import SemuaLessonPlan from "./SemuaLessonPlan.jsx";
import MenungguVerifikasi from "./MenungguVerifikasi.jsx";
import KelolaLessonPlan from "./KelolaLessonPlan.jsx";

function LessonPlanPage() {
    const { user, loading: loadingKaryawan } = useAuth();
    const { siswa, loading: loadingSiswa } = useSiswaAuth();
    const { hasMenuAccess } = useMenuAccess();
    const location = useLocation();

    const [activeTab, setActiveTab] = useState("semua");

    const isSiswaPath = useMemo(() => location.pathname.startsWith("/siswa"), [location.pathname]);
    const isSiswa = useMemo(() => !!siswa && isSiswaPath, [siswa, isSiswaPath]);
    const loading = loadingKaryawan || loadingSiswa;

    const canView = isSiswa ? true : hasMenuAccess("lesson_plan_read", "Lihat Lesson Plan");
    const isVerifier = useMemo(() => {
        if (isSiswa) return false;
        return hasMenuAccess("lesson_plan_validate", "Verifikasi Lesson Plan");
    }, [isSiswa, hasMenuAccess]);

    const tabs = [
        { id: "semua", label: "Semua Lesson Plan" },
        { id: "menunggu", label: "Menunggu Verifikasi" },
    ];

    if (loading) {
        return <div className="p-8 text-center text-muted">Memuat...</div>;
    }

    // Auth redirection
    if (isSiswaPath && !siswa) {
        return <Navigate to="/siswa/login" replace />;
    }
    if (!isSiswaPath && !user) {
        return <Navigate to="/login" replace />;
    }

    if (!canView) {
        return <Navigate to="/403" replace />;
    }

    // Student view: simple table, no tabs
    if (isSiswa) {
        return <SemuaLessonPlan isSiswa={true} />;
    }

    // Verifier view (Kepsek / Waka): tabbed page
    if (isVerifier) {
        const navbar = tabs.length > 0 ? (
            <NavbarMenu
                tabs={tabs}
                activeTab={activeTab}
                onTabChange={setActiveTab}
            />
        ) : null;

        return (
            <div className="p-0">
                {activeTab === "semua" && <SemuaLessonPlan isSiswa={false} title={navbar} />}
                {activeTab === "menunggu" && <MenungguVerifikasi title={navbar} />}
            </div>
        );
    }

    // Guru Mapel / standard staff view: create, AI generate and list
    return <KelolaLessonPlan />;
}

export default LessonPlanPage;
