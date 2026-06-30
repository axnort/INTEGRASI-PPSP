
import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, useLocation } from "react-router";
import { Download, X } from "lucide-react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useSiswaAuth } from "../../../context/SiswaAuthContext.jsx";
import { useAlert } from "../../../hooks/useAlert.js";
import { useMenuAccess } from "../../../utils/hasMenuAccess.js";
import ActionMenu from "../../../components/ActionMenu.jsx";
import Badge from "../../../components/ui/Badge.jsx";
import Button from "../../../components/ui/Button.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import {
    exportRekapLessonPlan,
    exportRekapLessonPlanSiswa,
    fetchLessonPlan,
    fetchLessonPlanSiswa,
    searchLessonPlan,
} from "../../../api/kurikulum/apiLessonPlan.js";

const pickValue = (row, keys, fallback = "") => {
    for (const key of keys) {
        const value = row?.[key];
        if (value !== undefined && value !== null && value !== "") {
            return value;
        }
    }
    return fallback;
};

const normalizeMeta = (meta, fallbackPage, fallbackPerPage, totalFallback) => {
    if (!meta) return null;
    return {
        current_page: meta.current_page ?? meta.currentPage ?? meta.page ?? fallbackPage,
        per_page: meta.per_page ?? meta.perPage ?? fallbackPerPage,
        last_page: meta.last_page ?? meta.lastPage ?? meta.pages ?? 1,
        total: meta.total ?? totalFallback ?? 0,
    };
};

const formatDate = (value) => {
    if (!value) return "-";
    const date = new Date(String(value).replace(" ", "T"));
    if (Number.isNaN(date.getTime())) {
        return String(value);
    }
    return new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    }).format(date);
};

const getLessonPlanId = (row) => pickValue(row, ["ID_LESSON_PLAN", "id_lesson_plan", "id"], null);

