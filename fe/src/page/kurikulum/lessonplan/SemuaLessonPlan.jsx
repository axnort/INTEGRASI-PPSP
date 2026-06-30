import { useCallback, useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useSiswaAuth } from "../../../context/SiswaAuthContext.jsx";
import { useAlert } from "../../../hooks/useAlert.js";
import { useMenuAccess } from "../../../utils/hasMenuAccess.js";
import { useLessonPlanNotification } from "../../../utils/kurikulum/lessonPlanNotification";
import Badge from "../../../components/ui/Badge.jsx";
import Button from "../../../components/ui/Button.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import ActionMenu from "../../../components/ActionMenu.jsx";
import {
    fetchLessonPlan,
    fetchLessonPlanSiswa,
    searchLessonPlan,
} from "../../../api/kurikulum/apiLessonPlan.js";

const STATUS_OPTIONS = [
    { value: "Semua Status", label: "Semua Status" },
    { value: "Menunggu Verifikasi", label: "Menunggu Verifikasi" },
    { value: "Validated", label: "Validated" },
    { value: "Ditolak", label: "Ditolak" },
];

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

const normalizeStatus = (status) => {
    const normalized = String(status || "").toLowerCase();
    if (normalized === "menunggu verifikasi") {
        return "Menunggu Verifikasi";
    }
    if (["menunggu", "draft"].includes(normalized)) {
        return "Menunggu";
    }
    if (["validated", "disetujui", "terverifikasi"].includes(normalized)) {
        return "Validated";
    }
    if (normalized === "ditolak") {
        return "Ditolak";
    }
    return status || "-";
};

