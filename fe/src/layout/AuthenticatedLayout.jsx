import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { Outlet, Navigate, Link, useLocation, useNavigate } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../context/AuthContext.jsx";
import { useAccessibility } from "../context/AccessibilityContext.jsx";
import { getKaryawan } from "../api/karyawan-api.js";
import { KESISWAAN_MENU_ITEMS } from "./KesiswaanMenus.js";
import { KEUANGAN_MENU_ITEMS } from "./KeuanganMenus.js";
import KesiswaanNotifications from "../components/kesiswaan/KesiswaanNotifications.jsx";
import Modal from "../components/ui/Modal.jsx";
import { PERPUSTAKAAN_MENU_ITEMS } from "./PerpustakaanMenu.js";
import { SARPRAS_MENU_ITEMS } from "./SarprasMenus.js";
import { useCoffeeshopAuth } from "../context/CoffeeshopAuthContext.jsx";
import CoffeeshopAuthenticatedLayout from "./CoffeeshopAuthenticatedLayout.jsx";
import { COFFEESHOP_MENU_ITEMS } from "./CoffeeshopMenus.js";
import { SDM_MENU_ITEMS } from "./SdmMenu.js";
import { KURIKULUM_MENU_ITEMS } from "./KurikulumMenus.js";
import { Wallet } from "lucide-react";

const STORAGE_URL =
    import.meta.env.VITE_STORAGE_URL ||
    import.meta.env.STORAGE_URL ||
    "http://127.0.0.1:8000/storage";

const API_URL =
    import.meta.env.VITE_API_URL ||
    import.meta.env.API_URL ||
    "http://127.0.0.1:8000/api";

const normalizeBreadcrumbItems = (items = []) =>
    items
        .map((item) => {
            if (typeof item === "string") {
                return { name: item, link: null };
            }

            return {
                name: item?.name ?? item?.label ?? "",
                link: item?.link ?? item?.path ?? null,
            };
        })
        .filter((item) => item.name);

const buildMenuTree = (items, trail = []) =>
    items.map((item) => {
        // Automatically build the breadcrumb from the group name and parent tree
        const itemBreadcrumb = [...trail, { name: item.name, link: item.path ?? null }];

        const nextItem = {
            ...item,
            breadcrumb: itemBreadcrumb,
        };

        if (Array.isArray(item.children)) {
            nextItem.children = buildMenuTree(item.children, itemBreadcrumb);
        }

        return nextItem;
    });

const MENU_ITEMS_RAW = [
    {
        name: "Dashboard",
        path: "/sdm/dashboard",
        requiredMenu: "dashboard_sdm_read",
        description: "Ringkasan data, statistik presensi, dan aktivitas terkini sistem.",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
        ),
        breadcrumb: [
            { name: "Dashboard", path: null }
        ]
    },
    {
        name: "Profil Saya",
        path: "/sdm/profile",
        requiredMenu: null,
        description: "Lihat dan perbarui informasi pribadi, ketugasan, dan detail akun Anda.",
        icon: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
        ),
        breadcrumb: [
            { name: "Dashboard", path: "/sdm/dashboard" },
            { name: "Profil Saya", path: null },
        ]
    },
    ...SDM_MENU_ITEMS,
];

const MENU_GROUPS = [
    {
        name: "Sumber Daya Manusia",
        icon: <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>,
        items: buildMenuTree(MENU_ITEMS_RAW, [{ name: "Sumber Daya Manusia", link: null }])
    },
    {
        name: "Keuangan",
        icon: <Wallet className="w-[18px] h-[18px]" strokeWidth={2} />,
        items: buildMenuTree(KEUANGAN_MENU_ITEMS, [{ name: "Keuangan", link: null }])
    },
    {
        name: "Kesiswaan",
        icon: <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" /></svg>,
        items: buildMenuTree(KESISWAAN_MENU_ITEMS, [{ name: "Kesiswaan", link: null }])
    },
    {
        name: "Perpustakaan",
        icon: <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>,
        items: buildMenuTree(PERPUSTAKAAN_MENU_ITEMS, [{ name: "Perpustakaan", link: null }])
    },
    {
        name: "Coffee Shop",
        icon: <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>,
        items: buildMenuTree(COFFEESHOP_MENU_ITEMS, [{ name: "Coffee Shop", link: null }])
    },
    {
        name: "Sarana Prasarana",
        icon: <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>,
        items: buildMenuTree(SARPRAS_MENU_ITEMS, [{ name: "Sarana Prasarana", link: null }])
    },
    {
        name: "Kurikulum",
        icon: <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>,
        items: buildMenuTree(KURIKULUM_MENU_ITEMS, [{ name: "Kurikulum", link: null }])
    }
];

const MENU_ITEMS = MENU_GROUPS.flatMap(g => g.items);

const getAllPaths = (items) => {
    let paths = [];
    items.forEach((item) => {
        if (item.path) paths.push(item);
        if (item.children) paths = paths.concat(getAllPaths(item.children));
    });
    return paths;
};

const findMenuTrail = (items, predicate, trail = []) => {
    for (const item of items) {
        const currentTrail = [...trail, item];
        if (predicate(item)) {
            return currentTrail;
        }
        if (item.children) {
            const childTrail = findMenuTrail(item.children, predicate, currentTrail);
            if (childTrail) return childTrail;
        }
    }
    return null;
};

