import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { FolderOpen, FileDown, Eye } from "lucide-react";
import { useAlert } from "../../../hooks/useAlert.js";
import Button from "../../../components/ui/Button.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import { fetchKelasSaya } from "../../../api/kurikulum/apiKelas.js";
import { fetchSiswaKelas, searchSiswaKelas } from "../../../api/kurikulum/apiPenempatanSiswa.js";
import ActionMenu from "../../../components/ActionMenu.jsx";
import { useMenuAccess } from "../../../utils/hasMenuAccess.js";

const PAGE_SIZE = 10;

function getSiswa(row) {
    return row?.siswa || {};
}

function getKelas(row) {
    return row?.kelas || {};
}

function getNamaSiswa(row) {
    const siswa = getSiswa(row);
    return siswa?.NAMA_SISWA_TETAP || row?.NAMA_SISWA || row?.nama || "-";
}

function getNisnSiswa(row) {
    const siswa = getSiswa(row);
    return siswa?.NISN_SISWA || row?.NISN_SISWA || row?.nisn || "-";
}

function getKelasLabel(row) {
    const kelas = getKelas(row);
    return kelas?.KODE_KELAS || row?.KODE_KELAS || "-";
}

const normalizeMeta = (meta, fallbackPage, fallbackPerPage, totalFallback) => {
    if (!meta) return null;
    return {
        current_page: meta.current_page ?? meta.currentPage ?? meta.page ?? fallbackPage,
        per_page: meta.per_page ?? meta.perPage ?? fallbackPerPage,
        last_page: meta.last_page ?? meta.lastPage ?? meta.pages ?? 1,
        total: meta.total ?? totalFallback ?? 0,
    };
};

// const getStatusBadgeVariant = (status) => {
//     switch (status) {
//         case "Menunggu Verifikasi":
//             return "warning";
//         case "Terverifikasi":
//             return "success";
//         case "Ditolak":
//             return "danger";
//         case "Belum Siap":
//         default:
//             return "secondary";
//     }
// };

const formatGender = (value) => {
    const normalized = String(value || "").toLowerCase();
    if (normalized === "l" || normalized === "laki-laki" || normalized === "lk") return "Laki-laki";
    if (normalized === "p" || normalized === "perempuan" || normalized === "pr") return "Perempuan";
    return value || "-";
};

function DaftarSiswaPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const alert = useAlert();
    const { hasMenuAccess } = useMenuAccess();
    
    const canView = hasMenuAccess("siswa_kelas_read", "Lihat Siswa Kelas");
    const canViewRapor = hasMenuAccess("rapor_read", "Lihat Rapor");
    const canUpdateRapor = hasMenuAccess("rapor_update", "Update Rapor");
    const canExportRapor = hasMenuAccess("rapor_export", "Export Rapor");

    const [items, setItems] = useState([]);
    const [meta, setMeta] = useState(null);
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(PAGE_SIZE);
    const [isLoading, setIsLoading] = useState(false);
    const [resolvingContext, setResolvingContext] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");

    const [filterInput, setFilterInput] = useState("");
    const [appliedFilter, setAppliedFilter] = useState("");
    // const [filterStatus, setFilterStatus] = useState("Semua Status");

    const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

    const handleSort = (key, direction) => {
        setSortConfig({ key, direction });
    };

    const getSortValue = useCallback((item, key) => {
        const valueMap = {
            namaSiswa: item.namaSiswa,
            nisn: item.nisn,
            totalAlpha: isNaN(item.totalAlpha) ? 0 : Number(item.totalAlpha),
        };
        return valueMap[key] ?? "";
    }, []);

    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [studentDetailLoading, setStudentDetailLoading] = useState(false);
    const [resolvedContext, setResolvedContext] = useState({
        ID_KELAS: "",
        SEMESTER: "1",
        kelasLabel: "",
    });

    const initialContext = useMemo(() => ({
        ID_KELAS: location.state?.ID_KELAS || searchParams.get("ID_KELAS") || "",
        SEMESTER: location.state?.SEMESTER || searchParams.get("SEMESTER") || "1",
    }), [location.state, searchParams]);

    useEffect(() => {
        let isMounted = true;

        const resolveContext = async () => {
            setResolvingContext(true);
            setErrorMessage("");

            try {
                let kelasSaya = {};

                if (!initialContext.ID_KELAS) {
                    const kelasResponse = await fetchKelasSaya();
                    kelasSaya = kelasResponse?.data ?? {};
                }

                if (!isMounted) return;

                setResolvedContext({
                    ID_KELAS: initialContext.ID_KELAS || kelasSaya?.ID_KELAS || "",
                    SEMESTER: initialContext.SEMESTER || "1",
                    kelasLabel: kelasSaya?.KODE_KELAS || location.state?.KODE_KELAS || "",
                });
            } catch (error) {
                if (!isMounted) return;
                setResolvedContext((prev) => ({ ...prev, ID_KELAS: "" }));
                setErrorMessage(error?.response?.data?.message || error?.message || "Gagal menentukan kelas wali.");
            } finally {
                if (isMounted) setResolvingContext(false);
            }
        };

        resolveContext();

        return () => {
            isMounted = false;
        };
    }, [initialContext, location.state]);

    const loadData = useCallback(async (targetPage, targetPerPage, searchKeyword = "") => {
        setIsLoading(true);
        setErrorMessage("");

        try {
            const params = {
                page: targetPage,
                per_page: targetPerPage,
            };

            let response;

            if (searchKeyword.trim()) {
                response = await searchSiswaKelas(searchKeyword, {
                    ...params,
                    ...(resolvedContext.ID_KELAS ? { ID_KELAS: resolvedContext.ID_KELAS } : {}),
                });
            } else {
                response = await fetchSiswaKelas(params);
            }

            const data = response?.data?.data || response?.data || [];
            const responseMeta = response?.meta || response?.data?.meta || null;

            setItems(Array.isArray(data) ? data : []);
            setMeta(normalizeMeta(responseMeta, targetPage, targetPerPage, Array.isArray(data) ? data.length : 0));
        } catch (error) {
            setItems([]);
            setMeta(null);
            setErrorMessage(error?.response?.data?.message || error?.message || "Gagal memuat data siswa.");
            alert.error("Gagal memuat data siswa.");
        } finally {
            setIsLoading(false);
        }
    }, [alert, resolvedContext.ID_KELAS]);

    useEffect(() => {
        if (!resolvingContext) {
            loadData(page, perPage, appliedFilter);
        }
    }, [page, perPage, appliedFilter, resolvingContext, loadData]);

    const handleSearch = () => {
        setPage(1);
        setAppliedFilter(filterInput);
    };

    const handlePageChange = (newPage) => {
        setPage(newPage);
    };

    const handlePerPageChange = (newPerPage) => {
        setPerPage(newPerPage);
        setPage(1);
    };

    // const handleStatusChange = (event) => {
    //     const nextStatus = event.target.value;
    //     setFilterStatus(nextStatus);
    //     setPage(1);
    //     loadData(1, perPage, appliedFilter, nextStatus);
    // };

    const handleOpenManageNilai = (student) => {
        const id = student?.ID_SISWA_KELAS || student?.id;
        if (!id) return;
        navigate(`/kurikulum/walikelas/kelola-nilai/${id}`);
    };

    const handleOpenCetakRapor = (student) => {
        const id = student?.ID_SISWA_KELAS || student?.id;
        if (!id) return;
        const query = new URLSearchParams();

        if (resolvedContext.SEMESTER) {
            query.set("SEMESTER", resolvedContext.SEMESTER);
        }

        navigate(`/kurikulum/walikelas/cetak-rapor/${id}${query.toString() ? `?${query.toString()}` : ""}`, {
            state: {
                ID_KELAS: resolvedContext.ID_KELAS,
                SEMESTER: resolvedContext.SEMESTER,
                KODE_KELAS: resolvedContext.kelasLabel,
            },
        });
    };

    // const STATUS_OPTIONS = [
    //     { value: "Semua Status", label: "Semua Status" },
    //     { value: "Menunggu Verifikasi", label: "Menunggu Verifikasi" },
    //     { value: "Belum Siap", label: "Belum Siap" },
    //     { value: "Ditolak", label: "Ditolak" },
    //     { value: "Terverifikasi", label: "Terverifikasi" },
    // ];

    const openDetailModal = async (student) => {
        setSelectedStudent(student);
        setShowDetailModal(true);
        setStudentDetailLoading(true);
        
        try {
            setStudentDetailLoading(false);
        } catch (error) {
            setStudentDetailLoading(false);
            alert.error("Gagal memuat detail siswa.");
        }
    };

    const closeDetailModal = () => {
        setShowDetailModal(false);
        setSelectedStudent(null);
    };

    const tableRows = useMemo(
        () => items.map((row, index) => ({
            id: row.ID_SISWA_KELAS || row.id || `${page}-${index}`,
            no: ((meta?.current_page || page) - 1) * (meta?.per_page || perPage) + index + 1,
            namaSiswa: getNamaSiswa(row),
            nisn: getNisnSiswa(row),
            totalAlpha: Number(row.totalAlpha ?? row.total_alpha ?? 0) || 0,
            // statusRaport: row.statusRaport || "Belum Siap",
            raw: row,
        })),
        [items, meta?.current_page, meta?.per_page, page, perPage],
    );

    const sortedTableRows = useMemo(() => {
        if (!sortConfig.key) return tableRows;

        return [...tableRows].sort((a, b) => {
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
    }, [tableRows, sortConfig, getSortValue]);

    const tableColumns = [
        {
            key: "no",
            label: "No",
            align: "center",
            sortable: false,
        },
        {
            key: "namaSiswa",
            label: "Nama Siswa",
            sortable: true,
            render: (value) => value || "-",
        },
        {
            key: "nisn",
            label: "NISN",
            align: "center",
            sortable: true,
            render: (value) => value || "-",
        },
        {
            key: "totalAlpha",
            label: "Total Alpha",
            align: "center",
            sortable: true,
        },
        {
            key: "actions",
            label: "Aksi",
            align: "center",
            sortable: false,
            render: (_, row) => {
                const actions = [
                    ...(canView ? [{
                        label: "Detail",
                        icon: <Eye size={16} className="me-2" />,
                        onClick: () => openDetailModal(row.raw),
                        color: "var(--brand-primary-500)",
                    }] : []),
                    ...(canUpdateRapor ? [{
                        label: "Kelola Nilai",
                        icon: <FolderOpen size={16} className="me-2" />,
                        onClick: () => handleOpenManageNilai(row.raw),
                        color: "var(--brand-secondary-500)",
                    }] : []),
                    ...(canExportRapor ? [{
                        label: "Cetak Rapor",
                        icon: <FileDown size={16} className="me-2" />,
                        onClick: () => handleOpenCetakRapor(row.raw),
                        color: "var(--success)",
                    }] : []),
                ];

                return (
                    <div onClick={(event) => event.stopPropagation()}>
                        <ActionMenu actions={actions} />
                    </div>
                );
            },
        }
    ];

    const titleKelas = resolvedContext.kelasLabel || getKelasLabel(items[0]) || "-";

    return (
        <div className="p-0">
            <DataTable
                columns={tableColumns}
                data={sortedTableRows}
                onSort={handleSort}
                sort={{ key: sortConfig.key, dir: sortConfig.direction }}
                loading={isLoading || resolvingContext}
                title={`Daftar Siswa Kelas ${titleKelas}`}
                emptyText="Data siswa tidak tersedia."
                searchActions={(
                    <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end">
                        <SearchInput
                            value={filterInput}
                            onChange={(value) => {
                                setFilterInput(value);
                                if (value === "") {
                                    setPage(1);
                                    setAppliedFilter("");
                                    loadData(1, perPage, "");
                                }
                            }}
                            onSearch={handleSearch}
                            placeholder="Cari Nama/NISN..."
                            className="w-auto"
                        />
                    </div>
                )}
                // headerActions={
                //     <FormSelect
                //         value={filterStatus}
                //         onChange={handleStatusChange}
                //         options={STATUS_OPTIONS}
                //         placeholder={null}
                //         wrapperClassName="mb-0"
                //         className="form-select-sm"
                //         style={{ width: "190px" }}
                //     />
                // }
                meta={meta}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePerPageChange}
            />

            {errorMessage ? (
                <div className="alert alert-danger mt-3 mb-0" role="alert">
                    {errorMessage}
                </div>
            ) : null}

            {resolvingContext ? (
                <div className="alert alert-info mt-3 mb-0" role="alert">
                    Menentukan kelas wali dan tahun ajaran aktif...
                </div>
            ) : null}

            <Modal
                isOpen={showDetailModal}
                onClose={closeDetailModal}
                title="Detail Siswa"
                subtitle="Informasi lengkap siswa"
                size="lg"
                // footer={(
                //     <Button type="button" variant="outline" onClick={closeDetailModal}>
                //         Tutup
                //     </Button>
                // )}
            >
                {studentDetailLoading ? (
                    <div className="text-center py-4">Memuat detail siswa...</div>
                ) : (
                    <div className="d-flex flex-column flex-md-row gap-3">
                        <div className="flex-fill">
                            <div className="border rounded-3 p-3 h-100">
                                <h6 className="mb-3">Informasi Utama</h6>
                                <div className="d-grid gap-2">
                                    <div>
                                        <div className="text-low-emphasis small">Nama Siswa</div>
                                        <div className="fw-semibold">{getNamaSiswa(selectedStudent)}</div>
                                    </div>
                                    <div>
                                        <div className="text-low-emphasis small">NISN</div>
                                        <div className="fw-semibold">{getNisnSiswa(selectedStudent)}</div>
                                    </div>
                                    <div>
                                        <div className="text-low-emphasis small">Jenis Kelamin</div>
                                        <div className="fw-semibold">{formatGender(getSiswa(selectedStudent)?.GENDER_SISWA || selectedStudent?.jenisKelamin || selectedStudent?.GENDER_SISWA)}</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex-fill">
                            <div className="border rounded-3 p-3 h-100">
                                <h6 className="mb-3">Informasi Kontak</h6>
                                <div className="d-grid gap-2">
                                    <div>
                                        <div className="text-low-emphasis small">Alamat</div>
                                        <div className="fw-semibold">{getSiswa(selectedStudent)?.ALAMAT_JALAN_SISWA || selectedStudent?.alamat || "-"}</div>
                                    </div>
                                    <div>
                                        <div className="text-low-emphasis small">No. HP Siswa</div>
                                        <div className="fw-semibold">{getSiswa(selectedStudent)?.NO_HP_SISWA || selectedStudent?.nomorTeleponSiswa || selectedStudent?.NO_HP_SISWA || "-"}</div>
                                    </div>
                                    <div>
                                        <div className="text-low-emphasis small">No. HP Orang Tua</div>
                                        <div className="fw-semibold">{getSiswa(selectedStudent)?.NO_HP_ORTU_SISWA || selectedStudent?.nomorTeleponOrtu || selectedStudent?.NO_HP_ORTU_SISWA || "-"}</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
}

export default DaftarSiswaPage;