const getStatusVariant = (status) => {
    switch (normalizeStatus(status)) {
        case "Validated":
            return "success";
        case "Ditolak":
            return "danger";
        case "Menunggu Verifikasi":
            return "warning";
        case "Menunggu":
            return "secondary";
        default:
            return "secondary";
    }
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

function SemuaLessonPlan({ isSiswa = false, title }) {
    useAuth();
    useSiswaAuth();
    const alert = useAlert();
    const { hasMenuAccess } = useMenuAccess();
    const { markLatestSeen } = useLessonPlanNotification();

    const canView = isSiswa ? true : hasMenuAccess("lesson_plan_read", "Lihat Lesson Plan");

    const [items, setItems] = useState([]);
    const [meta, setMeta] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [filterInput, setFilterInput] = useState("");
    const [appliedFilter, setAppliedFilter] = useState("");
    const [filterStatus, setFilterStatus] = useState("Semua Status");
    
    // Siswa filters
    const [filterMapel, setFilterMapel] = useState("Semua Mapel");
    const [mapelOptions, setMapelOptions] = useState([{ value: "Semua Mapel", label: "Semua Mapel" }]);
    const [filterStartDate, setFilterStartDate] = useState("");
    const [filterEndDate, setFilterEndDate] = useState("");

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

        const normalizedList = Array.isArray(list)
            ? list.filter((row) => row && typeof row === "object")
            : [];

        // Save mapel options for student filter if available in response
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
        targetStatus = "Semua Status",
        targetMapel = "Semua Mapel",
        targetStart = "",
        targetEnd = ""
    ) => {
        if (!canView) return;

        setIsLoading(true);
        setErrorMessage("");

        try {
            const params = {
                page: targetPage,
                per_page: targetPerPage,
            };

            if (isSiswa) {
                if (targetKeyword.trim()) params.keyword = targetKeyword.trim();
                if (targetMapel && targetMapel !== "Semua Mapel") params.KODE_MAPEL = targetMapel;
                if (targetStart) params.TGL_MULAI_LESSON_PLAN = targetStart;
                if (targetEnd) params.TGL_SELESAI_LESSON_PLAN = targetEnd;

                const response = await fetchLessonPlanSiswa(params);
                const { list, meta: nextMeta } = resolveListResponse(response, targetPage, targetPerPage);
                setItems(list);
                setMeta(nextMeta);
                
                // Clear the notification badge by marking the latest lesson plan seen
                const latestId = response?.latest_lesson_plan_id;
                if (latestId) {
                    markLatestSeen(latestId);
                }
            } else {
                if (targetStatus && targetStatus !== "Semua Status") {
                    params.STATUS_LESSON_PLAN = targetStatus;
                }

                const response = targetKeyword.trim()
                    ? await searchLessonPlan(targetKeyword.trim(), params)
                    : await fetchLessonPlan(params);

                const { list, meta: nextMeta } = resolveListResponse(response, targetPage, targetPerPage);
                setItems(list);
                setMeta(nextMeta);
            }
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal mengambil data lesson plan.";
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
                await loadData(1, 10, "", "Semua Status", "Semua Mapel", "", "");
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
        loadData(1, perPage, nextKeyword, filterStatus, filterMapel, filterStartDate, filterEndDate);
    };

    const handleStatusChange = (event) => {
        const nextStatus = event.target.value;
        setFilterStatus(nextStatus);
        setPage(1);
        loadData(1, perPage, appliedFilter, nextStatus, filterMapel, filterStartDate, filterEndDate);
    };

    const handleMapelChange = (event) => {
        const nextMapel = event.target.value;
        setFilterMapel(nextMapel);
        setPage(1);
        loadData(1, perPage, appliedFilter, filterStatus, nextMapel, filterStartDate, filterEndDate);
    };

    const handleDateChange = (type, value) => {
        const nextStart = type === "start" ? value : filterStartDate;
        const nextEnd = type === "end" ? value : filterEndDate;
        if (type === "start") setFilterStartDate(value);
        if (type === "end") setFilterEndDate(value);
        setPage(1);
        loadData(1, perPage, appliedFilter, filterStatus, filterMapel, nextStart, nextEnd);
    };

    const handlePerPageChange = (nextPerPage) => {
        setPerPage(nextPerPage);
        setPage(1);
        loadData(1, nextPerPage, appliedFilter, filterStatus, filterMapel, filterStartDate, filterEndDate);
    };

    const handlePageChange = (nextPage) => {
        setPage(nextPage);
        loadData(nextPage, perPage, appliedFilter, filterStatus, filterMapel, filterStartDate, filterEndDate);
    };

    const tableRows = useMemo(
        () => items.map((row, index) => {
            const status = normalizeStatus(pickValue(row, ["STATUS_LESSON_PLAN", "status_lesson_plan"], ""));
            return {
                id: getLessonPlanId(row) || `${page}-${index}`,
                no: ((meta?.current_page || page) - 1) * (meta?.per_page || perPage) + index + 1,
                materi: pickValue(row, ["MATERI_PELAJARAN", "materi_pelajaran"], "-"),
                mapel: row?.mapel?.NAMA_MAPEL || row?.mapel?.KODE_MAPEL || pickValue(row, ["KODE_MAPEL", "kode_mapel"], "-"),
                kelas: row?.kelas?.KODE_KELAS || row?.kelas?.ID_KELAS || pickValue(row, ["ID_KELAS", "id_kelas"], "-"),
                tanggalMulai: formatDate(pickValue(row, ["TGL_MULAI_LESSON_PLAN", "tgl_mulai_lesson_plan"], "")),
                tanggalSelesai: formatDate(pickValue(row, ["TGL_SELESAI_LESSON_PLAN", "tgl_selesai_lesson_plan"], "")),
                status,
                raw: row,
            };
        }),
        [items, meta?.current_page, meta?.per_page, page, perPage],
    );

    const tableColumns = useMemo(() => {
        const cols = [
            { key: "no", label: "No", align: "center", sortable: false },
            { key: "materi", label: "Materi Pembelajaran", sortable: true },
            { key: "mapel", label: "Mata Pelajaran", sortable: true },
            { key: "kelas", label: "Kelas", align: "center", sortable: true },
            { key: "tanggalMulai", label: "Tanggal Mulai", sortable: true },
            { key: "tanggalSelesai", label: "Tanggal Selesai", sortable: true },
        ];

        if (!isSiswa) {
            cols.push({
                key: "status",
                label: "Status",
                align: "center",
                sortable: true,
                render: (value) => (
                    <Badge variant={getStatusVariant(value)}>
                        {value || "-"}
                    </Badge>
                ),
            });
        }

        cols.push({
            key: "actions",
            label: "Aksi",
            align: "center",
            sortable: false,
            render: (_, row) => {
                const actions = [
                    { label: "Detail", onClick: () => openDetailModal(row.raw), color: "var(--brand-primary-500)" }
                ];
                return (
                    <div onClick={(event) => event.stopPropagation()}>
                        <ActionMenu actions={actions} />
                    </div>
                );
            },
        });

        return cols;
    }, [isSiswa]);

    const selectedStatus = normalizeStatus(pickValue(selectedRow, ["STATUS_LESSON_PLAN", "status_lesson_plan"], ""));

    return (
        <div className="p-0">
            <DataTable
                columns={tableColumns}
                data={tableRows}
                loading={isLoading}
                title={title ?? (isSiswa ? "Lesson Plan Kelas" : "Semua Lesson Plan")}
                emptyText="Data lesson plan tidak tersedia."
                searchActions={(
                    <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end">
                        <SearchInput
                            value={filterInput}
                            onChange={(value) => {
                                setFilterInput(value);
                                if (value === "") {
                                    setPage(1);
                                    setAppliedFilter("");
                                    loadData(1, perPage, "", filterStatus, filterMapel, filterStartDate, filterEndDate);
                                }
                            }}
                            onSearch={handleSearch}
                            placeholder="Cari lesson plan..."
                            className="w-auto"
                        />
                    </div>
                )}
                headerActions={(
                    <div className="d-flex flex-wrap align-items-center gap-2 w-100">
                        <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
                            {isSiswa ? (
                                <>
                                    <FormSelect
                                        value={filterMapel}
                                        onChange={handleMapelChange}
                                        options={mapelOptions}
                                        placeholder={null}
                                        wrapperClassName="mb-0"
                                        className="form-select-sm"
                                        style={{ width: "170px" }}
                                    />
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
                                </>
                            ) : (
                                <FormSelect
                                    value={filterStatus}
                                    onChange={handleStatusChange}
                                    options={STATUS_OPTIONS}
                                    placeholder={null}
                                    wrapperClassName="mb-0"
                                    className="form-select-sm"
                                    style={{ width: "170px" }}
                                />
                            )}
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
                title="Detail Lesson Plan"
                subtitle="Ringkasan data dan status rencana pembelajaran"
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
                            <h6 className="mb-3">Status dan Tanggal</h6>
                            <div className="d-grid gap-2">
                                <div>
                                    <div className="text-low-emphasis small">Tanggal Mulai</div>
                                    <div className="fw-semibold">{formatDate(pickValue(selectedRow, ["TGL_MULAI_LESSON_PLAN", "tgl_mulai_lesson_plan"], ""))}</div>
                                </div>
                                <div>
                                    <div className="text-low-emphasis small">Tanggal Selesai</div>
                                    <div className="fw-semibold">{formatDate(pickValue(selectedRow, ["TGL_SELESAI_LESSON_PLAN", "tgl_selesai_lesson_plan"], ""))}</div>
                                </div>
                                {!isSiswa && (
                                    <div>
                                        <div className="text-low-emphasis small">Status</div>
                                        <Badge variant={getStatusVariant(selectedStatus)}>
                                            {selectedStatus}
                                        </Badge>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </Modal>
        </div>
    );
}

export default SemuaLessonPlan;
