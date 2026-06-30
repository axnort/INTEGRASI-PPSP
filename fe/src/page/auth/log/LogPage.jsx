import { useState, useEffect, useCallback } from "react";
import { getLogs, getMyLogs } from "../../../api/log-api.js";
import { useAuth } from "../../../context/AuthContext.jsx";
import { Navigate } from "react-router";
import ActionMenu from "../../../components/ActionMenu.jsx";
import LogDetailModal from "./LogDetailModal.jsx";

// Reusable Premium UI Components
import DataTable from "../../../components/ui/DataTable.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import Button from "../../../components/ui/Button.jsx";
import Badge from "../../../components/ui/Badge.jsx";

function LogPage({ isPersonalLog = false }) {
    const { user, loading } = useAuth();
    const initialDateFilters = {
        start_login_from: "",
        start_login_to: "",
        end_login_from: "",
        end_login_to: ""
    };

    const [logList, setLogList] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState("");
    const [filterInput, setFilterInput] = useState("");
    const [activeFilter, setActiveFilter] = useState("");
    const [dateFilters, setDateFilters] = useState(initialDateFilters);
    const [activeDateFilters, setActiveDateFilters] = useState(initialDateFilters);
    const [isFilterExpanded, setIsFilterExpanded] = useState(false);
    const [sortConfig, setSortConfig] = useState({ key: "start_login", direction: "desc" });

    // Pagination state
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [metaData, setMetaData] = useState(null);

    // Modal state
    const [selectedLogId, setSelectedLogId] = useState(null);
    const [selectedData, setSelectedData] = useState({});
    const [showDetailModal, setShowDetailModal] = useState(false);

    const fetchData = useCallback(async (
        targetPage = page,
        targetPerPage = perPage,
        targetFilter = activeFilter,
        targetDateFilters = activeDateFilters,
        targetSort = sortConfig
    ) => {
        setIsLoading(true);
        setErrorMsg("");
        try {
            let res;
            if (isPersonalLog) {
                res = await getMyLogs(targetPage, targetPerPage, targetFilter, targetDateFilters, targetSort);
            } else {
                res = await getLogs(targetPage, targetPerPage, targetFilter, targetDateFilters, targetSort);
            }

            let list = [];
            let metaVal = null;

            if (res && res.data) {
                if (res.data[0] && Array.isArray(res.data[0].data)) {
                    list = res.data[0].data;
                    metaVal = res.data[1] || null;
                } else if (Array.isArray(res.data) && res.data.length === 2 && res.data[1] !== null && typeof res.data[1] === 'object' && 'current_page' in res.data[1]) {
                    list = res.data[0];
                    metaVal = res.data[1];
                } else if (Array.isArray(res.data[0])) {
                    list = res.data[0];
                    metaVal = res.data[1] || null;
                } else if (res.data.data && Array.isArray(res.data.data)) {
                    list = res.data.data;
                    metaVal = res.data.meta || null;
                } else if (Array.isArray(res.data)) {
                    list = res.data;
                }
            }
 else if (Array.isArray(res)) {
                list = res;
            }

            setLogList(list || []);

            let metaObj = null;
            if (metaVal) {
                metaObj = metaVal;
            } else if (res?.data?.meta) {
                metaObj = res.data.meta;
            } else if (res?.meta) {
                metaObj = res.meta;
            }

            if (metaObj) {
                setMetaData({
                    current_page: metaObj.currentPage || metaObj.current_page || targetPage,
                    per_page: metaObj.perPage || metaObj.per_page || targetPerPage,
                    last_page: metaObj.lastPage || metaObj.last_page || 1,
                    total: metaObj.total || 0
                });
            } else {
                setMetaData(null);
            }

        } catch (error) {
            setErrorMsg(error.message || "Gagal memuat daftar log.");
        } finally {
            setIsLoading(false);
        }
    }, [isPersonalLog, page, perPage, activeFilter, activeDateFilters, sortConfig]);

    useEffect(() => {
        if (user) {
            fetchData();
        }
    }, [user, fetchData]);

    useEffect(() => {
        setPage(1);
        setFilterInput("");
        setActiveFilter("");
        setDateFilters(initialDateFilters);
        setActiveDateFilters(initialDateFilters);
        setMetaData(null);
        setLogList([]);
    }, [isPersonalLog]);

    const handleDateFilterChange = (e) => {
        const { name, value } = e.target;
        setDateFilters(prev => ({ ...prev, [name]: value }));
    };

    const handleResetFilters = () => {
        setFilterInput("");
        setActiveFilter("");
        setDateFilters(initialDateFilters);
        setActiveDateFilters(initialDateFilters);
        setPage(1);
    };

    const handleApplyFilters = () => {
        setPage(1);
        setActiveFilter(filterInput);
        setActiveDateFilters(dateFilters);
    };

    const hasActiveDateFilters = Object.values(activeDateFilters).some(Boolean);

    const formatDate = (dateString) => {
        if (!dateString) return "-";
        const date = new Date(dateString);
        return date.toLocaleString("id-ID", {
            day: 'numeric', month: 'short', year: 'numeric',
            hour: '2-digit', minute: '2-digit', second: '2-digit'
        });
    };

    const calcDuration = (start, end) => {
        if (!start || !end) return "-";
        const ms = new Date(end) - new Date(start);
        if (ms < 0) return "-";
        const totalSec = Math.floor(ms / 1000);
        const hours = Math.floor(totalSec / 3600);
        const minutes = Math.floor((totalSec % 3600) / 60);
        const seconds = totalSec % 60;
        if (hours > 0) return `${hours}j ${minutes}m ${seconds}d`;
        if (minutes > 0) return `${minutes}m ${seconds}d`;
        return `${seconds}d`;
    };

    const openDetail = (row) => {
        setSelectedLogId(row.id_access_log);
        setSelectedData(row);
        setShowDetailModal(true);
    };

    const getRowNumber = (idx) => {
        const currentPage = metaData?.current_page || page;
        const rowsPerPage = metaData?.per_page || perPage;
        return ((currentPage - 1) * rowsPerPage) + idx + 1;
    };

    const handleSort = (key, direction) => {
        setSortConfig({ key, direction });
    };

    if (loading) return <div aria-live="polite">Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    const columns = [
        {
            key: "row_number",
            label: "#",
            sortable: false,
            align: "center",
            render: (_, item, idx) => getRowNumber(idx)
        },
        ...(!isPersonalLog ? [
            {
                key: "username",
                label: "NIP",
                sortable: true,
                render: (val) => <code className="adminlte-code">{val}</code>
            },
            {
                key: "nama_karyawan",
                label: "Nama",
                sortable: true,
                sortValue: (row) => row.karyawan?.nama_karyawan || "",
                render: (_, row) => (
                    <span style={{ fontWeight: 600, color: "#334155" }}>
                        {row.karyawan?.nama_karyawan || "-"}
                    </span>
                )
            },
            {
                key: "role",
                label: "Role",
                sortable: true,
                render: (val) => (
                    <Badge variant="primary">
                        {val}
                    </Badge>
                )
            }
        ] : []),
        {
            key: "start_login",
            label: "Login",
            sortable: true,
            render: (val) => formatDate(val)
        },
        {
            key: "end_login",
            label: "Last Seen",
            sortable: true,
            render: (val) => formatDate(val)
        },
        {
            key: "durasi",
            label: "Durasi",
            sortable: false,
            render: (_, row) => (
                <span className="adminlte-muted-cell" style={{ fontFamily: "monospace" }}>
                    {calcDuration(row.start_login, row.end_login)}
                </span>
            )
        },
        {
            key: "aktivitas",
            label: "Aktivitas",
            sortable: false,
            render: (_, row) => {
                const totalActivities = row.activities ? row.activities.length : 0;
                return (
                    <Badge variant={totalActivities > 0 ? "primary" : "secondary"}>
                        {totalActivities} aksi
                    </Badge>
                );
            }
        },
        {
            key: "actions",
            label: "Aksi",
            sortable: false,
            align: "center",
            render: (_, row) => (
                <div onClick={(e) => e.stopPropagation()}>
                    <ActionMenu actions={[
                        { label: "Lihat Detail", onClick: () => openDetail(row), color: "var(--brand-primary-500)" }
                    ]} />
                </div>
            )
        }
    ];

    const searchActions = (
        <SearchInput
            placeholder={isPersonalLog ? "Cari waktu..." : "Cari NIP..."}
            value={filterInput}
            onChange={(val) => {
                setFilterInput(val);
                if (val === "") {
                    setPage(1);
                    setActiveFilter("");
                }
            }}
            onSearch={() => {
                setPage(1);
                setActiveFilter(filterInput);
            }}
        />
    );

    const headerActions = (
        <div className="d-flex flex-column w-100 gap-2">
            <div className="d-flex flex-wrap align-items-center gap-2">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="d-flex align-items-center gap-1"
                    onClick={() => setIsFilterExpanded(!isFilterExpanded)}
                >
                    <i className="bi bi-funnel"></i>
                    Filter Lanjutan
                </Button>
            </div>
            {isFilterExpanded && (
                <div className="w-100 p-3 bg-light rounded" style={{ border: '1px solid #e2e8f0', marginTop: '8px' }}>
                    <div className="row g-3">
                        <div className="col-12 col-md-3">
                            <FormInput
                                label="Start Login Dari"
                                type="datetime-local"
                                id="start_login_from"
                                name="start_login_from"
                                value={dateFilters.start_login_from}
                                onChange={handleDateFilterChange}
                            />
                        </div>
                        <div className="col-12 col-md-3">
                            <FormInput
                                label="Start Login Sampai"
                                type="datetime-local"
                                id="start_login_to"
                                name="start_login_to"
                                value={dateFilters.start_login_to}
                                onChange={handleDateFilterChange}
                            />
                        </div>
                        <div className="col-12 col-md-3">
                            <FormInput
                                label="End Login Dari"
                                type="datetime-local"
                                id="end_login_from"
                                name="end_login_from"
                                value={dateFilters.end_login_from}
                                onChange={handleDateFilterChange}
                            />
                        </div>
                        <div className="col-12 col-md-3">
                            <FormInput
                                label="End Login Sampai"
                                type="datetime-local"
                                id="end_login_to"
                                name="end_login_to"
                                value={dateFilters.end_login_to}
                                onChange={handleDateFilterChange}
                            />
                        </div>
                    </div>
                    <div className="d-flex justify-content-end gap-2 mt-3">
                        {(activeFilter || hasActiveDateFilters) && (
                            <Button type="button" variant="outline" size="sm" onClick={handleResetFilters}>
                                Reset Semua Filter
                            </Button>
                        )}
                        <Button type="button" variant="primary" size="sm" onClick={handleApplyFilters}>
                            Terapkan Filter
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );


    return (
        <div style={{ padding: "0" }}>
            {errorMsg && (
                <div className="alert alert-danger mx-3 my-2" role="alert">
                    {errorMsg}
                </div>
            )}

            <DataTable
                columns={columns}
                data={logList}
                loading={isLoading}
                emptyText={isPersonalLog ? "Tidak ada data aktivitas saya." : "Tidak ada data log sesi."}
                title={isPersonalLog ? "Aktivitas Saya" : "Log Seluruh Sesi"}
                searchActions={searchActions}
                headerActions={headerActions}
                meta={metaData}
                onPageChange={(newPage) => setPage(newPage)}
                onPageSizeChange={(newSize) => { setPerPage(newSize); setPage(1); }}
                onSort={handleSort}
                sort={{ key: sortConfig.key, dir: sortConfig.direction }}
            />

            {showDetailModal && (
                <LogDetailModal
                    logId={selectedLogId}
                    selectedData={selectedData}
                    onClose={() => setShowDetailModal(false)}
                />
            )}
        </div>
    );
}

export default LogPage;
