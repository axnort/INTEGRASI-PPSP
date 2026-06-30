import { useState, useEffect, useMemo, useCallback } from "react";
import { assignMenu } from "../../api/access-api.js";
import { getJabatan } from "../../api/jabatan-api.js";
import { getSiMenu } from "../../api/simenu-api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import { Navigate, useNavigate } from "react-router";

// Reusable Premium UI Components
import DataTable from "../../components/ui/DataTable.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import Button from "../../components/ui/Button.jsx";
import { Card, CardHeader, CardTitle, CardBody, CardFooter } from "../../components/ui/Card.jsx";
import SearchBar from "../../components/ui/SearchBar.jsx";

function AssignMenu() {
    const { user, loading } = useAuth();
    const alert = useAlert();
    const navigate = useNavigate();

    const [jabatans, setJabatans] = useState([]);
    const [isLoadingJabatans, setIsLoadingJabatans] = useState(false);
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [filterInput, setFilterInput] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [metaJabatan, setMetaJabatan] = useState(null);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

    const [selectedJabatanItem, setSelectedJabatanItem] = useState(null);
    const [menus, setMenus] = useState([]);
    const [menuSearch, setMenuSearch] = useState("");
    const [isLoadingMenus, setIsLoadingMenus] = useState(false);
    const [selectedMenuIds, setSelectedMenuIds] = useState([]);

    const [validationErrors, setValidationErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [expandedSIs, setExpandedSIs] = useState({});

    const toggleSI = (siName) => {
        setExpandedSIs(prev => ({
            ...prev,
            [siName]: !prev[siName]
        }));
    };

    const fetchJabatans = useCallback(async (targetPage = page, targetPerPage = perPage, targetFilter = searchQuery) => {
        setIsLoadingJabatans(true);
        try {
            const res = await getJabatan(targetPage, targetPerPage, targetFilter);
            let list = [];
            let metaData = null;

            if (res && res.data) {
                if (Array.isArray(res.data[0])) {
                    list = res.data[0];
                    metaData = res.data[1] || null;
                } else if (res.data[0] && Array.isArray(res.data[0].jabatan)) {
                    list = res.data[0].jabatan;
                    metaData = res.data[1];
                } else if (res.data.data && Array.isArray(res.data.data)) {
                    list = res.data.data;
                } else if (Array.isArray(res.data)) {
                    list = res.data;
                }
            } else if (Array.isArray(res)) {
                list = res;
            }

            setJabatans(list);

            let metaObj = null;
            if (metaData) {
                metaObj = metaData;
            } else if (res?.data?.meta) {
                metaObj = res.data.meta;
            } else if (res?.meta) {
                metaObj = res.meta;
            }

            if (metaObj) {
                setMetaJabatan({
                    current_page: metaObj.currentPage || metaObj.current_page || targetPage,
                    per_page: metaObj.perPage || metaObj.per_page || targetPerPage,
                    last_page: metaObj.lastPage || metaObj.last_page || 1,
                    total: metaObj.total || 0
                });
            } else {
                setMetaJabatan(null);
            }
        } catch {
            alert.error("Gagal memuat daftar jabatan.");
        } finally {
            setIsLoadingJabatans(false);
        }
    }, [page, perPage, searchQuery, alert]);

    const fetchMenus = useCallback(async () => {
        setIsLoadingMenus(true);
        try {
            const res = await getSiMenu(null, null, "");
            let menuList = [];

            if (res && res.data) {
                if (Array.isArray(res.data[0])) {
                    menuList = res.data[0];
                } else if (res.data[0] && Array.isArray(res.data[0].data)) {
                    menuList = res.data[0].data;
                } else if (res.data.data && Array.isArray(res.data.data)) {
                    menuList = res.data.data;
                } else if (Array.isArray(res.data)) {
                    menuList = res.data;
                }
            } else if (Array.isArray(res)) {
                menuList = res;
            }

            setMenus(menuList.filter(m => m !== null && typeof m === "object"));
        } catch {
            alert.error("Gagal memuat daftar menu.");
        } finally {
            setIsLoadingMenus(false);
        }
    }, [alert]);

    useEffect(() => {
        if (user && !selectedJabatanItem) {
            fetchJabatans();
        }
    }, [user, selectedJabatanItem, fetchJabatans]);

    const handleSort = (key, direction) => {
        setSortConfig({ key, direction });
    };

    const getSortValue = useCallback((item, key) => {
        const valueMap = {
            row_number: jabatans.indexOf(item),
            id_jabatan: item.id_jabatan,
            deskripsi_jabatan: item.deskripsi_jabatan
        };
        return valueMap[key] ?? "";
    }, [jabatans]);

    const sortedJabatans = useMemo(() => {
        if (!sortConfig.key) return jabatans;

        return [...jabatans].sort((a, b) => {
            let aValue = getSortValue(a, sortConfig.key);
            let bValue = getSortValue(b, sortConfig.key);

            if (aValue === null || aValue === undefined) aValue = "";
            if (bValue === null || bValue === undefined) bValue = "";

            if (typeof aValue === "string") aValue = aValue.toLowerCase();
            if (typeof bValue === "string") bValue = bValue.toLowerCase();

            if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
            if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
            return 0;
        });
    }, [jabatans, sortConfig, getSortValue]);

    const getRowNumber = (idx) => {
        const currentPage = metaJabatan?.current_page || page;
        const rowsPerPage = metaJabatan?.per_page || perPage;
        return ((currentPage - 1) * rowsPerPage) + idx + 1;
    };

    const handleSelectJabatan = (item) => {
        setSelectedJabatanItem(item);
        setMenuSearch("");
        setValidationErrors({});

        let existingIds = [];
        const relationMenus = item.menus || item.si_menus || item.si_menu || [];
        if (Array.isArray(relationMenus)) {
            existingIds = relationMenus.map(m => {
                if (m.id_si_role_menu) return m.id_si_role_menu;
                if (m.pivot && m.pivot.id_si_role_menu) return m.pivot.id_si_role_menu;
                return typeof m === "number" || typeof m === "string" ? m : null;
            }).filter(id => id !== null);
        }

        setSelectedMenuIds(existingIds);
        fetchMenus();
        navigate(`?jabatan=${encodeURIComponent(item.deskripsi_jabatan)}`, { replace: true });
        window.scrollTo(0, 0);
    };

    const handleBackToJabatan = () => {
        setSelectedJabatanItem(null);
        setSelectedMenuIds([]);
        setMenuSearch("");
        setValidationErrors({});
        setExpandedSIs({});
        navigate("", { replace: true });
    };

    const handleMenuToggle = (menuId) => {
        setSelectedMenuIds(prev => {
            if (prev.includes(menuId)) return prev.filter(id => id !== menuId);
            return [...prev, menuId];
        });
    };

    const getCategory = (namaMenu) => {
        if (!namaMenu) return "Lainnya";
        const parts = String(namaMenu).split("_");
        const actions = ["read", "create", "update", "delete", "download", "validate", "reject", "sign", "export", "review", "sinkron", "print", "approve"];
        if (parts.length > 1 && actions.includes(parts[parts.length - 1])) {
            parts.pop();
        }
        return parts.map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
    };

    const filteredMenus = menus.filter((menu) => {
        const keyword = menuSearch.trim().toLowerCase();
        if (!keyword) return true;

        const siName = menu.si?.nama_si || "";
        const values = [
            menu.nama_menu,
            menu.deskripsi_menu,
            siName,
            getCategory(menu.nama_menu)
        ];
        return values.some(value => String(value || "").toLowerCase().includes(keyword));
    });

    const groupedBySI = filteredMenus.reduce((acc, menu) => {
        const siName = menu.si?.nama_si || menu.nama_si || "Lainnya";
        const category = getCategory(menu.nama_menu);
        if (!acc[siName]) acc[siName] = {};
        if (!acc[siName][category]) acc[siName][category] = [];
        acc[siName][category].push(menu);
        return acc;
    }, {});

    const handleSelectVisible = () => {
        const visibleIds = filteredMenus.map(menu => menu.id_si_role_menu);
        const allVisibleSelected = visibleIds.length > 0 && visibleIds.every(id => selectedMenuIds.includes(id));

        if (allVisibleSelected) {
            setSelectedMenuIds(prev => prev.filter(id => !visibleIds.includes(id)));
        } else {
            setSelectedMenuIds(prev => [...new Set([...prev, ...visibleIds])]);
        }
    };

    const handleSelectSI = (siName) => {
        const siMenuIds = Object.values(groupedBySI[siName]).flat().map(menu => menu.id_si_role_menu);
        const allSelected = siMenuIds.every(id => selectedMenuIds.includes(id));
        if (allSelected) {
            setSelectedMenuIds(prev => prev.filter(id => !siMenuIds.includes(id)));
        } else {
            setSelectedMenuIds(prev => [...new Set([...prev, ...siMenuIds])]);
        }
    };

    const handleSelectGroup = (siMenus) => {
        const groupIds = siMenus.map(menu => menu.id_si_role_menu);
        const allSelected = groupIds.every(id => selectedMenuIds.includes(id));
        if (allSelected) {
            setSelectedMenuIds(prev => prev.filter(id => !groupIds.includes(id)));
        } else {
            setSelectedMenuIds(prev => [...new Set([...prev, ...groupIds])]);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const confirmed = await alert.confirm({
            title: "Simpan Pengaturan Menu",
            message: `Apakah Anda yakin ingin menyimpan perubahan pengaturan menu untuk jabatan "${selectedJabatanItem.deskripsi_jabatan}"?`,
            confirmText: "Ya, simpan",
            cancelText: "Batal",
            confirmClassName: "btn-primary",
        });
        if (!confirmed) return;

        setIsSubmitting(true);
        setValidationErrors({});

        const payload = {
            id_jabatan: selectedJabatanItem.id_jabatan,
            data_menu: selectedMenuIds.map(id => ({ id_si_role_menu: id }))
        };

        try {
            await assignMenu(payload);
            const message = `Menu berhasil di-assign ke jabatan ${selectedJabatanItem.deskripsi_jabatan}.`;
            alert.success(message);
            setTimeout(() => {
                handleBackToJabatan();
            }, 1500);
        } catch (error) {
            if (error.data && error.data.errors) {
                setValidationErrors(error.data.errors);
            }
            const message = error.message || "Terjadi kesalahan sistem saat menyimpan pengaturan peran.";
            alert.error(message);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) return <div>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    const visibleMenuIds = filteredMenus.map(menu => menu.id_si_role_menu);
    const allVisibleSelected = visibleMenuIds.length > 0 && visibleMenuIds.every(id => selectedMenuIds.includes(id));

    const columns = [
        {
            key: "row_number",
            label: "#",
            sortable: true,
            align: "center",
            render: (_, item, idx) => getRowNumber(idx)
        },
        {
            key: "id_jabatan",
            label: "ID",
            sortable: true,
            render: (val) => <code className="adminlte-code">{val}</code>
        },
        {
            key: "deskripsi_jabatan",
            label: "Deskripsi Jabatan",
            sortable: true,
            render: (val) => <span style={{ fontWeight: 600 }}>{val}</span>
        },
        {
            key: "actions",
            label: "Aksi",
            sortable: false,
            align: "center",
            render: (_, item) => (
                <Button onClick={() => handleSelectJabatan(item)} size="sm">
                    Assign
                </Button>
            )
        }
    ];

    return (
        <div style={{ padding: "0" }}>
            {!selectedJabatanItem ? (
                <DataTable
                    columns={columns}
                    data={sortedJabatans}
                    loading={isLoadingJabatans}
                    emptyText="Tidak ada data jabatan ditemukan."
                    title="Kelola Assign Menu"
                    searchActions={
                        <SearchInput
                            placeholder="Cari jabatan..."
                            value={filterInput}
                            onChange={(val) => {
                                setFilterInput(val);
                                if (val === "") {
                                    setPage(1);
                                    setSearchQuery("");
                                }
                            }}
                            onSearch={() => {
                                setPage(1);
                                setSearchQuery(filterInput);
                            }}
                        />
                    }
                    meta={metaJabatan}
                    onPageChange={(newPage) => setPage(newPage)}
                    onPageSizeChange={(newSize) => { setPerPage(newSize); setPage(1); }}
                    onSort={handleSort}
                    sort={{ key: sortConfig.key, dir: sortConfig.direction }}
                />
            ) : (
                <form onSubmit={handleSubmit}>
                    <Card>
                        <CardHeader>
                            <div style={{ minWidth: 0 }}>
                                <CardTitle>Assign Menu - {selectedJabatanItem.deskripsi_jabatan}</CardTitle>
                                <p className="text-body-small text-low-em" style={{ margin: "4px 0 0" }}>
                                    {selectedMenuIds.length} dari {menus.length} menu dipilih.
                                </p>
                            </div>
                            <Button variant="outline" onClick={handleBackToJabatan}>
                                Kembali
                            </Button>
                        </CardHeader>

                        <div className="adminlte-toolbar">
                            <div className="adminlte-toolbar-filters">
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={async () => {
                                        const confirmed = await alert.confirm({
                                            title: allVisibleSelected
                                                ? "Batal Pilih Tampil"
                                                : "Pilih Semua Tampil",

                                            message: `Apakah Anda yakin ingin ${
                                                allVisibleSelected
                                                    ? "Batal Pilih Tampil"
                                                    : "Pilih Semua Tampil"
                                            }?`,

                                            confirmText: `Ya, ${
                                                allVisibleSelected
                                                    ? "Batal Pilih Tampil"
                                                    : "Pilih Semua Tampil"
                                            }`,

                                            cancelText: "Batal",
                                            confirmClassName: "btn-primary",
                                        });

                                        if (confirmed) {
                                            handleSelectVisible();
                                        }
                                    }}
                                    disabled={filteredMenus.length === 0}
                                >
                                    {allVisibleSelected
                                        ? "Batal Pilih Tampil"
                                        : "Pilih Semua Tampil"}
                                </Button>
                            </div>
                            <div className="adminlte-toolbar-actions">
                                <SearchInput
                                    placeholder="Cari menu, deskripsi, atau SI..."
                                    value={menuSearch}
                                    onChange={(val) => {
                                        setMenuSearch(val);
                                    }}
                                />
                            </div>
                        </div>

                        {validationErrors.data_menu && (
                            <div style={{ color: "var(--error)", padding: "12px 16px", border: "1px solid var(--error)", backgroundColor: "#FCE8E8", margin: "0 16px 16px", borderRadius: "8px" }} className="text-body-small">
                                {validationErrors.data_menu[0]}
                            </div>
                        )}

                        <CardBody style={{ padding: "16px" }}>
                            {isLoadingMenus ? (
                                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                                    {Array.from({ length: 6 }).map((_, idx) => (
                                        <div key={`menu-skeleton-${idx}`} className="card" style={{ padding: "16px", marginBottom: 0 }}>
                                            <span className="adminlte-skeleton" style={{ width: "220px" }} />
                                            <div style={{ marginTop: "12px" }}>
                                                <span className="adminlte-skeleton" style={{ width: "70%" }} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : filteredMenus.length === 0 ? (
                                <div style={{ padding: "32px", textAlign: "center", color: "var(--text-low-emphasis)" }}>
                                    Tidak ada menu yang cocok.
                                </div>
                            ) : (
                                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                                    {Object.entries(groupedBySI).map(([siName, categories]) => {
                                        const allSIIds = Object.values(categories).flat().map(menu => menu.id_si_role_menu);
                                        const allSISelected = allSIIds.length > 0 && allSIIds.every(id => selectedMenuIds.includes(id));

                                        return (
                                            <section key={siName} className="card shadow-sm" style={{ padding: 0, marginBottom: 0, overflow: "hidden", border: "1px solid #d8dee6", borderRadius: "8px" }}>
                                                <div 
                                                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", padding: "12px 16px", backgroundColor: "#F8FAFC", borderBottom: expandedSIs[siName] ? "1px solid #DDE3EA" : "none", cursor: "pointer" }}
                                                    onClick={() => toggleSI(siName)}
                                                >
                                                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                                        <svg 
                                                            width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                                                            style={{ transform: expandedSIs[siName] ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s" }}
                                                        >
                                                            <polyline points="6 9 12 15 18 9"></polyline>
                                                        </svg>
                                                        <span style={{ fontWeight: 700, fontSize: "13px", color: "var(--brand-primary-500)", textTransform: "uppercase" }}>{siName}</span>
                                                    </div>
                                                    <Button
                                                        type="button"
                                                        onClick={async (e) => {
                                                            e.stopPropagation();
                                                            const confirm = await alert.confirm({
                                                                title: allSISelected ? "Batal Semua SI" : "Pilih Semua SI",
                                                                message: `Apakah Anda yakin ingin ${allSISelected ? "Batal Semua SI" : "Pilih Semua SI"}"?`,
                                                                confirmText: `Ya, ${allSISelected ? "Batal Semua SI" : "Pilih Semua SI"}`,
                                                                cancelText: "Batal",
                                                                confirmClassName: "btn-primary",
                                                            });

                                                            if (confirm) {
                                                                handleSelectSI(siName)
                                                            }
                                                        }}
                                                        variant="outline"
                                                        size="sm"
                                                    >
                                                        {allSISelected ? "Batal Semua SI" : "Pilih Semua SI"}
                                                    </Button>
                                                </div>

                                                {expandedSIs[siName] && (
                                                    <div style={{ padding: "8px 16px 16px" }}>
                                                        {Object.entries(categories).map(([categoryName, siMenus]) => {
                                                            const groupIds = siMenus.map(menu => menu.id_si_role_menu);
                                                            const allGroupSelected = groupIds.every(id => selectedMenuIds.includes(id));

                                                            return (
                                                                <div key={categoryName} style={{ marginTop: "16px" }}>
                                                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", borderBottom: "1px dashed #DDE3EA", paddingBottom: "6px", marginBottom: "12px" }}>
                                                                        <span style={{ fontWeight: 700, fontSize: "13px", color: "var(--text-high-emphasis)" }}>{categoryName}</span>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleSelectGroup(siMenus)}
                                                                            style={{ background: "none", border: "none", cursor: "pointer", fontSize: "12px", fontWeight: 700, color: allGroupSelected ? "var(--error)" : "var(--brand-primary-500)", padding: 0 }}
                                                                        >
                                                                            {allGroupSelected ? "Batal Group" : "Pilih Group"}
                                                                        </button>
                                                                    </div>

                                                                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "10px 16px" }}>
                                                                        {siMenus.map(menu => (
                                                                            <label key={menu.id_si_role_menu} style={{ minHeight: "54px", display: "flex", alignItems: "flex-start", gap: "8px", cursor: "pointer", padding: "8px", border: "1px solid #EDF1F5", borderRadius: "8px", backgroundColor: selectedMenuIds.includes(menu.id_si_role_menu) ? "#F3F7FB" : "#FFFFFF" }}>
                                                                                <input
                                                                                    type="checkbox"
                                                                                    checked={selectedMenuIds.includes(menu.id_si_role_menu)}
                                                                                    onChange={() => handleMenuToggle(menu.id_si_role_menu)}
                                                                                    style={{ width: "16px", height: "16px", marginTop: "2px", accentColor: "var(--brand-primary-500)", cursor: "pointer", flexShrink: 0 }}
                                                                                />
                                                                                <span style={{ minWidth: 0 }}>
                                                                                    <span style={{ display: "block", fontWeight: 700, fontSize: "13px", color: "var(--text-high-emphasis)", overflowWrap: "anywhere" }}>{menu.deskripsi_menu || menu.nama_menu}</span>
                                                                                    <span style={{ display: "block", fontSize: "11px", color: "var(--text-low-emphasis)", fontFamily: "monospace", overflowWrap: "anywhere" }}>{menu.nama_menu}</span>
                                                                                </span>
                                                                            </label>
                                                                        ))}
                                                                    </div>
                                                                 </div>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </section>
                                        );
                                    })}
                                </div>
                            )}
                        </CardBody>

                        <CardFooter>
                            <div className="adminlte-pagination-info">
                                Menampilkan {filteredMenus.length} dari {menus.length} menu
                            </div>
                            <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px" }}>
                                <Button type="button" variant="outline" onClick={handleBackToJabatan}>Batal</Button>
                                <Button type="submit" disabled={isSubmitting}>
                                    {isSubmitting ? "Menyimpan..." : "Simpan dan Assign Menu"}
                                </Button>
                            </div>
                        </CardFooter>
                    </Card>
                </form>
            )}
        </div>
    );
}

export default AssignMenu;