function RekapLessonPlanPage() {
    const { user, loading: loadingKaryawan } = useAuth();
    const { siswa, loading: loadingSiswa } = useSiswaAuth();
    const location = useLocation();
    const alert = useAlert();
    const { hasMenuAccess } = useMenuAccess();

    const isSiswaPath = useMemo(() => location.pathname.startsWith("/siswa"), [location.pathname]);
    const isSiswa = useMemo(() => !!siswa && isSiswaPath, [siswa, isSiswaPath]);
    const loading = loadingKaryawan || loadingSiswa;

    const canView = isSiswa ? true : hasMenuAccess("lesson_plan_read", "Lihat Lesson Plan");
    const canDownload = isSiswa ? true : hasMenuAccess("rekap_lesson_plan_export", "Unduh Rekap Lesson Plan");

    const [items, setItems] = useState([]);
    const [meta, setMeta] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [filterInput, setFilterInput] = useState("");
    const [appliedFilter, setAppliedFilter] = useState("");
    const [filterStartDate, setFilterStartDate] = useState("");
    const [filterEndDate, setFilterEndDate] = useState("");

    // Siswa mapel filter
    const [filterMapel, setFilterMapel] = useState("Semua Mapel");
    const [mapelOptions, setMapelOptions] = useState([{ value: "Semua Mapel", label: "Semua Mapel" }]);

    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedRow, setSelectedRow] = useState(null);

    const resolveListResponse = useCallback((response, fallbackPage, fallbackPerPage) => {
        const payload = response?.data ?? response;
        let list = [];
        let metaSource = null;

        if (Array.isArray(payload?.[0])) {
            list = payload[0];
            metaSource = payload[1] || null;
        } else if (Array.isArray(payload?.data)) {
            list = payload.data;
            metaSource = payload.meta || payload.pagination || null;
        } else if (Array.isArray(payload)) {
            list = payload;
        }

        const normalizedList = Array.isArray(list) ? list : [];

        // Save mapel options for student filter if available
        const optionsSource = response?.filter_options?.mapel || payload?.filter_options?.mapel;
        if (optionsSource && Array.isArray(optionsSource)) {
            const formatted = optionsSource.map(item => ({
                value: item.value ?? item.KODE_MAPEL,
                label: item.label ?? item.NAMA_MAPEL
            }));
            setMapelOptions([{ value: "Semua Mapel", label: "Semua Mapel" }, ...formatted]);
        }

        return {
            list: normalizedList,
            meta: normalizeMeta(
                metaSource || response?.meta || response?.pagination || null,
                fallbackPage,
                fallbackPerPage,
                normalizedList.length,
            ),
        };
    }, []);

    const loadData = useCallback(async (
        targetPage = 1,
        targetPerPage = 10,
        targetKeyword = "",
        targetStartDate = "",
        targetEndDate = "",
        targetMapel = "Semua Mapel",
    ) => {
        if (!canView) return;

        setIsLoading(true);
        setErrorMessage("");

        try {
            const params = {
                page: targetPage,
                per_page: targetPerPage,
                STATUS_LESSON_PLAN: "Validated",
                is_rekap: 1,
                ...(targetStartDate ? { TGL_MULAI_LESSON_PLAN: targetStartDate } : {}),
                ...(targetEndDate ? { TGL_SELESAI_LESSON_PLAN: targetEndDate } : {}),
            };

            let response;
            if (isSiswa) {
                // Siswa parameters
                const siswaParams = {
                    page: targetPage,
                    per_page: targetPerPage,
                    is_rekap: 1,
                    ...(targetKeyword.trim() ? { keyword: targetKeyword.trim() } : {}),
                    ...(targetMapel && targetMapel !== "Semua Mapel" ? { KODE_MAPEL: targetMapel } : {}),
                    ...(targetStartDate ? { TGL_MULAI_LESSON_PLAN: targetStartDate } : {}),
                    ...(targetEndDate ? { TGL_SELESAI_LESSON_PLAN: targetEndDate } : {}),
                };
                response = await fetchLessonPlanSiswa(siswaParams);
            } else {
                response = targetKeyword.trim()
                    ? await searchLessonPlan(targetKeyword.trim(), params)
                    : await fetchLessonPlan(params);
            }

            const { list, meta: nextMeta } = resolveListResponse(response, targetPage, targetPerPage);

            setItems(list);
            setMeta(nextMeta);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal mengambil data rekap lesson plan.";
            setItems([]);
            setMeta(null);
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsLoading(false);
        }
    }, [alert, canView, isSiswa, resolveListResponse]);

    useEffect(() => {
        if (!canView) return;
        
        let isMounted = true;
        const init = async () => {
            if (isMounted) {
                await loadData(1, 10, "", "", "", "Semua Mapel");
            }
        };

        const timer = setTimeout(() => {
            void init();
        }, 0);

        return () => {
            isMounted = false;
            clearTimeout(timer);
        };
    }, [canView, loadData]);

    const openDetailModal = (row) => {
        setSelectedRow(row);
        setShowDetailModal(true);
    };

    const closeDetailModal = () => {
        setShowDetailModal(false);
        setSelectedRow(null);
    };

    const handleSearch = () => {
        const nextKeyword = filterInput.trim();
        setPage(1);
        setAppliedFilter(nextKeyword);
        loadData(1, perPage, nextKeyword, filterStartDate, filterEndDate, filterMapel);
    };

    const handleDateChange = (type, value) => {
        const nextStartDate = type === "start" ? value : filterStartDate;
        const nextEndDate = type === "end" ? value : filterEndDate;
        if (type === "start") setFilterStartDate(value);
        if (type === "end") setFilterEndDate(value);

        setPage(1);
        loadData(1, perPage, appliedFilter, nextStartDate, nextEndDate, filterMapel);
    };

    const handleMapelChange = (event) => {
        const nextMapel = event.target.value;
        setFilterMapel(nextMapel);
        setPage(1);
        loadData(1, perPage, appliedFilter, filterStartDate, filterEndDate, nextMapel);
    };

    const handlePerPageChange = (nextPerPage) => {
        setPerPage(nextPerPage);
        setPage(1);
        loadData(1, nextPerPage, appliedFilter, filterStartDate, filterEndDate, filterMapel);
    };

    const handlePageChange = (nextPage) => {
        setPage(nextPage);
        loadData(nextPage, perPage, appliedFilter, filterStartDate, filterEndDate, filterMapel);
    };

    const handleDownload = async () => {
        if (!canDownload) {
            alert.warning("Anda tidak memiliki akses untuk mengunduh rekap lesson plan.");
            return;
        }

        if (items.length === 0) {
            alert.warning("Data rekap lesson plan tidak tersedia untuk diunduh.");
            return;
        }

        setIsDownloading(true);

        try {
            const params = {
                ...(appliedFilter ? { keyword: appliedFilter } : {}),
                ...(filterStartDate ? { TGL_MULAI_LESSON_PLAN: filterStartDate } : {}),
                ...(filterEndDate ? { TGL_SELESAI_LESSON_PLAN: filterEndDate } : {}),
            };

            let response;
            if (isSiswa) {
                if (filterMapel && filterMapel !== "Semua Mapel") {
                    params.KODE_MAPEL = filterMapel;
                }
                response = await exportRekapLessonPlanSiswa(params);
            } else {
                response = await exportRekapLessonPlan(params);
            }

            const blob = await response.blob();
            const disposition = response.headers.get("content-disposition") || "";
            const filenameMatch = disposition.match(/filename\*?=(?:UTF-8''|")?([^";]+)/i);
            const filename = filenameMatch?.[1]
                ? decodeURIComponent(filenameMatch[1].replace(/"/g, ""))
                : "rekap-lesson-plan.pdf";

            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            alert.success("Rekap lesson plan berhasil diunduh.");
        } catch (error) {
            alert.error(error?.message || "Gagal mengunduh rekap lesson plan.");
        } finally {
            setIsDownloading(false);
        }
    };

    const tableRows = useMemo(
        () => items.map((row, index) => ({
            id: getLessonPlanId(row) || `${page}-${index}`,
            no: ((meta?.current_page || page) - 1) * (meta?.per_page || perPage) + index + 1,
            materi: pickValue(row, ["MATERI_PELAJARAN", "materi_pelajaran"], "-"),
            mapel: row?.mapel?.NAMA_MAPEL || row?.mapel?.KODE_MAPEL || pickValue(row, ["KODE_MAPEL", "kode_mapel"], "-"),
            kelas: row?.kelas?.KODE_KELAS || row?.kelas?.ID_KELAS || pickValue(row, ["ID_KELAS", "id_kelas"], "-"),
            tanggalMulai: formatDate(pickValue(row, ["TGL_MULAI_LESSON_PLAN", "tgl_mulai_lesson_plan"], "")),
            tanggalSelesai: formatDate(pickValue(row, ["TGL_SELESAI_LESSON_PLAN", "tgl_selesai_lesson_plan"], "")),
            raw: row,
        })),
        [items, meta?.current_page, meta?.per_page, page, perPage],
    );

    const tableColumns = [
        { key: "no", label: "No", align: "center", sortable: false },
        { key: "materi", label: "Materi Pembelajaran", sortable: true },
        { key: "mapel", label: "Mata Pelajaran", sortable: true },
        { key: "kelas", label: "Kelas", align: "center", sortable: true },
        { key: "tanggalMulai", label: "Tanggal Mulai", sortable: true },
        { key: "tanggalSelesai", label: "Tanggal Selesai", sortable: true },
        {
            key: "actions",
            label: "Aksi",
            align: "center",
            sortable: false,
            render: (_, row) => (
                <div onClick={(event) => event.stopPropagation()}>
                    <ActionMenu
                        actions={[
                            {
                                label: "Detail",
                                onClick: () => openDetailModal(row.raw),
                                color: "var(--brand-primary-500)",
                            },
                        ]}
                    />
                </div>
            ),
        },
    ];

    if (loading) {
        return <div className="p-8 text-center text-muted">Memuat...</div>;
    }

    if (isSiswaPath && !siswa) {
        return <Navigate to="/siswa/login" replace />;
    }
    if (!isSiswaPath && !user) {
        return <Navigate to="/login" replace />;
    }

    if (!canView) {
        return <Navigate to="/403" replace />;
    }

    return (
        <div className="p-0">
            <DataTable
                columns={tableColumns}
                data={tableRows}
                loading={isLoading || isDownloading}
                title="Rekap Lesson Plan"
                emptyText="Data rekap lesson plan tidak tersedia."
                searchActions={(
                    <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end">
                        <SearchInput
                            value={filterInput}
                            onChange={(value) => {
                                setFilterInput(value);
                                if (value === "") {
                                    setPage(1);
                                    setAppliedFilter("");
                                    loadData(1, perPage, "", "", "", filterMapel);
                                }
                            }}
                            onSearch={handleSearch}
                            placeholder="Cari rekap..."
                            className="w-auto"
                        />
                    </div>
                )}
                headerActions={(
                    <div className="d-flex flex-wrap align-items-center gap-2 w-100">
                        <div className="d-flex flex-wrap align-items-center gap-2">
                            <Button type="button" variant="outline" size="sm" onClick={handleDownload} disabled={isDownloading || items.length === 0 || !canDownload}>
                                <span className="d-inline-flex align-items-center">
                                    <Download size={16} className="me-2" />
                                    {isDownloading ? "Mengunduh..." : "Unduh"}
                                </span>
                            </Button>
                        </div>
                        <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
                            {isSiswa && (
                                <FormSelect
                                    value={filterMapel}
                                    onChange={handleMapelChange}
                                    options={mapelOptions}
                                    placeholder={null}
                                    wrapperClassName="mb-0"
                                    className="form-select-sm"
                                    style={{ width: "170px" }}
                                />
                            )}
                            <FormInput
                                type="date"
                                value={filterStartDate}
                                onChange={(event) => handleDateChange("start", event.target.value)}
                                wrapperClassName="mb-0"
                                className="form-control-sm"
                            />
                            <FormInput
                                type="date"
                                value={filterEndDate}
                                onChange={(event) => handleDateChange("end", event.target.value)}
                                wrapperClassName="mb-0"
                                className="form-control-sm"
                            />
                        </div>
                    </div>
                )}
                meta={meta}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePerPageChange}
                onRowClick={(row) => openDetailModal(row.raw)}
            />

            {errorMessage ? (
                <div className="alert alert-danger mt-3 mb-0" role="alert">
                    {errorMessage}
                </div>
            ) : null}

            <Modal
                isOpen={showDetailModal}
                onClose={closeDetailModal}
                title="Detail Rekap Lesson Plan"
                subtitle="Lesson plan yang sudah divalidasi dan selesai"
                size="lg"
                footer={(
                    <Button type="button" variant="outline" onClick={closeDetailModal}>
                            Tutup
                    </Button>
                )}
            >
                <div className="d-flex flex-column flex-md-row gap-3">
                    <div className="flex-fill">
                        <div className="border rounded-3 p-3 h-100">
                            <h6 className="mb-3">Informasi Lesson Plan</h6>
                            <div className="d-grid gap-2">
                                <div>
                                    <div className="text-low-emphasis small">Materi Pembelajaran</div>
                                    <div className="fw-semibold">{pickValue(selectedRow, ["MATERI_PELAJARAN", "materi_pelajaran"], "-")}</div>
                                </div>
                                <div>
                                    <div className="text-low-emphasis small">Mata Pelajaran</div>
                                    <div className="fw-semibold">{selectedRow?.mapel?.NAMA_MAPEL || selectedRow?.mapel?.KODE_MAPEL || pickValue(selectedRow, ["KODE_MAPEL", "kode_mapel"], "-")}</div>
                                </div>
                                <div>
                                    <div className="text-low-emphasis small">Kelas</div>
                                    <div className="fw-semibold">{selectedRow?.kelas?.KODE_KELAS || pickValue(selectedRow, ["ID_KELAS", "id_kelas"], "-")}</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex-fill">
                        <div className="border rounded-3 p-3 h-100">
                            <h6 className="mb-3">Tanggal dan Status</h6>
                            <div className="d-grid gap-2">
                                <div>
                                    <div className="text-low-emphasis small">Tanggal Mulai</div>
                                    <div className="fw-semibold">{formatDate(pickValue(selectedRow, ["TGL_MULAI_LESSON_PLAN", "tgl_mulai_lesson_plan"], ""))}</div>
                                </div>
                                <div>
                                    <div className="text-low-emphasis small">Tanggal Selesai</div>
                                    <div className="fw-semibold">{formatDate(pickValue(selectedRow, ["TGL_SELESAI_LESSON_PLAN", "tgl_selesai_lesson_plan"], ""))}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </Modal>
        </div>
    );
}

export default RekapLessonPlanPage;
