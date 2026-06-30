import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useAlert } from "../../../hooks/useAlert.js";
import { useMenuAccess } from "../../../utils/hasMenuAccess.js";
import Badge from "../../../components/ui/Badge.jsx";
import Button from "../../../components/ui/Button.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import ActionMenu from "../../../components/ActionMenu.jsx";
import {
    fetchLessonPlan,
    searchLessonPlan,
    validateLessonPlan,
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

const normalizeStatus = (status) => {
    const normalized = String(status || "").toLowerCase();
    if (normalized === "menunggu verifikasi") {
        return "Menunggu Verifikasi";
    }
    if (["menunggu", "draft"].includes(normalized)) {
        return "Menunggu";
    }
    return status || "-";
};

const getStatusVariant = (status) => {
    switch (normalizeStatus(status)) {
        case "Menunggu Verifikasi":
            return "warning";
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

function MenungguVerifikasi({ title }) {
    useAuth();
    const alert = useAlert();
    const { hasMenuAccess } = useMenuAccess();

    const canView = hasMenuAccess("lesson_plan_read", "Lihat Lesson Plan");
    const canValidate = hasMenuAccess("lesson_plan_validate", "Verifikasi Lesson Plan");

    const [items, setItems] = useState([]);
    const [meta, setMeta] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isActionLoading, setIsActionLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [filterInput, setFilterInput] = useState("");
    const [appliedFilter, setAppliedFilter] = useState("");

    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedRow, setSelectedRow] = useState(null);
    const [isVerifyMode, setIsVerifyMode] = useState(false);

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
            ? list.filter((row) => {
                if (!row || typeof row !== "object") return false;
                const status = normalizeStatus(pickValue(row, ["STATUS_LESSON_PLAN", "status_lesson_plan"], ""));
                return status === "Menunggu Verifikasi";
            })
            : [];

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
    ) => {
        if (!canView) return;

        setIsLoading(true);
        setErrorMessage("");

        try {
            const params = {
                page: targetPage,
                per_page: targetPerPage,
                STATUS_LESSON_PLAN: "Menunggu Verifikasi", // filter for waiting items
            };

            const response = targetKeyword.trim()
                ? await searchLessonPlan(targetKeyword.trim(), params)
                : await fetchLessonPlan(params);

            const { list, meta: nextMeta } = resolveListResponse(response, targetPage, targetPerPage);

            setItems(list);
            setMeta(nextMeta);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal mengambil data lesson plan.";
            setItems([]);
            setMeta(null);
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsLoading(false);
        }
    }, [alert, canView, resolveListResponse]);

    useEffect(() => {
        if (!canView) return;
        
        let isMounted = true;
        const init = async () => {
            if (isMounted) {
                await loadData(1, 10, "");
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

    const openDetailModal = (row, verify = false) => {
        setSelectedRow(row);
        setIsVerifyMode(verify);
        setShowDetailModal(true);
    };

    const closeDetailModal = () => {
        setShowDetailModal(false);
        setSelectedRow(null);
        setIsVerifyMode(false);
    };

    const handleSearch = () => {
        const nextKeyword = filterInput.trim();
        setPage(1);
        setAppliedFilter(nextKeyword);
        loadData(1, perPage, nextKeyword);
    };

    const handlePerPageChange = (nextPerPage) => {
        setPerPage(nextPerPage);
        setPage(1);
        loadData(1, nextPerPage, appliedFilter);
    };

    const handlePageChange = (nextPage) => {
        setPage(nextPage);
        loadData(nextPage, perPage, appliedFilter);
    };

    const handleValidate = async (row, action = "verify") => {
        const lessonPlanId = getLessonPlanId(row);
        if (!lessonPlanId) return;

        const isReject = action === "reject";
        const materi = pickValue(row, ["MATERI_PELAJARAN", "materi_pelajaran"], "");

        const confirmed = await alert.confirm({
            title: isReject ? "Tolak Lesson Plan" : "Verifikasi Lesson Plan",
            message: isReject
                ? `Apakah Anda yakin ingin menolak lesson plan "${materi}"?`
                : `Apakah Anda yakin ingin memverifikasi lesson plan "${materi}"?`,
            confirmText: isReject ? "Ya, tolak" : "Ya, verifikasi",
            confirmClassName: isReject ? "btn-danger" : "btn-primary",
        });

        if (!confirmed) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await validateLessonPlan(lessonPlanId, {
                STATUS_LESSON_PLAN: isReject ? "Ditolak" : "Validated",
            });

            alert.success(
                isReject
                    ? "Lesson plan berhasil ditolak."
                    : "Lesson plan berhasil diverifikasi.",
            );

            closeDetailModal();
            loadData(page, perPage, appliedFilter);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal memproses lesson plan.";
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsActionLoading(false);
        }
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

    const tableColumns = [
        { key: "no", label: "No", align: "center", sortable: false },
        { key: "materi", label: "Materi Pembelajaran", sortable: true },
        { key: "mapel", label: "Mata Pelajaran", sortable: true },
        { key: "kelas", label: "Kelas", align: "center", sortable: true },
        { key: "tanggalMulai", label: "Tanggal Mulai", sortable: true },
        { key: "tanggalSelesai", label: "Tanggal Selesai", sortable: true },
        {
            key: "status",
            label: "Status",
            align: "center",
            sortable: true,
            render: (value) => (
                <Badge variant={getStatusVariant(value)}>
                    {value || "-"}
                </Badge>
            ),
        },
        {
            key: "actions",
            label: "Aksi",
            align: "center",
            sortable: false,
            render: (_, row) => {
                const actions = [
                    {
                        label: "Detail",
                        onClick: () => openDetailModal(row.raw, false),
                        color: "var(--brand-primary-500)",
                    },
                ];
                if (canValidate) {
                    actions.push({
                        label: "Verifikasi",
                        onClick: () => openDetailModal(row.raw, true),
                        color: "var(--text-positive)",
                    });
                }
                return (
                    <div onClick={(event) => event.stopPropagation()}>
                        <ActionMenu actions={actions} />
                    </div>
                );
            },
        },
    ];

    const selectedStatus = normalizeStatus(pickValue(selectedRow, ["STATUS_LESSON_PLAN", "status_lesson_plan"], ""));
    const selectedIsWaiting = selectedStatus === "Menunggu Verifikasi";

    return (
        <div className="p-0">
            <DataTable
                columns={tableColumns}
                data={tableRows}
                loading={isLoading || isActionLoading}
                title={title ?? "Menunggu Verifikasi"}
                emptyText="Tidak ada lesson plan yang menunggu verifikasi."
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
                            placeholder="Cari lesson plan..."
                            className="w-auto"
                        />
                    </div>
                )}
                meta={meta}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePerPageChange}
                onRowClick={(row) => openDetailModal(row.raw, false)}
            />

            {errorMessage ? (
                <div className="alert alert-danger mt-3 mb-0" role="alert">
                    {errorMessage}
                </div>
            ) : null}

            <Modal
                isOpen={showDetailModal}
                onClose={closeDetailModal}
                title={isVerifyMode && canValidate && selectedIsWaiting ? "Verifikasi Lesson Plan" : "Detail Lesson Plan"}
                subtitle="Ringkasan data dan status proses lesson plan"
                size="lg"
                footer={(
                    <>
                        {isVerifyMode && canValidate && selectedRow && selectedIsWaiting ? (
                            <>
                                <Button type="button" variant="danger" onClick={() => handleValidate(selectedRow, "reject")} disabled={isActionLoading}>
                                        Tolak
                                </Button>
                                <Button type="button" onClick={() => handleValidate(selectedRow, "verify")} disabled={isActionLoading}>
                                        Verifikasi
                                </Button>
                            </>
                        ) : null}
                        <Button type="button" variant="outline" onClick={closeDetailModal}>
                                Tutup
                        </Button>
                    </>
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
                                <div>
                                    <div className="text-low-emphasis small">Status</div>
                                    <Badge variant={getStatusVariant(selectedStatus)}>
                                        {selectedStatus}
                                    </Badge>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {isVerifyMode && canValidate && selectedIsWaiting ? (
                    <div className="alert alert-info mt-3 mb-0">
                        Konfirmasi status lesson plan dengan tombol <strong>Verifikasi</strong> atau <strong>Tolak</strong>.
                    </div>
                ) : null}
            </Modal>
        </div>
    );
}

export default MenungguVerifikasi;
