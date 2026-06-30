// @refresh reset
import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { useLessonPlanNotification } from '../../utils/kurikulum/lessonPlanNotification';

export const menuConfig = [
    {
        group: 'Dashboard',
        icon: 'bi-speedometer',
        items: [
            { text: 'Dashboard', path: '/dashboard' },
            { text: 'Dashboard RKT', path: '/dashboard-rkt', ability: 'Dashboard RKT' },
            { text: 'Dashboard Keuangan', path: '/dashboard-keuangan', ability: 'Dashboard Keuangan' },
        ],
    },
    {
        group: 'Perencanaan',
        icon: 'bi-calendar3',
        items: [
            { text: 'Tahun Anggaran', path: '/tahun-anggaran', ability: 'Menampilkan Thn Anggaran' },
            // { text: 'Tahun Akademik', path: '/tahun-akademik', ability: 'Menampilkan Thn Akademik' },
            { text: 'Chart of Account', path: '/coa', ability: 'Menampilkan COA' },
            { text: 'Jenis Tarif', path: '/jenis-tarif', ability: 'Menampilkan Jenis Tarif' },
            { text: 'Data Tarif', path: '/tarif', ability: 'Menampilkan Tarif' },
            { text: 'RKA', path: '/susun-rka', ability: 'Menampilkan RKA' },
            { text: 'Kegiatan', path: '/kegiatan', ability: 'Menampilkan Kegiatan' },
            { text: 'RKT', path: '/susun-rkt', ability: 'Menampilkan RKT' },
            { text: 'Evaluasi RKT', path: '/evaluasi-rkt', ability: 'Menampilkan Evaluasi RKT' },
            { text: 'Sumber Dana', path: '/sumber-dana', ability: 'Menampilkan Sumber Dana' },
            { text: 'FPD', path: '/fpd', ability: 'Menampilkan FPD' },
        ],
    },
    {
        group: 'Keuangan',
        icon: 'bi-wallet2',
        items: [
            { text: 'Penerimaan', path: '/pencatatan-penerimaan', ability: 'Menampilkan Penerimaan' },
            { text: 'Tagihan Siswa', path: '/bayar-tagihan', role: 'siswa' },
            { text: 'Kelola Tagihan', path: '/kelola-tagihan', ability: 'Menambah Tagihan Siswa' },
            { text: 'Bayar Tagihan', path: '/bayar-tagihan-siswa', ability: ['Membayar Tagihan Siswa', 'Menambah Tagihan Siswa'] },
            { text: 'Jenis Tagihan', path: '/jenis-tagihan', ability: 'Menampilkan Jenis Tagihan' },
            { text: 'Metode Pembayaran', path: '/jenis-pembayaran', ability: 'Menampilkan Jenis Bayar' },
        ],
    },
    // {
    //     group: 'Inventaris',
    //     icon: 'bi-box-seam',
    //     items: [
    //         { text: 'Inventaris', path: '/inventaris', ability: 'Menampilkan Inventaris' },
    //     ],
    // },
    {
        group: 'Administrasi',
        icon: 'bi-gear',
        items: [
            { text: 'Unit', path: '/unit', ability: 'Menampilkan Unit' },
            { text: 'Ref Penerimaan', path: '/ref-penerimaan', ability: 'Menampilkan RefPenerimaan' },
            { text: 'Penjaminan Mutu', path: '/ref-penjaminan-mutu', ability: 'Menampilkan Ref PM' },
            { text: 'Hak Akses', path: '/hak-akses', ability: 'Mengelola Hak Akses' },
            { text: 'Log Sistem', path: '/keuangan/log-sistem', ability: ['Melihat Log Akses', 'Melihat Log Aktivitas'] },
        ],
    },
    {
        group: 'Verifikasi',
        icon: 'bi-shield-check',
        items: [
            { text: 'Verifikasi RKA', path: '/verifikasi-rka', ability: 'Memverifikasi RKA' },
            { text: 'Verifikasi RKT', path: '/verifikasi-rkt', ability: 'Memverifikasi RKT' },
            { text: 'Verifikasi FPD', path: '/verifikasi-fpd', ability: 'Memverifikasi FPD' },
            { text: 'Verifikasi Pembayaran', path: '/verifikasi-pembayaran-siswa', ability: 'Memverifikasi Pemb Siswa' },
            { text: 'Verifikasi Evaluasi RKT', path: '/verifikasi-evaluasi-rkt', ability: 'Memverifikasi Eval RKT' },
        ],
    },
    {
        group: 'Laporan',
        icon: 'bi-file-earmark-bar-graph',
        items: [
            { text: 'Kas Masuk (KM)', path: '/laporan-km', ability: 'Lap Penerimaan KM' },
            { text: 'Kas Keluar (KK)', path: '/laporan-kk', ability: 'Lap Pengeluaran KK' },
            { text: 'RKAS', path: '/laporan-rkas', ability: 'Lap RKAS' },
            { text: 'Lap. Yayasan', path: '/laporan-yayasan', ability: 'Mengekspor Lap Yayasan' },
            { text: 'Lap Kas Umum', path: '/laporan-kas-umum', ability: 'Lap Kas Umum' },
        ],
    },
];

