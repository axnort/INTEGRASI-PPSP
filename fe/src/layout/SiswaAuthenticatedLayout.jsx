import { useMemo, useState, useEffect } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigate } from "react-router";
import { useSiswaAlumniAuth } from "../context/SiswaAlumniAuthContext.jsx";
import { useSiswaAuth } from "../context/SiswaAuthContext.jsx";
import { useAccessibility } from "../context/AccessibilityContext.jsx";
import { useLessonPlanNotification } from "../utils/kurikulum/lessonPlanNotification";
import Modal from "../components/ui/Modal.jsx";
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from "framer-motion";
import { SISWA_KEUANGAN_MENU_ITEMS } from "./SiswaKeuanganMenus.js";

const navItems = [
    {
        to: "/siswa/dashboard",
        label: "Dashboard",
        description: "Tinjau ringkasan nilai dan aktivitas belajar Anda.",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
        ),
        breadcrumb: [
            { name: "Dashboard", link: null },
        ],
    },
    {
        to: "/siswa/profile",
        label: "Profil Saya",
        description: "Lihat data pribadi siswa.",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
        ),
        breadcrumb: [
            { name: "Profil Saya", link: null },
        ],
    },
    {
        to: "/siswa/poin-prestasi",
        label: "Poin Prestasi",
        description: "Lihat akumulasi dan riwayat poin prestasi.",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
        ),
        breadcrumb: [
            { name: "Poin Prestasi", link: null },
        ],
    },
    {
        to: "/siswa/poin-pelanggaran",
        label: "Poin Pelanggaran",
        description: "Lihat akumulasi dan riwayat poin pelanggaran.",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
        ),
        breadcrumb: [
            { name: "Poin Pelanggaran", link: null },
        ],
    },
    {
        to: "/siswa/jadwal-pelajaran",
        label: "Jadwal Pelajaran",
        description: "Lihat jadwal pelajaran kelas.",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
        ),
        breadcrumb: [
            { name: "Jadwal Pelajaran", link: null },
        ],
    },
    {
        to: "/siswa/presensi",
        label: "Presensi",
        description: "Lihat riwayat presensi siswa.",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
            </svg>
        ),
        breadcrumb: [
            { name: "Profil Saya", link: "/siswa/profile" },
            { name: "Presensi", link: null },
        ],
    },
    {
        label: "PKL",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
        ),
        children: [
            {
                to: "/siswa/pengajuan-mitra",
                label: "Perusahaan",
                description: "Lihat dan ajukan data mitra perusahaan PKL.",
                requiredMenu: "Lihat Pengajuan Mitra",
                breadcrumb: [
                    { name: "Profil Saya", link: "/siswa/profile" },
                    { name: "Mitra PKL", link: null },
                ],
            },
            {
                to: "/siswa/pendaf-pkl",
                label: "Pendaftaran PKL",
                description: "Daftar PKL sekolah.",
                requiredMenu: "Lihat Pendaftaran PKL Siswa",
                breadcrumb: [
                    { name: "Profil Saya", link: "/siswa/profile" },
                    { name: "Pendaftaran PKL", link: null },
                ],
            },
            {
                to: "/siswa/laporan-pkl",
                label: "Pengajuan Laporan PKL",
                description: "Kirim laporan PKL.",
                requiredMenu: "Tambah Link Laporan PKL",
                breadcrumb: [
                    { name: "Profil Saya", link: "/siswa/profile" },
                    { name: "Laporan PKL", link: null },
                ],
            },
        ],
    },
    {
        label: "Lesson Plan",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
        ),
        children: [
            {
                to: "/siswa/lesson-plan",
                label: "Lesson Plan Aktif",
                description: "Lihat rencana pelaksanaan pembelajaran kelas aktif.",
                breadcrumb: [
                    { name: "Profil Saya", link: "/siswa/profile" },
                    { name: "Lesson Plan Aktif", link: null },
                ],
            },
            {
                to: "/siswa/rekap-lesson-plan",
                label: "Rekap Lesson Plan",
                description: "Lihat rekapitulasi rencana pelaksanaan pembelajaran.",
                breadcrumb: [
                    { name: "Profil Saya", link: "/siswa/profile" },
                    { name: "Rekap Lesson Plan", link: null },
                ],
            },
        ],
    },
    {
        to: "/siswa/booking-buku",
        label: "Booking Buku",
        description: "Kelola dan lakukan pemesanan buku perpustakaan secara online.",
        systemTitle: "Sistem Informasi Perpustakaan Sekolah",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
        ),
        breadcrumb: [
            { name: "Profil Saya", link: "/siswa/profile" },
            { name: "Booking Buku", link: null },
        ],
    },
    ...SISWA_KEUANGAN_MENU_ITEMS,
];

