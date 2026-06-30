import { useMemo, useState } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import Modal from "../components/ui/Modal.jsx";
import { useAccessibility } from "../context/AccessibilityContext.jsx";
import { useCalonSiswaAuth } from "../context/CalonSiswaAuthContext.jsx";

const dashboardIcon = (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
    </svg>
);

const navItems = [
    {
        to: "/calon-siswa/profile",
        label: "Profil Saya",
        description: "Lihat data akun calon siswa.",
        icon: <i className="bi bi-person-fill fs-5"></i>,
        breadcrumb: [{ name: "Profil Saya", link: null }],
    },
    {
        to: "/calon-siswa/dashboard",
        label: "Dashboard",
        description: "Ringkasan pendaftaran calon siswa.",
        icon: dashboardIcon,
        breadcrumb: [{ name: "Dashboard", link: null }],
    },
    {
        to: "/calon-siswa/pembayaran",
        label: "Pembayaran",
        description: "Unggah dan pantau bukti pembayaran.",
        icon: <i className="bi bi-credit-card fs-5"></i>,
        breadcrumb: [{ name: "Pembayaran", link: null }],
    },
    {
        to: "/calon-siswa/pendaftaran",
        label: "Pendaftaran",
        description: "Pantau status dan data pendaftaran.",
        icon: <i className="bi bi-file-earmark-text fs-5"></i>,
        breadcrumb: [{ name: "Pendaftaran", link: null }],
    },
    {
        to: "/calon-siswa/jadwal-wawancara",
        label: "Jadwal Wawancara",
        description: "Lihat jadwal wawancara pendaftaran.",
        icon: <i className="bi bi-calendar-week fs-5"></i>,
        breadcrumb: [{ name: "Jadwal Wawancara", link: null }],
    },
];

const getInitials = (name = "Calon Siswa") => {
    const words = String(name).trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return "CS";
    return words.slice(0, 2).map((word) => word[0]).join("").toUpperCase();
};

const getCalonName = (calonSiswa) => calonSiswa?.nama || calonSiswa?.nama_calon || "Calon Siswa";

const getCalonIdentifier = (calonSiswa) =>
    calonSiswa?.nisn
    || calonSiswa?.kode_calon
    || calonSiswa?.email
    || "Calon Siswa";