const Sidebar = ({ notifications = {} }) => {
    const { user, role, abilities, logout } = useAuth();
    const location = useLocation();

    const { sidebarNotifications: lessonPlanNotifications } = useLessonPlanNotification();

    const mergedNotifications = React.useMemo(() => {
        const isSiswa = String(role || '').toLowerCase() === 'siswa';
        return {
            ...(isSiswa ? lessonPlanNotifications : {}),
            ...notifications,
        };
    }, [lessonPlanNotifications, notifications, role]);

    // Initialize openGroups based on the current location so the active group is open on first load
    const [openGroups, setOpenGroups] = useState(() => {
        const initialState = {};
        menuConfig.forEach((group) => {
            const hasActivePage = group.items.some(
                (item) => window.location.pathname === item.path || window.location.pathname.startsWith(item.path + '/')
            );
            if (hasActivePage) {
                initialState[group.group] = true;
            }
        });
        return initialState;
    });

    // Pantau penutupan hamburger menu (melalui class sidebar-collapse di body)
    React.useEffect(() => {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.attributeName === 'class') {
                    if (document.body.classList.contains('sidebar-collapse')) {
                        setOpenGroups({}); // Tutup semua submenu saat sidebar mengecil
                    } else {
                        // Buka kembali menu aktif saat sidebar terbuka kembali
                        setOpenGroups((prev) => {
                            const next = { ...prev };
                            let changed = false;
                            menuConfig.forEach((group) => {
                                const hasActivePage = group.items.some(
                                    (item) => location.pathname === item.path || location.pathname.startsWith(item.path + '/')
                                );
                                if (hasActivePage && !prev[group.group]) {
                                    next[group.group] = true;
                                    changed = true;
                                }
                            });
                            return changed ? next : prev;
                        });
                    }
                }
            });
        });

        observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });

        return () => observer.disconnect();
    }, []);

    // Automatically open the group if the user navigates to a new page via other links
    React.useEffect(() => {
        setOpenGroups((prev) => {
            const next = { ...prev };
            let changed = false;
            menuConfig.forEach((group) => {
                const hasActivePage = group.items.some(
                    (item) => location.pathname === item.path || location.pathname.startsWith(item.path + '/')
                );
                if (hasActivePage && !prev[group.group]) {
                    next[group.group] = true;
                    changed = true;
                }
            });
            return changed ? next : prev;
        });
    }, [location.pathname]);

    const toggleGroup = (group) => {
        setOpenGroups((prev) => ({ ...prev, [group]: !prev[group] }));
    };

    return (
        <>
            <aside className="app-sidebar fixed inset-y-0 left-0 transform transition-all duration-300 ease-in-out z-[100] md:z-[1000] bg-white text-slate-700 border-r border-slate-200 shadow-xl flex flex-col translate-x-0 w-80" data-bs-theme="light">
                {/* Sidebar Brand - h-16 matches sim_sdm_fe */}
                <div className="h-16 bg-white border-b border-slate-200 flex items-center px-3 gap-0 relative transition-all duration-300">
                    <div className="flex items-center justify-center transition-all duration-300 w-11">
                        <img src="/logo_school.png" alt="Logo SMK BOPKRI 2" className="object-contain flex-shrink-0 w-12 h-12 transition-all duration-300 rounded-md" title="SMK BOPKRI 2 Yogyakarta" />
                    </div>
                    <div className="flex flex-col min-w-0 transition-all duration-300 overflow-hidden w-auto opacity-100 sidebar-brand-text">
                        <div className="m-0 text-slate-800 text-[15px] font-semibold font-montserrat tracking-tight leading-tight whitespace-nowrap uppercase">
                            SMK BOPKRI 2 YOGYAKARTA
                        </div>
                    </div>
                </div>

                {/* Sidebar Wrapper */}
                <div className="flex-1 overflow-y-auto custom-scrollbar sidebar-wrapper py-4">
                    <nav>
                        <ul className="list-none p-0 m-0">
                            {menuConfig.map((group) => {
                                const filteredItems = group.items.filter((item) => {
                                    if (item.role && role !== item.role) return false;
                                    if (item.ability) {
                                        if (Array.isArray(item.ability)) {
                                            const hasAnyAbility = item.ability.some(ab => abilities?.includes(`menu:${ab}`));
                                            if (!hasAnyAbility) return false;
                                        } else {
                                            if (!abilities?.includes(`menu:${item.ability}`)) return false;
                                        }
                                    }
                                    return true;
                                });

                                if (filteredItems.length === 0) return null;

                                const hasActivePage = filteredItems.some(
                                    (item) => location.pathname === item.path || location.pathname.startsWith(item.path + '/')
                                );
                                const isGroupOpen = !!openGroups[group.group];
                                const hasChildNotification = filteredItems.some(
                                    (item) => item.path && mergedNotifications?.[item.path]
                                );

                                return (
                                    <li className="mb-1 transition-all duration-300 mx-3" key={group.group}>
                                        <button
                                            onClick={() => toggleGroup(group.group)}
                                            className={`flex items-center w-full transition-all duration-200 text-left px-3 py-2.5 rounded-lg border-0 cursor-pointer no-underline ${hasActivePage && !isGroupOpen
                                                ? "bg-slate-100 text-brand-primary-500 font-semibold"
                                                : hasActivePage
                                                    ? "text-brand-primary-500 font-semibold bg-transparent"
                                                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-normal bg-transparent"
                                                }`}
                                            style={{ outline: 'none', textDecoration: 'none' }}
                                        >
                                            <div className="flex items-center">
                                                <span className="flex-shrink-0 flex items-center justify-center transition-transform">
                                                    <i className={`bi ${group.icon} text-lg`}></i>
                                                </span>
                                                <span className="ml-3 overflow-hidden whitespace-nowrap truncate sidebar-text">
                                                    {group.group}
                                                </span>
                                            </div>
                                            <span className={`transition-all duration-200 sidebar-arrow ml-auto ${isGroupOpen ? 'rotate-180' : ''} flex items-center gap-2`}>
                                                {hasChildNotification && (
                                                    <span className="flex h-2 w-2 relative">
                                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                                                    </span>
                                                )}
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                </svg>
                                            </span>
                                        </button>

                                        <AnimatePresence>
                                            {isGroupOpen && (
                                                <motion.ul
                                                    initial={{ height: 0, opacity: 0 }}
                                                    animate={{ height: "auto", opacity: 1 }}
                                                    exit={{ height: 0, opacity: 0 }}
                                                    className="list-none p-0 py-1 overflow-hidden"
                                                >
                                                    {filteredItems.map((item, index) => {
                                                        const isActive = location.pathname === item.path ||
                                                            location.pathname.startsWith(item.path + '/');

                                                        return (
                                                            <motion.li
                                                                key={item.text}
                                                                initial={{ opacity: 0, x: -10 }}
                                                                animate={{ opacity: 1, x: 0 }}
                                                                exit={{ opacity: 0, x: -10 }}
                                                                transition={{ delay: index * 0.05, duration: 0.2 }}
                                                                className="my-0.5 mx-3 relative"
                                                            >
                                                                <Link
                                                                    to={item.path}
                                                                    className={`flex items-center pl-11 pr-4 py-2 rounded-lg transition-all duration-200 ${isActive ? 'bg-brand-primary-500 text-white font-medium shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-normal'}`}
                                                                    style={{ textDecoration: 'none' }}
                                                                >
                                                                    <span className="flex-shrink-0 flex items-center justify-center transition-transform">
                                                                        {isActive ? (
                                                                            <svg className="w-1.5 h-1.5" fill="currentColor" viewBox="0 0 8 8">
                                                                                <circle cx="4" cy="4" r="3" />
                                                                            </svg>
                                                                        ) : (
                                                                            <svg className="w-1.5 h-1.5" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 8 8">
                                                                                <circle cx="4" cy="4" r="3" />
                                                                            </svg>
                                                                        )}
                                                                    </span>
                                                                    <span className="ml-3 overflow-hidden whitespace-nowrap truncate sidebar-text">
                                                                        {item.text}
                                                                    </span>
                                                                    {item.path && mergedNotifications?.[item.path] && (
                                                                        <span className="ml-auto flex h-2 w-2 relative">
                                                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                                                            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                                                                        </span>
                                                                    )}
                                                                </Link>
                                                            </motion.li>
                                                        );
                                                    })}
                                                </motion.ul>
                                            )}
                                        </AnimatePresence>
                                    </li>
                                );
                            })}
                        </ul>
                    </nav>
                </div>

                <div className="p-4 border-t border-slate-200 bg-slate-50 transition-all duration-300 sidebar-footer">
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={(e) => {
                            e.preventDefault();
                            logout();
                        }}
                        className="flex items-center w-full text-slate-600 hover:bg-red-50 hover:text-red-600 transition-all duration-200 font-medium group px-3 py-2.5 rounded-lg border-0 bg-transparent cursor-pointer"
                        title="Keluar dari Aplikasi"
                    >
                        <div className="flex items-center w-full justify-center">
                            <svg className="w-5 h-5 text-slate-400 group-hover:text-red-600 transition-colors flex-shrink-0 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                            <span className="transition-opacity duration-300 overflow-hidden whitespace-nowrap sidebar-text" style={{ fontSize: '13px' }}>
                                Keluar dari Aplikasi
                            </span>
                        </div>
                    </motion.button>
                </div>
            </aside>
            {/* Overlay untuk mobile saat sidebar terbuka */}
            <div
                className="sidebar-overlay"
                data-lte-toggle="sidebar"
                onClick={(e) => {
                    document.body.classList.remove('sidebar-open');
                    document.body.classList.add('sidebar-collapse');
                }}
            ></div>
        </>
    );
};

export default Sidebar;