const getInitials = (name = "Siswa") => {
    const words = String(name).trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return "S";
    return words.slice(0, 2).map((word) => word[0]).join("").toUpperCase();
};

const getSiswaName = (siswa) =>
    siswa?.nama_siswa_tetap
    || siswa?.nama_siswa
    || siswa?.nama
    || siswa?.name
    || "Siswa";

const getSiswaIdentifier = (siswa) =>
    siswa?.nisn_siswa
    || siswa?.nisn
    || siswa?.email_siswa
    || siswa?.email
    || "Siswa";

const SiswaAuthenticatedLayout = () => {
    const { user: siswa, actorType, loading, logout } = useSiswaAlumniAuth();
    const { preferences, togglePreference } = useAccessibility();
    const { sidebarNotifications, markLatestSeen, latestLessonPlanId } = useLessonPlanNotification();
    
    const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
        return window.innerWidth > 768;
    });
    
    const [showA11yModal, setShowA11yModal] = useState(false);
    const [openSubmenus, setOpenSubmenus] = useState({});
    
    const navigate = useNavigate();
    const location = useLocation();

    const activeMenu = useMemo(() => {
        for (const item of navItems) {
            if (item.to && location.pathname === item.to) {
                return item;
            }
            if (Array.isArray(item.children)) {
                const found = item.children.find((child) => location.pathname === child.to);
                if (found) {
                    return found;
                }
            }
        }
        return navItems[0];
    }, [location.pathname]);

    useEffect(() => {
        let isMounted = true;
        let timer;
        const activeParent = navItems.find((item) =>
            item.children?.some((child) => location.pathname === child.to)
        );
        if (activeParent) {
            timer = setTimeout(() => {
                if (isMounted) {
                    setOpenSubmenus(prev => ({ ...prev, [activeParent.label]: true }));
                }
            }, 0);
        }
        return () => {
            isMounted = false;
            if (timer) clearTimeout(timer);
        };
    }, [location.pathname]);

    useEffect(() => {
        if (location.pathname === "/siswa/lesson-plan" && latestLessonPlanId > 0) {
            markLatestSeen(latestLessonPlanId);
        }
    }, [location.pathname, latestLessonPlanId, markLatestSeen]);

    const isMenuActive = (item) => {
        if (!item?.to) return false;
        return location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
    };

    const isGroupActive = (item) => {
        if (!Array.isArray(item?.children)) return false;
        return item.children.some((child) => isMenuActive(child));
    };

    const toggleSubmenu = (name) => {
        setOpenSubmenus((prev) => ({ ...prev, [name]: !prev[name] }));
    };

    const renderLink = (item, indent = false) => {
        const isActive = isMenuActive(item);
        const hasNotif = item.to && sidebarNotifications?.[item.to];
        return (
            <motion.li
                key={item.to}
                layout
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className={`mb-1 transition-all duration-300 ${isSidebarOpen ? "mx-3" : "mx-0"}`}
                title={!isSidebarOpen ? item.label : ""}
            >
                <Link
                    to={item.to}
                    onClick={() => {
                        if (window.innerWidth < 768) {
                            setIsSidebarOpen(false);
                        } else if (!isSidebarOpen) {
                            setIsSidebarOpen(true);
                        }
                    }}
                    className={`sidebar-link flex items-center transition-all duration-200 relative ${isActive ? "active" : ""} ${isSidebarOpen ? "rounded-lg" : "rounded-none"} ${isSidebarOpen
                        ? (indent ? "py-2 px-3 pl-10 text-sm" : "py-2.5 px-3 text-base")
                        : "justify-center py-3 px-0 w-full"
                        } ${isActive
                            ? "bg-brand-primary-500 text-white font-medium shadow-sm"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-normal"
                        }`}
                >
                    <span className={`flex-shrink-0 flex items-center justify-center transition-transform ${!isSidebarOpen && !indent ? "scale-110" : ""}`}>
                        {item.icon || (
                            isActive ? (
                                <svg className="w-1.5 h-1.5" fill="currentColor" viewBox="0 0 8 8">
                                    <circle cx="4" cy="4" r="3" />
                                </svg>
                            ) : (
                                <svg className="w-1.5 h-1.5" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 8 8">
                                    <circle cx="4" cy="4" r="3" />
                                </svg>
                            )
                        )}
                    </span>
                    {isSidebarOpen && (
                        <motion.span
                            initial={{ opacity: 0, x: -5 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="ml-3 overflow-hidden whitespace-nowrap truncate"
                        >
                            {item.label}
                        </motion.span>
                    )}
                    {hasNotif && (
                        <span 
                            className={`flex h-2 w-2 relative ${isSidebarOpen ? "ml-auto" : "absolute top-2 right-2 z-10"}`}
                            style={{ zIndex: 9999 }}
                        >
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 sidebar-notif-ping"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 sidebar-notif-dot"></span>
                        </span>
                    )}
                </Link>
            </motion.li>
        );
    };

    const renderSubmenu = (item) => {
        const groupActive = isGroupActive(item);
        const isOpen =
            openSubmenus[item.label] !== undefined
                ? openSubmenus[item.label]
                : groupActive;

        const hasChildNotification = Array.isArray(item.children) && item.children.some(
            (child) => child.to && sidebarNotifications?.[child.to]
        );

        return (
            <motion.li
                key={item.label}
                layout
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className={`mb-1 transition-all duration-300 ${isSidebarOpen ? "mx-3" : "mx-0"}`}
                title={!isSidebarOpen ? item.label : ""}
            >
                <button
                    type="button"
                    onClick={() => {
                        if (isSidebarOpen) {
                            toggleSubmenu(item.label);
                        } else {
                            setIsSidebarOpen(true);
                            setOpenSubmenus(prev => ({ ...prev, [item.label]: true }));
                        }
                    }}
                    className={`sidebar-btn flex items-center w-full transition-all duration-200 text-left border-0 bg-transparent relative ${isSidebarOpen
                        ? "px-3 py-2.5 justify-between rounded-lg"
                        : "justify-center py-3 px-0 rounded-none"
                        } ${groupActive && !isOpen ? "bg-slate-100 text-brand-primary-500 font-semibold"
                            : groupActive ? "text-brand-primary-500 font-semibold"
                                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-normal"
                        } ${groupActive ? "group-active" : ""}`}
                >
                    <div className={`flex items-center ${!isSidebarOpen ? "justify-center w-full" : ""}`}>
                        <span className={`flex-shrink-0 flex items-center justify-center transition-transform ${!isSidebarOpen ? "scale-110" : ""}`}>
                            {item.icon}
                        </span>
                        {isSidebarOpen && (
                            <motion.span
                                initial={{ opacity: 0, x: -5 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="ml-3 overflow-hidden whitespace-nowrap truncate"
                            >
                                {item.label}
                            </motion.span>
                        )}
                    </div>
                    {isSidebarOpen && (
                        <motion.span
                            animate={{ rotate: isOpen ? 180 : 0 }}
                            className="transition-all duration-200 flex items-center gap-2"
                        >
                            {hasChildNotification && (
                                <span className="flex h-2 w-2 relative" style={{ zIndex: 9999 }}>
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 sidebar-notif-ping"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 sidebar-notif-dot"></span>
                                </span>
                            )}
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                        </motion.span>
                    )}
                    {!isSidebarOpen && hasChildNotification && (
                        <span 
                            className="absolute top-2 right-2 z-10 flex h-2 w-2"
                            style={{ zIndex: 9999 }}
                        >
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 sidebar-notif-ping"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 sidebar-notif-dot"></span>
                        </span>
                    )}
                </button>
                <AnimatePresence>
                    {isOpen && isSidebarOpen && (
                        <motion.ul
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="list-none p-0 py-1 overflow-hidden"
                        >
                            {item.children.map((child) => renderLink(child, true))}
                        </motion.ul>
                    )}
                </AnimatePresence>
            </motion.li>
        );
    };

    const siswaName = getSiswaName(siswa);
    const siswaIdentifier = getSiswaIdentifier(siswa);
    const initials = getInitials(siswaName);
    const breadcrumbItems = activeMenu.breadcrumb || [{ name: activeMenu.label, link: null }];

    const toggleSidebar = () => {
        setIsSidebarOpen((value) => !value);
    };

    const handleLogout = async () => {
        await logout();
        navigate("/siswa/login", { replace: true });
    };

    if (loading) {
        return (
            <div className="min-vh-100 d-flex align-items-center justify-content-center bg-slate-50">
                <div className="text-center text-muted">
                    <div className="spinner-border spinner-border-sm text-primary mb-2" role="status">
                        <span className="visually-hidden">Memuat...</span>
                    </div>
                    <div className="small">Memuat data siswa...</div>
                </div>
            </div>
        );
    }

    if (!siswa || actorType !== "siswa") {
        return <Navigate to="/siswa/login" replace />;
    }

    const overlay = (
        <AnimatePresence>
            {isSidebarOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setIsSidebarOpen(false)}
                    className="fixed inset-0 bg-black/50 z-[95] md:hidden"
                />
            )}
        </AnimatePresence>
    );

    return (
        <div className="flex h-screen w-full overflow-hidden bg-slate-50 font-roboto text-gray-900">
            {overlay}

            <aside
                className={`fixed inset-y-0 left-0 transform transition-all duration-300 ease-in-out z-[1100] md:z-[1000] bg-white text-slate-700 border-r border-slate-200 shadow-xl flex flex-col ${
                    isSidebarOpen ? "translate-x-0 w-80" : "md:translate-x-0 w-20 -translate-x-full"
                }`}
            >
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
                        <span className="m-0 text-brand-primary-500 text-md font-bold font-montserrat tracking-tight leading-tight whitespace-normal uppercase block" title="SMK BOPKRI 2 Yogyakarta">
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
                        {navItems.map((item) => {
                            if (item.children) {
                                return renderSubmenu(item);
                            }
                            return renderLink(item);
                        })}
                    </ul>
                </nav>

                <div className={`p-4 border-t border-slate-200 bg-slate-50 transition-all duration-300 ${!isSidebarOpen ? "px-0" : ""}`}>
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleLogout}
                        className={`sidebar-logout-btn flex items-center w-full text-slate-600 hover:bg-red-50 hover:text-red-600 transition-all duration-200 font-medium group border-0 bg-transparent ${
                            isSidebarOpen ? "px-3 py-2.5 rounded-lg" : "justify-center py-3 px-0 rounded-none"
                        }`}
                        title="Keluar dari Aplikasi"
                    >
                        <div className={`flex items-center ${!isSidebarOpen ? "justify-center w-full" : ""}`}>
                            <svg className={`w-5 h-5 text-slate-400 group-hover:text-red-600 transition-colors flex-shrink-0 ${isSidebarOpen ? "mr-3" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                            {isSidebarOpen && (
                                <span className="transition-opacity duration-300 overflow-hidden whitespace-nowrap truncate">
                                    Keluar dari Aplikasi
                                </span>
                            )}
                        </div>
                    </motion.button>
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
                                        toggleSidebar();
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
                                    <div
                                        className="d-flex align-items-center justify-content-center rounded-circle bg-primary text-white fw-bold flex-shrink-0"
                                        style={{ width: 32, height: 32, fontSize: 13 }}
                                    >
                                        {initials}
                                    </div>
                                    <span className="d-none d-md-inline fw-medium text-dark">{siswaName}</span>
                                </a>
                                <ul className="dropdown-menu dropdown-menu-lg dropdown-menu-end shadow-sm border-0">
                                    <li className="user-header bg-light text-dark d-flex flex-column align-items-center justify-content-center py-4 border-bottom">
                                        <div
                                            className="d-flex align-items-center justify-content-center rounded-circle bg-primary text-white fw-bold mb-3 overflow-hidden shadow-sm"
                                            style={{ width: 72, height: 72, fontSize: 28 }}
                                        >
                                            {initials}
                                        </div>
                                        <p className="mb-0 fw-bold fs-5 text-dark">{siswaName}</p>
                                        <small className="text-muted">{siswaIdentifier}</small>
                                    </li>
                                    <li className="user-footer p-3 bg-white d-flex flex-column gap-2">
                                        <button
                                            type="button"
                                            className="btn btn-outline-secondary w-100 text-start"
                                            onClick={() => setShowA11yModal(true)}
                                        >
                                            <i className="bi bi-universal-access me-2"></i>Aksesibilitas
                                        </button>
                                        <hr className="my-2" />
                                        <button
                                            type="button"
                                            onClick={handleLogout}
                                            className="btn btn-outline-danger w-100 text-start"
                                        >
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
                                                    <li
                                                        key={item.link ?? item.name}
                                                        className={`breadcrumb-item ${isLast ? "active text-muted" : ""}`}
                                                    >
                                                        {isLast || !item.link ? (
                                                            item.name
                                                        ) : (
                                                            <Link to={item.link}>{item.name}</Link>
                                                        )}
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

            <Modal
                show={showA11yModal}
                onClose={() => setShowA11yModal(false)}
                title="Pilihan Aksesibilitas"
                size="sm"
            >
                <div className="d-flex flex-column gap-3 py-2 text-start">
                    <div className="d-flex justify-content-between align-items-center">
                        <div className="d-flex align-items-center gap-2">
                            <i className="bi bi-contrast text-muted fs-5"></i>
                            <span className="text-sm font-semibold text-slate-700">Kontras Tinggi</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => togglePreference("highContrast")}
                            className={`btn btn-sm ${preferences.highContrast ? "btn-primary" : "btn-outline-secondary"}`}
                        >
                            {preferences.highContrast ? "Aktif" : "Nonaktif"}
                        </button>
                    </div>
                    <div className="d-flex justify-content-between align-items-center">
                        <div className="d-flex align-items-center gap-2">
                            <i className="bi bi-zoom-in text-muted fs-5"></i>
                            <span className="text-sm font-semibold text-slate-700">Teks Besar</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => togglePreference("largeText")}
                            className={`btn btn-sm ${preferences.largeText ? "btn-primary" : "btn-outline-secondary"}`}
                        >
                            {preferences.largeText ? "Aktif" : "Nonaktif"}
                        </button>
                    </div>
                    <div className="d-flex justify-content-between align-items-center">
                        <div className="d-flex align-items-center gap-2">
                            <i className="bi bi-fonts text-muted fs-5"></i>
                            <span className="text-sm font-semibold text-slate-700">Font Disleksia</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => togglePreference("dyslexiaFont")}
                            className={`btn btn-sm ${preferences.dyslexiaFont ? "btn-primary" : "btn-outline-secondary"}`}
                        >
                            {preferences.dyslexiaFont ? "Aktif" : "Nonaktif"}
                        </button>
                    </div>
                    <div className="d-flex justify-content-between align-items-center">
                        <div className="d-flex align-items-center gap-2">
                            <i className="bi bi-hourglass-split text-muted fs-5"></i>
                            <span className="text-sm font-semibold text-slate-700">Kurangi Animasi</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => togglePreference("reduceMotion")}
                            className={`btn btn-sm ${preferences.reduceMotion ? "btn-primary" : "btn-outline-secondary"}`}
                        >
                            {preferences.reduceMotion ? "Aktif" : "Nonaktif"}
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default SiswaAuthenticatedLayout;