const titleFromPath = (pathname) => {
    const segment = pathname.split("/").filter(Boolean).at(-1);
    if (!segment) return "Dashboard";
    return segment
        .split("-")
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
};

export default function AuthenticatedLayout() {
    const { user, loading, logout, activeRole, switchRole } = useAuth();
    const { preferences, togglePreference } = useAccessibility();
    const location = useLocation();
    const navigate = useNavigate();

    const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
        return window.innerWidth > 768;
    });

    const [openSubmenus, setOpenSubmenus] = useState({});
    const [collapsedGroups, setCollapsedGroups] = useState({});
    const [showRoleModal, setShowRoleModal] = useState(false);
    const [showA11yModal, setShowA11yModal] = useState(false);
    const [isSwitchingRole, setIsSwitchingRole] = useState(false);
    const [switchRoleError, setSwitchRoleError] = useState("");

    // Sidebar search state
    const [searchQuery, setSearchQuery] = useState("");
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(-1);
    const [employeeResults, setEmployeeResults] = useState([]);
    const [jurnalResults, setJurnalResults] = useState([]);
    const [pelatihanResults, setPelatihanResults] = useState([]);
    const [jurnalGlobalResults, setJurnalGlobalResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const searchRef = useRef(null);
    const searchInputRef = useRef(null);

    const allFlatPaths = useMemo(() => getAllPaths(MENU_ITEMS), []);

    const userMenuNames = useMemo(() =>
        Array.isArray(user?.menus) ? user.menus.map(m => m.nama_menu || m.NAMA_MENU) : []
        , [user?.menus]);

    const isAllowed = useCallback((item) => {
        if (item.roles) {
            if (!activeRole) return false;
            const roleName = String(activeRole.deskripsi_jabatan ?? "").trim().toLowerCase();
            const hasRole = item.roles.some(r => {
                const normTarget = r.toLowerCase();
                if (normTarget === "guru" && roleName === "guru pembimbing") {
                    return false;
                }
                return roleName === normTarget || roleName.includes(normTarget);
            });
            if (!hasRole) return false;
        }

        if (item.children) {
            return item.children.some(child => isAllowed(child));
        }

        if (!item.requiredMenu) return true;
        return userMenuNames.includes(item.requiredMenu);
    }, [userMenuNames, activeRole]);

    const filterChildren = (children) => {
        return children.filter(child => isAllowed(child));
    };

    // Search Logic
    const accessibleMenus = useMemo(() =>
        allFlatPaths.filter(m => isAllowed(m))
        , [allFlatPaths, isAllowed]);
    const filteredMenus = searchQuery
        ? accessibleMenus.filter(m =>
            m.name.toLowerCase().includes(searchQuery.toLowerCase())
        ).slice(0, 5)
        : [];

    const searchSections = [
        { title: "Menu", items: filteredMenus, type: "menu" },
        { title: "SDM", items: employeeResults, type: "employee" },
        { title: "Jurnal Saya", items: jurnalResults, type: "jurnal" },
        { title: "Semua Jurnal", items: jurnalGlobalResults, type: "jurnal" },
        { title: "Pelatihan/Prestasi Saya", items: pelatihanResults, type: "pelatihan" },
    ].filter(s => s.items.length > 0);

    const flatResults = searchSections.flatMap(s => s.items.map(i => ({ ...i, sectionType: s.type })));
    const totalResults = flatResults.length;

    useEffect(() => {
        if (!user || !searchQuery || searchQuery.length < 3) {
            setEmployeeResults([]);
            setJurnalResults([]);
            setPelatihanResults([]);
            setJurnalGlobalResults([]);
            setIsSearching(false);
            return;
        }

        const timer = setTimeout(async () => {
            setIsSearching(true);
            const token = localStorage.getItem("token");
            const headers = { Authorization: `Bearer ${token}`, Accept: "application/json" };

            const extractList = (res) => {
                if (!res) return [];
                const payload = res.data !== undefined ? res : { data: res };
                const data = payload.data;

                if (Array.isArray(data)) {
                    const listPayload = data[0];
                    if (Array.isArray(listPayload?.data)) return listPayload.data;
                    if (Array.isArray(listPayload)) return listPayload;
                    return data;
                }

                if (data && typeof data === 'object') {
                    if (Array.isArray(data.items)) return data.items;
                    if (Array.isArray(data.items?.data)) return data.items.data;
                    if (Array.isArray(data.data)) return data.data;
                }
                return [];
            };

            const currentUserNip = String(user.nip_karyawan ?? "");
            const isCurrentUserItem = (item) => String(item?.nip_karyawan ?? "") === currentUserNip;

            try {
                const fetchPromises = [];

                if (userMenuNames.includes("karyawan_read")) {
                    fetchPromises.push(
                        getKaryawan(1, 10, searchQuery).then(res => {
                            setEmployeeResults(extractList(res).slice(0, 5));
                        }).catch(err => {
                            console.error("Search Karyawan error", err);
                            setEmployeeResults([]);
                        })
                    );
                }

                setJurnalResults([]);
                setJurnalGlobalResults([]);
                const journalConfigs = [
                    { type: 'karyawan', endpoint: 'jurnal-karyawan', permission: 'jurnal_karyawan_read', validate: 'jurnal_karyawan_validate' },
                    { type: 'guru', endpoint: 'jurnal-guru', permission: 'jurnal_guru_read', validate: 'jurnal_guru_validate' },
                    { type: 'manajemen', endpoint: 'jurnal-manajemen', permission: 'jurnal_manajemen_read', validate: 'jurnal_manajemen_validate' },
                    { type: 'wali', endpoint: 'jurnal-wali', permission: 'jurnal_wali_read', validate: 'jurnal_wali_validate' }
                ];
                journalConfigs.forEach(conf => {
                    if (userMenuNames.includes(conf.permission)) {
                        const url = new URL(`${API_URL}/${conf.endpoint}`);
                        url.searchParams.append("filter", searchQuery);
                        url.searchParams.append("per_page", "1000");
                        fetchPromises.push(
                            fetch(url, { headers }).then(r => r.json()).then(res => {
                                let list = extractList(res);
                                const normalized = searchQuery.toLowerCase();

                                const personal = list.filter(i =>
                                    isCurrentUserItem(i) && (
                                        String(i.ketugasan_karyawan || i.ketugasan_guru || i.ketugasan_manajemen || i.ketugasan_wali || "").toLowerCase().includes(normalized) ||
                                        String(i.karyawan?.nama_karyawan || i.nama_karyawan || "").toLowerCase().includes(normalized)
                                    )
                                ).map(i => ({ ...i, _journalType: conf.type }));
                                setJurnalResults(prev => [...prev, ...personal].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 10));

                                if (userMenuNames.includes(conf.validate)) {
                                    const globalItems = list.filter(i =>
                                        !isCurrentUserItem(i) && (
                                            String(i.ketugasan_karyawan || i.ketugasan_guru || i.ketugasan_manajemen || i.ketugasan_wali || "").toLowerCase().includes(normalized) ||
                                            String(i.karyawan?.nama_karyawan || i.nama_karyawan || "").toLowerCase().includes(normalized) ||
                                            String(i.nip_karyawan || "").toLowerCase().includes(normalized)
                                        )
                                    ).map(i => ({ ...i, _journalType: conf.type }));
                                    setJurnalGlobalResults(prev => [...prev, ...globalItems].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 10));
                                }
                            }).catch(err => console.error(`Search ${conf.type} journal error`, err))
                        );
                    }
                });

                setPelatihanResults([]);
                const pelUrl = new URL(`${API_URL}/bukti-pelatihan`);
                const preUrl = new URL(`${API_URL}/bukti-prestasi`);
                pelUrl.searchParams.append("filter", searchQuery);
                preUrl.searchParams.append("filter", searchQuery);
                pelUrl.searchParams.append("per_page", "1000");
                preUrl.searchParams.append("per_page", "1000");

                fetchPromises.push(
                    Promise.all([
                        fetch(pelUrl, { headers }).then(r => r.json()),
                        fetch(preUrl, { headers }).then(r => r.json())
                    ]).then(([pelRes, preRes]) => {
                        const allItems = [
                            ...extractList(pelRes),
                            ...extractList(preRes)
                        ];
                        const normalized = searchQuery.toLowerCase();

                        const personal = allItems.filter(i =>
                            isCurrentUserItem(i) && (
                                String(i.nama_prestasi_pelatihan || i.nama_kegiatan || i.nama || i.judul || "").toLowerCase().includes(normalized) ||
                                String(i.nip_karyawan || "").toLowerCase().includes(normalized)
                            )
                        ).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
                        setPelatihanResults(personal.slice(0, 5));
                    }).catch(err => {
                        console.error("Search Pelatihan error", err);
                        setPelatihanResults([]);
                    })
                );

                await Promise.all(fetchPromises);
            } catch (err) {
                console.error("Global search error:", err);
            } finally {
                setIsSearching(false);
            }
        }, 400);

        return () => clearTimeout(timer);
    }, [searchQuery, user, user?.nip_karyawan, userMenuNames]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                setIsSearchOpen(true);
                setTimeout(() => searchInputRef.current?.focus(), 10);
            }
            if (e.key === 'Escape' && isSearchOpen) {
                setIsSearchOpen(false);
                setSearchQuery("");
                searchInputRef.current?.blur();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isSearchOpen]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (searchRef.current && !searchRef.current.contains(event.target)) {
                setIsSearchOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        setSelectedIndex(-1);
    }, [searchQuery]);

    const handleSearchKeyDown = (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex(prev => (prev < totalResults - 1 ? prev + 1 : prev));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex(prev => (prev > 0 ? prev - 1 : 0));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (selectedIndex >= 0 && selectedIndex < totalResults) {
                const selected = flatResults[selectedIndex];
                handleResultClick(selected);
            }
        }
    };

    const handleResultClick = (item) => {
        if (item.sectionType === "menu") {
            navigate(item.path);
        } else if (item.sectionType === "employee") {
            navigate(`/karyawan?search=${item.nip_karyawan}`);
        } else if (item.sectionType === "jurnal") {
            const id = item.id_tr_jurnal_karyawan || item.id_jurnal_mengajar || item.id_jurnal_manajemen || item.id_jurnal_wali;
            const path = item._journalType ? `/daftar-jurnal-${item._journalType}` : "/daftar-jurnal-karyawan";
            navigate(`${path}?search=${id}`);
        } else if (item.sectionType === "pelatihan") {
            navigate(`/bukti-pelatihan?search=${item.id_prestasi_pelatihan || item.id}`);
        }
        setIsSearchOpen(false);
        setSearchQuery("");
    };

    const isMenuActive = (menu) => {
        if (!menu?.path) return false;
        const exactMatch = location.pathname === menu.path;
        const prefixMatch = location.pathname.startsWith(`${menu.path}/`);
        const hasExactMatchElsewhere = allFlatPaths.some(
            (item) => item.path !== menu.path && location.pathname === item.path
        );
        return exactMatch || (prefixMatch && !hasExactMatchElsewhere);
    };

    const isGroupActive = (menu) => {
        if (!Array.isArray(menu?.children)) return false;
        return filterChildren(menu.children).some((child) => {
            if (child.children) return isGroupActive(child);
            return isMenuActive(child);
        });
    };

    useEffect(() => {
        const currentMenu = allFlatPaths.find(m => isMenuActive(m));
        if (currentMenu) {
            document.title = `${currentMenu.name} - SIMS`;
        } else {
            document.title = "SIM SDM";
        }
    }, [location.pathname, allFlatPaths]);

    const currentMenu = allFlatPaths.find(
        item => item.path && isMenuActive(item)
    );

    const breadcrumbTrail = findMenuTrail(
        MENU_ITEMS,
        (item) => item.path && isMenuActive(item)
    );

    let breadcrumbItems = normalizeBreadcrumbItems(
        currentMenu?.breadcrumb
        ?? breadcrumbTrail?.map((item) => ({
            name: item.name,
            path: item.path,
        }))
        ?? []
    );

    const pageDescription = currentMenu?.description ?? breadcrumbTrail?.at(-1)?.description ?? "";

    let pageTitle =
        breadcrumbItems.length > 0
            ? breadcrumbItems[breadcrumbItems.length - 1].name
            : titleFromPath(location.pathname);

    // Dynamic breadcrumbs and title for Validasi Perangkat Ajar page
    if (location.pathname === "/kurikulum/validasi-perangkat-ajar") {
        const searchParams = new URLSearchParams(location.search);
        const mapelId = searchParams.get("mapel");
        if (mapelId) {
            const unslugify = (slug) => {
                return slug
                    .split("-")
                    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                    .join(" ");
            };
            const mapelName = unslugify(mapelId);
            breadcrumbItems = [
                { name: "Validasi Perangkat Ajar", link: null },
                { name: mapelName, link: null }
            ];
            pageTitle = mapelName;
        } else {
            breadcrumbItems = [
                { name: "Validasi Perangkat Ajar", link: null }
            ];
            pageTitle = "Validasi Perangkat Ajar";
        }
    }

    // Dynamic breadcrumbs and title for Assign Menu page
    if (location.pathname === "/sdm/assign-menu" || location.pathname === "/assign-menu") {
        const searchParams = new URLSearchParams(location.search);
        const jabatanName = searchParams.get("jabatan");
        if (jabatanName) {
            breadcrumbItems = [
                ...breadcrumbItems,
                { name: jabatanName, link: null }
            ];
            pageTitle = `Assign Menu - ${jabatanName}`;
        }
    }

    const toggleSubmenu = (name) => {
        setOpenSubmenus((prev) => ({ ...prev, [name]: !prev[name] }));
    };

    const handleLogout = async () => {
        try {
            await logout();
            localStorage.removeItem("coffeeshop_auth_session");
            localStorage.removeItem("coffeeshop_auth_token");
            navigate("/login", { replace: true });
        } catch (e) {
            console.error("Logout error", e);
            localStorage.removeItem("coffeeshop_auth_session");
            localStorage.removeItem("coffeeshop_auth_token");
            window.location.href = "/login";
        }
    };

    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

    if (loading) return <div className="p-4 text-center">Memuat konfigurasi...</div>;

    const isCoffeeshopPath = location.pathname.startsWith('/coffeeshop');
    if (isCoffeeshopPath && !user) {
        return <CoffeeshopAuthenticatedLayout />;
    }

    if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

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

    const renderLink = (menu, indent = false) => {
        const isActive = isMenuActive(menu);
        return (
            <motion.li
                key={menu.path}
                layout
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className={`mb-1 transition-all duration-300 ${isSidebarOpen ? "mx-3" : "mx-0"}`}
                title={!isSidebarOpen ? menu.name : ""}
            >
                <Link
                    to={menu.path}
                    onClick={() => {
                        if (window.innerWidth < 768) {
                            setIsSidebarOpen(false);
                        }
                    }}
                    className={`sidebar-link flex items-center transition-all duration-200 ${isActive ? "active" : ""} ${isSidebarOpen ? "rounded-lg" : "rounded-none"} ${isSidebarOpen
                        ? (indent ? "py-2 px-3 pl-10 text-sm" : "py-2.5 px-3 text-base")
                        : "justify-center py-3 px-0 w-full"
                        } ${isActive
                            ? "bg-brand-primary-500 text-white font-medium shadow-sm"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 !font-normal"
                        }`}
                >
                    <span className={`flex-shrink-0 flex items-center justify-center transition-transform ${!isSidebarOpen && !indent ? "scale-110" : ""}`}>
                        {menu.icon || (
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
                            {menu.name}
                        </motion.span>
                    )}
                </Link>
            </motion.li>
        );
    };

    const renderSubmenu = (menu) => {
        const allowedChildren = filterChildren(menu.children);
        if (allowedChildren.length === 0) return null;

        const groupActive = isGroupActive(menu);
        const isOpen =
            openSubmenus[menu.name] !== undefined
                ? openSubmenus[menu.name]
                : groupActive;

        return (
            <motion.li
                key={menu.name}
                layout
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className={`mb-1 transition-all duration-300 ${isSidebarOpen ? "mx-3" : "mx-0"}`}
                title={!isSidebarOpen ? menu.name : ""}
            >
                <button
                    onClick={() => {
                        toggleSubmenu(menu.name);
                    }}
                    className={`sidebar-btn flex items-center w-full transition-all duration-200 text-left text-sm ${isSidebarOpen
                        ? "px-3 py-2.5 justify-between rounded-lg"
                        : "justify-center py-3 px-0 rounded-none"
                        } ${groupActive && !isOpen ? "bg-slate-100 text-brand-primary-500 !font-normal"
                            : groupActive ? "text-brand-primary-500 !font-normal"
                                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 !font-normal"
                        } ${groupActive ? "group-active" : ""}`}
                >
                    <div className={`flex items-center ${!isSidebarOpen ? "justify-center w-full" : ""}`}>
                        <span className={`flex-shrink-0 flex items-center justify-center transition-transform ${!isSidebarOpen ? "scale-110" : ""}`}>
                            {menu.icon}
                        </span>
                        {isSidebarOpen && (
                            <motion.span
                                initial={{ opacity: 0, x: -5 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="ml-3 overflow-hidden whitespace-nowrap truncate"
                            >
                                {menu.name}
                            </motion.span>
                        )}
                    </div>
                    {isSidebarOpen && (
                        <motion.span
                            animate={{ rotate: isOpen ? 180 : 0 }}
                            className="transition-all duration-200"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                        </motion.span>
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
                            {allowedChildren.map(child => renderLink(child, true))}
                        </motion.ul>
                    )}
                </AnimatePresence>
            </motion.li>
        );
    };

    return (
        <div className="flex h-screen w-full overflow-hidden bg-slate-50 font-roboto text-gray-900">
            <a href="#main-content" className="skip-to-content">Loncati ke konten utama</a>
            {overlay}

            {/* Sidebar Original dari sim_sdm_fe (Menggunakan Framer Motion) */}
            <aside className={`fixed inset-y-0 left-0 transform transition-all duration-300 ease-in-out z-[1100] md:z-[1000] bg-white text-slate-700 border-r border-slate-200 shadow-xl flex flex-col ${isSidebarOpen ? "translate-x-0 w-80" : "md:translate-x-0 w-20 -translate-x-full"}`}>
                <div className={`h-16 bg-white border-b border-slate-200 flex items-center relative transition-all duration-300 ${isSidebarOpen ? "pl-4 pr-12 md:px-4 gap-3" : "justify-center px-0"}`}>
                    <div className={`flex items-center justify-center transition-all duration-300 ${isSidebarOpen ? "" : "w-full"}`}>
                        <img src="/logo_school.png" alt="Logo School" className={`object-contain flex-shrink-0 transition-all duration-300 ${isSidebarOpen ? "w-10 h-10" : "w-12 h-12"}`} title="SMK BOPKRI 2 Yogyakarta" />
                    </div>

                    <div className={`flex-1 flex flex-col min-w-0 transition-all duration-300 overflow-hidden ${isSidebarOpen ? "opacity-100 ml-3" : "w-0 opacity-0 ml-0"}`}>
                        <span className="m-0 text-brand-primary-500 text-md font-bold font-montserrat tracking-tight leading-tight whitespace-normal uppercase block" title="SMK BOPKRI 2 Yogyakarta">
                            SMK BOPKRI 2 Yogyakarta
                        </span>
                    </div>

                    {/* tombol close mobile */}
                    <button
                        type="button"
                        onClick={() => setIsSidebarOpen(false)}
                        className="d-md-none position-absolute end-0 me-3"
                    >
                        <i className="bi bi-x-lg"></i>
                    </button>
                </div>

                <nav className="flex-1 py-4 overflow-y-auto custom-scrollbar">
                    <ul className="list-none p-0 m-0">
                        {MENU_GROUPS.map((group, groupIdx) => {
                            const allowedItems = group.items.filter(item => isAllowed(item));
                            if (allowedItems.length === 0) return null;

                            const isCollapsed = collapsedGroups[group.name];

                            return (
                                <li key={`group-${group.name}`} className="mb-2">
                                    {isSidebarOpen ? (
                                        <button
                                            onClick={() => setCollapsedGroups(prev => ({ ...prev, [group.name]: !prev[group.name] }))}
                                            className={`sidebar-btn w-full flex items-center px-3 py-3 text-sm !font-normal text-slate-600 hover:text-brand-primary-500 hover:bg-slate-50 rounded-lg transition-all text-left border-0 bg-transparent ${groupIdx > 0 ? "mt-2" : "mt-0"} mb-1`}
                                        >
                                            {group.icon && <span className="flex-shrink-0 text-brand-primary-700 mr-3">{group.icon}</span>}
                                            <span className="flex-1 text-left whitespace-nowrap overflow-hidden truncate">{group.name}</span>
                                            <motion.span
                                                animate={{ rotate: isCollapsed ? -90 : 0 }}
                                                className="flex-shrink-0 transition-transform duration-200 text-slate-400 ml-2"
                                            >
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                </svg>
                                            </motion.span>
                                        </button>
                                    ) : (
                                        <div className="flex flex-col items-center w-full">
                                            <div className="w-8 border-t border-slate-300 my-3" />
                                            <button
                                                onClick={() => setCollapsedGroups(prev => ({ ...prev, [group.name]: !prev[group.name] }))}
                                                className={`sidebar-btn w-10 h-10 flex items-center justify-center rounded-lg transition-all hover:bg-slate-50 border-0 bg-transparent ${isCollapsed ? "text-slate-400" : "text-brand-primary-700 bg-slate-100"}`}
                                                title={group.name}
                                            >
                                                <span className={isCollapsed ? "text-slate-400" : "text-brand-primary-700"}>
                                                    {group.icon}
                                                </span>
                                            </button>
                                        </div>
                                    )}

                                    <AnimatePresence>
                                        {!isCollapsed && (
                                            <motion.ul
                                                initial={isSidebarOpen ? { height: 0, opacity: 0 } : false}
                                                animate={isSidebarOpen ? { height: "auto", opacity: 1 } : false}
                                                exit={isSidebarOpen ? { height: 0, opacity: 0 } : false}
                                                className="list-none p-0 overflow-hidden"
                                            >
                                                {!isSidebarOpen && (
                                                    <>
                                                        <div className="w-8 border-t border-slate-300 mx-auto mt-2" />
                                                        <div className="w-8 border-t border-slate-300 mx-auto mt-1 mb-2" />
                                                    </>
                                                )}
                                                {allowedItems.map(menu => {
                                                    if (menu.children) {
                                                        return renderSubmenu(menu);
                                                    } else {
                                                        return renderLink(menu);
                                                    }
                                                })}
                                            </motion.ul>
                                        )}
                                    </AnimatePresence>
                                </li>
                            );
                        })}
                    </ul>
                </nav>

                <div className={`h-[60px] flex items-center px-4 border-t border-slate-200 bg-slate-50 transition-all duration-300 ${!isSidebarOpen ? "px-2" : ""}`}>
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleLogout}
                        className={`sidebar-logout-btn flex items-center w-full text-slate-600 hover:bg-red-50 hover:text-red-600 transition-all duration-200 font-medium group ${isSidebarOpen ? "px-3 py-2 rounded-lg" : "justify-center py-2 px-0 rounded-lg"}`}
                        title="Keluar dari Aplikasi"
                    >
                        <div className={`flex items-center justify-center w-full`}>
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

            {/* Layout Wrapper & Content Area (Menyesuaikan dengan CSS AdminLTE v4 + Bootstrap 5) */}
            <div className={`flex-1 flex flex-col transition-[margin-left] duration-300 overflow-hidden ${isSidebarOpen ? "md:ml-80" : "md:ml-20 ml-0"}`}>

                {/* Navbar Header bergaya AdminLTE */}
                <nav className="app-header navbar navbar-expand bg-white border-bottom-0 shadow-sm flex-shrink-0 h-16 z-[999]">
                    <div className="container-fluid">
                        <ul className="navbar-nav">
                            <li className="nav-item">
                                <a
                                    className="nav-link text-dark no-outline"
                                    href="#"
                                    role="button"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        toggleSidebar();
                                    }}
                                >
                                    <i className="bi bi-list fs-5"></i>
                                </a>
                            </li>
                            <li className="nav-item d-none d-md-block">
                                <span className="nav-link text-dark fw-medium">Sistem Informasi Manajemen Sekolah</span>
                            </li>
                        </ul>

                        {/*/!* Search Bar *!/*/}
                        {/*<div className="d-flex ms-auto me-2 me-md-3 align-items-center position-relative" style={{ width: '400px', maxWidth: '100%' }} ref={searchRef}>*/}
                        {/*    <form className="d-flex w-100" onSubmit={e => e.preventDefault()}>*/}
                        {/*        <div className="input-group input-group-sm">*/}
                        {/*            <span className="input-group-text bg-white border-end-0 rounded-start-pill">*/}
                        {/*                <i className="bi bi-search text-muted"></i>*/}
                        {/*            </span>*/}
                        {/*            <input*/}
                        {/*                ref={searchInputRef}*/}
                        {/*                type="search"*/}
                        {/*                className="form-control border-start-0 rounded-end-pill shadow-none"*/}
                        {/*                placeholder="Cari menu, SDM, atau jurnal... (Ctrl+K)"*/}
                        {/*                value={searchQuery}*/}
                        {/*                onChange={(e) => {*/}
                        {/*                    setSearchQuery(e.target.value);*/}
                        {/*                    setIsSearchOpen(true);*/}
                        {/*                }}*/}
                        {/*                onFocus={() => setIsSearchOpen(true)}*/}
                        {/*                onKeyDown={handleSearchKeyDown}*/}
                        {/*                style={{ outline: 'none' }}*/}
                        {/*            />*/}
                        {/*        </div>*/}
                        {/*    </form>*/}

                        {/*    /!* Search Results Dropdown *!/*/}
                        {/*    {isSearchOpen && searchQuery && (*/}
                        {/*        <div className="position-absolute bg-white shadow rounded border mt-2 top-100 start-0 w-100" style={{ zIndex: 1050, maxHeight: '300px', overflowY: 'auto' }}>*/}
                        {/*            {isSearching && (*/}
                        {/*                <div className="p-3 text-center border-b border-gray-50">*/}
                        {/*                    <div className="spinner-border spinner-border-sm text-primary" role="status"></div>*/}
                        {/*                    <span className="ms-2 small text-muted">Mencari...</span>*/}
                        {/*                </div>*/}
                        {/*            )}*/}
                        {/*            {totalResults === 0 && !isSearching ? (*/}
                        {/*                <div className="p-3 text-center text-muted small">*/}
                        {/*                    Tidak ada hasil untuk "{searchQuery}"*/}
                        {/*                </div>*/}
                        {/*            ) : (*/}
                        {/*                <div className="list-group list-group-flush">*/}
                        {/*                    {searchSections.map((section, sIdx) => {*/}
                        {/*                        const previousItemsCount = searchSections.slice(0, sIdx).reduce((acc, s) => acc + s.items.length, 0);*/}
                        {/*                        return (*/}
                        {/*                            <div key={section.title} className="border-bottom last:border-0 text-start">*/}
                        {/*                                <div className="bg-light px-3 py-1 text-uppercase fw-bold text-muted" style={{ fontSize: '10px', letterSpacing: '0.5px' }}>*/}
                        {/*                                    {section.title}*/}
                        {/*                                </div>*/}
                        {/*                                {section.items.map((item, iIdx) => {*/}
                        {/*                                    const globalIdx = previousItemsCount + iIdx;*/}
                        {/*                                    const isSelected = selectedIndex === globalIdx;*/}
                        {/*                                    */}
                        {/*                                    let displayName = "";*/}
                        {/*                                    let displaySub = "";*/}
                        {/*                                    */}
                        {/*                                    if (section.type === "menu") {*/}
                        {/*                                        displayName = item.name;*/}
                        {/*                                    } else if (section.type === "employee") {*/}
                        {/*                                        displayName = item.nama_karyawan;*/}
                        {/*                                        displaySub = item.nip_karyawan;*/}
                        {/*                                    } else if (section.type === "jurnal") {*/}
                        {/*                                        const ownerName = item.karyawan?.nama_karyawan || item.nama_karyawan || "";*/}
                        {/*                                        displayName = item.ketugasan_karyawan || item.ketugasan_guru || item.ketugasan_manajemen || item.ketugasan_wali || `Jurnal Minggu ${item.minggu_karyawan || item.minggu_ke || item.minggu_manajemen || item.minggu_wali || '?'}`;*/}
                        {/*                                        displaySub = `${item._journalType ? `Jurnal ${item._journalType.charAt(0).toUpperCase() + item._journalType.slice(1)}` : "Jurnal"} ${ownerName ? `• ${ownerName}` : ""}`;*/}
                        {/*                                    } else if (section.type === "pelatihan") {*/}
                        {/*                                        const ownerName = item.karyawan?.nama_karyawan || item.nama_karyawan || "";*/}
                        {/*                                        displayName = item.nama_prestasi_pelatihan || item.nama_kegiatan || item.nama || item.judul;*/}
                        {/*                                        displaySub = `${item.jenis_prestasi_pelatihan || "Pelatihan/Prestasi"} ${ownerName ? `• ${ownerName}` : ""}`;*/}
                        {/*                                    }*/}

                        {/*                                    return (*/}
                        {/*                                        <button*/}
                        {/*                                            key={`${section.type}-${globalIdx}`}*/}
                        {/*                                            type="button"*/}
                        {/*                                            className={`list-group-item list-group-item-action py-2 px-3 text-start border-0 ${isSelected ? 'active' : ''}`}*/}
                        {/*                                            onClick={() => handleResultClick({ ...item, sectionType: section.type })}*/}
                        {/*                                            onMouseEnter={() => setSelectedIndex(globalIdx)}*/}
                        {/*                                        >*/}
                        {/*                                            <div className="fw-medium">{displayName}</div>*/}
                        {/*                                            {displaySub && <small className="text-muted d-block" style={{ fontSize: '0.75rem' }}>{displaySub}</small>}*/}
                        {/*                                        </button>*/}
                        {/*                                    );*/}
                        {/*                                })}*/}
                        {/*                            </div>*/}
                        {/*                        );*/}
                        {/*                    })}*/}
                        {/*                </div>*/}
                        {/*            )}*/}
                        {/*        </div>*/}
                        {/*    )}*/}
                        {/*</div>*/}

                        {/* User Menu Dropdown */}
                        <ul className="navbar-nav">
                            <KesiswaanNotifications menuNames={userMenuNames} />
                            <li className="nav-item dropdown user-menu">
                                <a href="#" className="nav-link dropdown-toggle text-dark d-flex align-items-center gap-2 no-outline" data-bs-toggle="dropdown">
                                    <div
                                        className="d-flex align-items-center justify-content-center rounded-circle bg-primary text-white fw-bold flex-shrink-0 overflow-hidden"
                                        style={{ width: 32, height: 32, fontSize: 13 }}
                                    >
                                        <img
                                            src={user.link_foto_karyawan ? `${STORAGE_URL.replace(/\/$/, '')}/${user.link_foto_karyawan.replace(/^\//, '')}` : "/images/profilefallback.jpg"}
                                            alt="Foto Profil"
                                            className="w-100 h-100 object-fit-cover bg-white"
                                        />
                                    </div>
                                    <span className="d-none d-md-inline fw-medium text-dark">{user.nama_karyawan}</span>
                                </a>
                                <ul className="dropdown-menu dropdown-menu-lg dropdown-menu-end shadow border rounded-3 overflow-hidden">
                                    <li
                                        className="user-header d-flex flex-column align-items-center justify-content-center py-4 border-bottom text-white"
                                        style={{
                                            backgroundImage: 'linear-gradient(135deg, rgba(30, 58, 138, 0.75) 0%, rgba(2, 6, 23, 0.85) 100%), url(/images/profilebg.jpeg)',
                                            backgroundSize: 'cover',
                                            backgroundPosition: 'center'
                                        }}
                                    >
                                        <div
                                            className="d-flex align-items-center justify-content-center rounded-circle bg-primary text-white fw-bold mb-3 overflow-hidden shadow-sm border border-3 border-white"
                                            style={{ width: 72, height: 72, fontSize: 28 }}
                                        >
                                            <img
                                                src={user.link_foto_karyawan ? `${STORAGE_URL.replace(/\/$/, '')}/${user.link_foto_karyawan.replace(/^\//, '')}` : "/images/profilefallback.jpg"}
                                                alt="Foto Profil"
                                                className="w-100 h-100 object-fit-cover bg-white"
                                            />
                                        </div>
                                        <p className="mb-0 fw-bold fs-5 text-white">
                                            {user.nama_karyawan}
                                        </p>
                                        <small className="text-white-50">
                                            {activeRole?.deskripsi_jabatan || "Karyawan"}
                                        </small>
                                    </li>
                                    <li className="user-footer p-3 bg-white d-flex flex-column gap-2">
                                        {user.jabatan_roles && user.jabatan_roles.length > 1 && (
                                            <button
                                                type="button"
                                                className="btn btn-outline-primary w-100 text-start"
                                                onClick={() => {
                                                    setSwitchRoleError("");
                                                    setShowRoleModal(true);
                                                }}
                                            >
                                                <i className="bi bi-person-badge me-2"></i>Ganti Peran
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            className="btn btn-outline-secondary w-100 text-start"
                                            onClick={() => setShowA11yModal(true)}
                                        >
                                            <i className="bi bi-universal-access me-2"></i>Aksesibilitas
                                        </button>
                                        <hr className="my-2" />
                                        <button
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

                {/* Main Content Area */}
                <main id="main-content" className="flex-1 overflow-y-auto relative bg-slate-50 d-flex flex-col" tabIndex="-1">
                    <div className="relative min-h-full flex flex-col flex-1">
                        {/* Page Header (Breadcrumbs & Title) */}
                        <div className="app-content-header py-3">
                            <div className="container-fluid">
                                <div className="row align-items-center">
                                    <div className="col-sm-8 text-start">
                                        <h3 className="mb-0 text-dark fw-bold">{pageTitle}</h3>
                                        {pageDescription && (
                                            <p className="text-sm text-muted mb-0 mt-1">{pageDescription}</p>
                                        )}
                                    </div>
                                    <div>
                                        <ol className="breadcrumb mb-0">
                                            {breadcrumbItems.map((item, index) => {
                                                const isLast = index === breadcrumbItems.length - 1;

                                                return (
                                                    <li
                                                        key={item.link ?? item.name}
                                                        className={`breadcrumb-item ${isLast ? "active text-muted" : ""
                                                            }`}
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

                        {/* Page Body Content */}
                        <div className="app-content pt-2 pb-4 flex-1">
                            <div className="container-fluid">
                                <div className="row">
                                    <div className="col-12">
                                        <Outlet />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <footer className="h-[60px] flex items-center justify-center border-top mt-auto bg-white flex-shrink-0">
                            <small className="text-muted">
                                &copy; {new Date().getFullYear()} SMK BOPKRI 2 Yogyakarta - Universitas Atma Jaya Yogyakarta
                            </small>
                        </footer>
                    </div>
                </main>
            </div>

            {/* Role Selection Modal */}
            <Modal
                show={showRoleModal}
                onClose={() => { if (!isSwitchingRole) setShowRoleModal(false); }}
                title="Ganti Peran / Jabatan"
                size="sm"
            >
                {switchRoleError && (
                    <div className="alert alert-danger py-2 mb-3 text-sm">
                        <i className="bi bi-exclamation-triangle me-2"></i>{switchRoleError}
                    </div>
                )}
                <p className="text-muted small mb-3">
                    Peran aktif saat ini: <strong>{activeRole?.deskripsi_jabatan || "-"}</strong>
                </p>
                <div className="list-group">
                    {user.jabatan_roles?.map((role) => {
                        const isActive = role.id_jabatan === activeRole?.id_jabatan;
                        const isThisLoading = isSwitchingRole && !isActive;
                        return (
                            <button
                                key={role.id_jabatan}
                                type="button"
                                disabled={isSwitchingRole || isActive}
                                className={`list-group-item list-group-item-action d-flex justify-content-between align-items-center py-3 ${isActive ? 'active fw-bold' : ''
                                    } ${isSwitchingRole && !isActive ? 'opacity-50' : ''}`}
                                onClick={async () => {
                                    if (isActive) return;
                                    setIsSwitchingRole(true);
                                    setSwitchRoleError("");
                                    try {
                                        await switchRole(role.id_jabatan);
                                        setShowRoleModal(false);
                                        navigate("/dashboard");
                                    } catch (err) {
                                        setSwitchRoleError(err.message || "Gagal mengganti peran. Coba lagi.");
                                    } finally {
                                        setIsSwitchingRole(false);
                                    }
                                }}
                            >
                                <div className="d-flex align-items-center gap-2">
                                    <i className="bi bi-person-fill"></i>
                                    {role.deskripsi_jabatan}
                                </div>
                                {isActive && (
                                    <i className="bi bi-check-circle-fill"></i>
                                )}
                                {isThisLoading && (
                                    <div className="spinner-border spinner-border-sm" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                )}
                            </button>
                        );
                    })}
                </div>
            </Modal>

            {/* Accessibility Modal */}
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
}