const CalonSiswaAuthenticatedLayout = () => {
    const { calonSiswa, loading, logout } = useCalonSiswaAuth();
    const { preferences, togglePreference } = useAccessibility();
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [showA11yModal, setShowA11yModal] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();

    const activeMenu = useMemo(() => (
        navItems.find((item) => location.pathname === item.to) || navItems[0]
    ), [location.pathname]);

    const calonName = getCalonName(calonSiswa);
    const calonIdentifier = getCalonIdentifier(calonSiswa);
    const initials = getInitials(calonName);
    const breadcrumbItems = activeMenu.breadcrumb || [{ name: activeMenu.label, link: null }];

    const closeSidebarOnMobile = () => {
        if (window.innerWidth < 768) {
            setIsSidebarOpen(false);
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate("/calon-siswa/login", { replace: true });
    };

    if (loading) {
        return (
            <div className="min-vh-100 d-flex align-items-center justify-content-center bg-slate-50">
                <div className="text-center text-muted">
                    <div className="spinner-border spinner-border-sm text-primary mb-2" role="status">
                        <span className="visually-hidden">Memuat...</span>
                    </div>
                    <div className="small">Memuat data calon siswa...</div>
                </div>
            </div>
        );
    }

    if (!calonSiswa) {
        return <Navigate to="/calon-siswa/login" replace />;
    }

    const overlay = isSidebarOpen && (
        <button
            type="button"
            className="fixed inset-0 bg-dark bg-opacity-50 border-0 d-md-none"
            style={{ zIndex: 1090 }}
            aria-label="Tutup sidebar"
            onClick={() => setIsSidebarOpen(false)}
        />
    );

    return (
        <div className="flex h-screen w-full overflow-hidden bg-slate-50 font-roboto text-gray-900">
            {overlay}

            <aside className={`fixed inset-y-0 left-0 transform transition-all duration-300 ease-in-out z-[1100] md:z-[1000] bg-white text-slate-700 border-r border-slate-200 shadow-xl flex flex-col ${isSidebarOpen ? "translate-x-0 w-80" : "md:translate-x-0 w-20 -translate-x-full"}`}>
                <div className={`h-16 bg-white border-b border-slate-200 flex items-center relative transition-all duration-300 ${isSidebarOpen ? "pl-4 pr-12 md:px-4 gap-3" : "justify-center px-0"}`}>
                    <div className={`flex items-center justify-center transition-all duration-300 ${isSidebarOpen ? "" : "w-full"}`}>
                        <img
                            src="/logo_school.png"
                            alt="Logo School"
                            className={`object-contain flex-shrink-0 transition-all duration-300 ${isSidebarOpen ? "w-10 h-10" : "w-12 h-12"}`}
                            title="SMK BOPKRI 2 Yogyakarta"
                        />
                    </div>
                    <div className={`flex-1 flex flex-col min-w-0 transition-all duration-300 overflow-hidden ${isSidebarOpen ? "opacity-100 ml-3" : "w-0 opacity-0 ml-0"}`}>
                        <span className="m-0 text-brand-primary-500 text-md font-bold font-montserrat tracking-tight leading-tight whitespace-normal uppercase block">
                            SMK BOPKRI 2 Yogyakarta
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setIsSidebarOpen(false)}
                        className="d-md-none position-absolute end-0 me-3 border-0 bg-transparent text-slate-600"
                        aria-label="Tutup menu"
                    >
                        <i className="bi bi-x-lg"></i>
                    </button>
                </div>

                <nav className="flex-1 py-4 overflow-y-auto custom-scrollbar">
                    <ul className="list-none p-0 m-0">
                        {navItems.map((item) => (
                            <li key={item.to} className={`mb-1 transition-all duration-300 ${isSidebarOpen ? "mx-3" : "mx-0"}`}>
                                <NavLink
                                    to={item.to}
                                    onClick={closeSidebarOnMobile}
                                    title={!isSidebarOpen ? item.label : undefined}
                                    className={({ isActive }) =>
                                        `sidebar-link flex items-center text-decoration-none transition-all duration-200 ${isActive ? "active" : ""} ${
                                            isSidebarOpen ? "py-2.5 px-3 text-base rounded-lg" : "justify-center py-3 px-0 w-full rounded-none"
                                        } ${
                                            isActive
                                                ? "bg-brand-primary-500 text-white font-medium shadow-sm"
                                                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-normal"
                                        }`
                                    }
                                >
                                    <span className={`flex-shrink-0 flex items-center justify-center transition-transform ${!isSidebarOpen ? "scale-110" : ""}`}>
                                        {item.icon}
                                    </span>
                                    {isSidebarOpen && (
                                        <span className="ml-3 overflow-hidden whitespace-nowrap truncate">
                                            {item.label}
                                        </span>
                                    )}
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </nav>

                <div className={`p-4 border-t border-slate-200 bg-slate-50 transition-all duration-300 ${!isSidebarOpen ? "px-0" : ""}`}>
                    <button
                        type="button"
                        onClick={handleLogout}
                        className={`sidebar-logout-btn flex items-center w-full text-slate-600 hover:bg-red-50 hover:text-red-600 transition-all duration-200 font-medium group border-0 bg-transparent ${isSidebarOpen ? "px-3 py-2.5 rounded-lg" : "justify-center py-3 px-0 rounded-none"}`}
                        title="Keluar dari Aplikasi"
                    >
                        <span className={`flex items-center ${!isSidebarOpen ? "justify-center w-full" : ""}`}>
                            <svg className={`w-5 h-5 text-slate-400 group-hover:text-red-600 transition-colors flex-shrink-0 ${isSidebarOpen ? "mr-3" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                            {isSidebarOpen && (
                                <span className="transition-opacity duration-300 overflow-hidden whitespace-nowrap truncate">
                                    Keluar dari Aplikasi
                                </span>
                            )}
                        </span>
                    </button>
                </div>
            </aside>

            <div className={`flex-1 flex flex-col transition-[margin-left] duration-300 overflow-hidden ${isSidebarOpen ? "md:ml-80" : "md:ml-20 ml-0"}`}>
                <nav className="app-header navbar navbar-expand bg-white border-bottom-0 shadow-sm flex-shrink-0 h-16 z-[999]">
                    <div className="container-fluid">
                        <ul className="navbar-nav">
                            <li className="nav-item">
                                <a
                                    className="nav-link text-dark no-outline"
                                    href="#"
                                    role="button"
                                    onClick={(event) => {
                                        event.preventDefault();
                                        setIsSidebarOpen((value) => !value);
                                    }}
                                >
                                    <i className="bi bi-list fs-5"></i>
                                </a>
                            </li>
                        </ul>

                        <ul className="navbar-nav align-items-center">
                            <li className="nav-item dropdown user-menu">
                                <a
                                    href="#"
                                    className="nav-link dropdown-toggle text-dark d-flex align-items-center gap-2 no-outline"
                                    data-bs-toggle="dropdown"
                                    onClick={(event) => event.preventDefault()}
                                >
                                    <div className="d-flex align-items-center justify-content-center rounded-circle bg-primary text-white fw-bold flex-shrink-0" style={{ width: 32, height: 32, fontSize: 13 }}>
                                        {initials}
                                    </div>
                                    <span className="d-none d-md-inline fw-medium text-dark">{calonName}</span>
                                </a>
                                <ul className="dropdown-menu dropdown-menu-lg dropdown-menu-end shadow-sm border-0">
                                    <li className="user-header bg-light text-dark d-flex flex-column align-items-center justify-content-center py-4 border-bottom">
                                        <div className="d-flex align-items-center justify-content-center rounded-circle bg-primary text-white fw-bold mb-3 overflow-hidden shadow-sm" style={{ width: 72, height: 72, fontSize: 28 }}>
                                            {initials}
                                        </div>
                                        <p className="mb-0 fw-bold fs-5 text-dark">{calonName}</p>
                                        <small className="text-muted">{calonIdentifier}</small>
                                    </li>
                                    <li className="user-footer p-3 bg-white d-flex flex-column gap-2">
                                        <button type="button" className="btn btn-outline-secondary w-100 text-start" onClick={() => setShowA11yModal(true)}>
                                            <i className="bi bi-universal-access me-2"></i>Aksesibilitas
                                        </button>
                                        <hr className="my-2" />
                                        <button type="button" onClick={handleLogout} className="btn btn-outline-danger w-100 text-start">
                                            <i className="bi bi-box-arrow-right me-2"></i>Logout
                                        </button>
                                    </li>
                                </ul>
                            </li>
                        </ul>
                    </div>
                </nav>

                <main id="main-content" className="flex-1 overflow-y-auto relative bg-slate-50 d-flex flex-col" tabIndex="-1">
                    <div className="relative min-h-full flex flex-col flex-1 pb-4">
                        <div className="app-content-header py-3">
                            <div className="container-fluid px-4">
                                <div className="row align-items-center">
                                    <div className="col-sm-8 text-start">
                                        <h3 className="mb-0 text-dark fw-bold">{activeMenu.label}</h3>
                                        {activeMenu.description && (
                                            <p className="text-sm text-muted mb-0 mt-1">{activeMenu.description}</p>
                                        )}
                                    </div>
                                    <div>
                                        <ol className="breadcrumb mb-0">
                                            {breadcrumbItems.map((item, index) => {
                                                const isLast = index === breadcrumbItems.length - 1;

                                                return (
                                                    <li key={item.link ?? item.name} className={`breadcrumb-item ${isLast ? "active text-muted" : ""}`}>
                                                        {isLast || !item.link ? item.name : <Link to={item.link}>{item.name}</Link>}
                                                    </li>
                                                );
                                            })}
                                        </ol>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="app-content pt-2 pb-4 flex-1">
                            <div className="container-fluid px-3">
                                <div className="row">
                                    <div className="col-12">
                                        <Outlet />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <footer className="text-center py-3 border-top mt-auto bg-white flex-shrink-0">
                            <small className="text-muted">
                                &copy; {new Date().getFullYear()} SMK BOPKRI 2 Yogyakarta - Universitas Atma Jaya Yogyakarta
                            </small>
                        </footer>
                    </div>
                </main>
            </div>

            <Modal show={showA11yModal} onClose={() => setShowA11yModal(false)} title="Pilihan Aksesibilitas" size="sm">
                <div className="d-flex flex-column gap-3 py-2 text-start">
                    {[
                        ["highContrast", "bi-contrast", "Kontras Tinggi"],
                        ["largeText", "bi-zoom-in", "Teks Besar"],
                        ["dyslexiaFont", "bi-fonts", "Font Disleksia"],
                        ["reduceMotion", "bi-hourglass-split", "Kurangi Animasi"],
                    ].map(([key, icon, label]) => (
                        <div className="d-flex justify-content-between align-items-center" key={key}>
                            <div className="d-flex align-items-center gap-2">
                                <i className={`bi ${icon} text-muted fs-5`}></i>
                                <span className="text-sm font-semibold text-slate-700">{label}</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => togglePreference(key)}
                                className={`btn btn-sm ${preferences[key] ? "btn-primary" : "btn-outline-secondary"}`}
                            >
                                {preferences[key] ? "Aktif" : "Nonaktif"}
                            </button>
                        </div>
                    ))}
                </div>
            </Modal>
        </div>
    );
};

export default CalonSiswaAuthenticatedLayout;
