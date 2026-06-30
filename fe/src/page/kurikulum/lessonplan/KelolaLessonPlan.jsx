import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useAlert } from "../../../hooks/useAlert.js";
import { useMenuAccess } from "../../../utils/hasMenuAccess.js";
import ActionMenu from "../../../components/ActionMenu.jsx";
import Badge from "../../../components/ui/Badge.jsx";
import Button from "../../../components/ui/Button.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import {
    fetchLessonPlan,
    searchLessonPlan,
    createLessonPlan,
    updateLessonPlan,
    deleteLessonPlan,
    // generateWeeklyLessonPlan,
    fetchLessonPlanOptions,
    fetchProsem,
} from "../../../api/kurikulum/apiLessonPlan.js";
import { fetchMapel } from "../../../api/kurikulum/apiMapel.js";
import { fetchAtp } from "../../../api/kurikulum/apiArahTujuanPembelajaran.js";
import { fetchGuruMapel } from "../../../api/kurikulum/apiGuruMapel.js";
import { fetchJadwal } from "../../../api/kurikulum/apiJadwal.js";

const STATUS_OPTIONS = [
    { value: "Semua Status", label: "Semua Status" },
    { value: "Menunggu Verifikasi", label: "Menunggu Verifikasi" },
    { value: "Validated", label: "Validated" },
    { value: "Ditolak", label: "Ditolak" },
];

const initialForm = {
    ID_ATP: "",
    KODE_MAPEL: "",
    ID_KELAS: "",
    TGL_MULAI_LESSON_PLAN: "",
    TGL_SELESAI_LESSON_PLAN: "",
    MATERI_PELAJARAN: "",
};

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
        return "Draft";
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
        case "Draft":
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

const formatAtpLabel = (item) => {
    const deskripsi = item?.DESKRIPSI_ATP ?? item?.deskripsi_atp ?? item?.deskripsi ?? "";
    const mapel = item?.guru?.mapel ?? item?.mapel ?? {};
    const tahunAjaran = mapel?.tahunAjaran ?? mapel?.tahun_ajaran ?? {};
    const kodeTa = tahunAjaran?.TA ?? mapel?.KODE_TA ?? item?.KODE_TA ?? "";
    const semester = tahunAjaran?.SEMESTER ?? mapel?.SEMESTER_MAPEL ?? item?.SEMESTER ?? item?.semester ?? "";
    const period = [kodeTa, semester].filter(Boolean).join("-");

  return period ? `${deskripsi} (${period})` : (deskripsi || "ATP");
};

const formatMapelLabel = (item) => {
    const nama = item?.NAMA_MAPEL ?? item?.nama_mapel ?? item?.nama ?? "";
    const tahunAjaran = item?.tahunAjaran ?? item?.tahun_ajaran ?? {};
    const ta = tahunAjaran?.TA ?? item?.TA ?? item?.KODE_TA ?? item?.kode_ta ?? "";
    const semester = tahunAjaran?.SEMESTER ?? item?.SEMESTER ?? item?.semester ?? "";
    const period = [ta, semester].filter(Boolean).join("-");

    return period ? `${nama} (${period})` : (nama || "Mapel");
};

function KelolaLessonPlan() {
    const { activeRole } = useAuth();
    const alert = useAlert();
    const { hasMenuAccess } = useMenuAccess();

    const canView = hasMenuAccess("lesson_plan_read", "Lihat Lesson Plan");
    const canCreate = hasMenuAccess("lesson_plan_create", "Tambah Lesson Plan");
    const canEdit = hasMenuAccess("lesson_plan_update", "Ubah Lesson Plan");
    const canDelete = hasMenuAccess("lesson_plan_delete", "Hapus Lesson Plan");

    const [items, setItems] = useState([]);
    const [meta, setMeta] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isActionLoading, setIsActionLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    // Filter states
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [filterInput, setFilterInput] = useState("");
    const [appliedFilter, setAppliedFilter] = useState("");
    const [filterStatus, setFilterStatus] = useState("Semua Status");

    // Dropdown options
    const [kelasOptions, setKelasOptions] = useState([]);
    const [mapelOptions, setMapelOptions] = useState([]);
    const [atpOptions, setAtpOptions] = useState([]);
    const [_prosemOptions, setProsemOptions] = useState([]);

    // Form modals
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    
    const [selectedRow, setSelectedRow] = useState(null);
    const [formValues, setFormValues] = useState(initialForm);
    const [formErrors, setFormErrors] = useState({});
    

    const activeMapelKode = formValues.KODE_MAPEL;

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
    ) => {
        if (!canView) return;

        setIsLoading(true);
        setErrorMessage("");

        try {
            const params = {
                page: targetPage,
                per_page: targetPerPage,
            };

            if (targetStatus && targetStatus !== "Semua Status") {
                params.STATUS_LESSON_PLAN = targetStatus;
            }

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

    // Load options
    const loadDropdownOptions = useCallback(async () => {
        try {
            // Fetch Kelas
            const optsRes = await fetchLessonPlanOptions();
            const kelasList = optsRes?.data?.kelas || optsRes?.kelas || [];
            console.log("[KelolaLessonPlan] Loaded kelas list:", kelasList);
            setKelasOptions(kelasList.map(item => {
                const id = item.ID_KELAS ?? item.id_kelas ?? item.id;
                const kode = item.KODE_KELAS ?? item.kode_kelas ?? item.kode;
                return {
                    value: String(id),
                    label: kode || `Kelas #${id}`
                };
            }));

            // Fetch Mapel
            const isTeacher = ["Guru", "Guru Pembimbing", "Wali Kelas"].includes(activeRole?.deskripsi_jabatan);
            let mapelList = [];
            if (isTeacher) {
                const guruMapelRes = await fetchGuruMapel({ by_guru: 1 });
                const guruMapelList = guruMapelRes?.data || guruMapelRes || [];
                console.log("[KelolaLessonPlan] Loaded guru mapel list:", guruMapelList);
                mapelList = guruMapelList.map(item => item.mapel).filter(Boolean);
            } else {
                const mapelRes = await fetchMapel({ per_page: 100 });
                mapelList = mapelRes?.data || mapelRes || [];
                console.log("[KelolaLessonPlan] Loaded mapel list (non-teacher):", mapelList);
            }
            setMapelOptions(mapelList.map(item => {
                const kode = item.KODE_MAPEL ?? item.kode_mapel ?? item.kode;
                return {
                    value: String(kode),
                    label: formatMapelLabel(item) || `Mapel #${kode}`
                };
            }));

            // Fetch Prosem
            const prosemRes = await fetchProsem({ per_page: 100 });
            const prosemList = prosemRes?.data || prosemRes || [];
            console.log("[KelolaLessonPlan] Loaded prosem list:", prosemList);
            setProsemOptions(prosemList.map(item => {
                const id = item.ID_PROSEM ?? item.id_prosem ?? item.id;
                const prota = item.prota ?? {};
                const mapel = item.mapel ?? {};
                const pokok = prota.POKOK_MATERI ?? prota.pokok_materi ?? `Prosem #${id}`;
                const mapelNama = mapel.NAMA_MAPEL ?? mapel.nama_mapel ?? item.KODE_MAPEL ?? item.kode_mapel ?? "-";
                return {
                    value: String(id),
                    label: `${pokok} (${mapelNama})`
                };
            }));

        } catch (err) {
            console.error("Gagal memuat opsi form:", err);
        }
    }, [activeRole]);

    // Load ATP and Kelas options based on selected mapel
    useEffect(() => {
        let isMounted = true;
        const loadAtpAndKelasOptions = async () => {
            if (!activeMapelKode) {
                console.log("[KelolaLessonPlan] activeMapelKode is empty, clearing ATP and Kelas options.");
                if (isMounted) {
                    setAtpOptions([]);
                    setKelasOptions([]);
                }
                return;
            }
            try {
                console.log("[KelolaLessonPlan] Fetching ATP options for KODE_MAPEL:", activeMapelKode);
                const atpRes = await fetchAtp({ per_page: 100, KODE_MAPEL: activeMapelKode });
                const atpList = atpRes?.data || atpRes || [];

                const isTeacher = ["Guru", "Guru Pembimbing", "Wali Kelas"].includes(activeRole?.deskripsi_jabatan);
                const queryParams = {
                    all_records: true,
                    KODE_MAPEL: activeMapelKode
                };
                if (isTeacher) {
                    queryParams.by_guru = true;
                }

                console.log("[KelolaLessonPlan] Fetching Kelas options from Jadwal for KODE_MAPEL:", activeMapelKode);
                const jadwalRes = await fetchJadwal(queryParams);
                const jadwalList = jadwalRes?.data || jadwalRes || [];

                const uniqueKelasMap = new Map();
                jadwalList.forEach(item => {
                    const k = item.kelas || {};
                    const id = k.ID_KELAS ?? k.id_kelas ?? k.id ?? item.ID_KELAS ?? item.id_kelas;
                    const kode = k.KODE_KELAS ?? k.kode_kelas ?? k.kode ?? item.KODE_KELAS ?? item.kode_kelas;
                    if (id) {
                        uniqueKelasMap.set(String(id), kode || `Kelas #${id}`);
                    }
                });

                const filteredKelasOpts = Array.from(uniqueKelasMap.entries()).map(([value, label]) => ({
                    value,
                    label
                })).sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true, sensitivity: 'base' }));

                if (isMounted) {
                    setAtpOptions(atpList.map(item => {
                        const id = item.ID_ATP ?? item.id_atp ?? item.id;
                        return {
                            value: String(id),
                            label: formatAtpLabel(item) || `ATP #${id}`
                        };
                    }));
                    setKelasOptions(filteredKelasOpts);
                }
            } catch (err) {
                console.error("Gagal memuat opsi ATP dan Kelas:", err);
                if (isMounted) {
                    setAtpOptions([]);
                    setKelasOptions([]);
                }
            }
        };
        void loadAtpAndKelasOptions();
        return () => {
            isMounted = false;
        };
    }, [activeMapelKode, activeRole]);

    useEffect(() => {
        if (!canView) return;
        
        let isMounted = true;
        const init = async () => {
            if (isMounted) {
                await loadData(1, 10, "", "Semua Status");
                await loadDropdownOptions();
            }
        };

        const timer = setTimeout(() => {
            void init();
        }, 0);

        return () => {
            isMounted = false;
            clearTimeout(timer);
        };
    }, [canView, loadData, loadDropdownOptions]);

    const closeDetailModal = () => {
        setShowDetailModal(false);
        setSelectedRow(null);
    };

    const handleSearch = () => {
        const nextKeyword = filterInput.trim();
        setPage(1);
        setAppliedFilter(nextKeyword);
        loadData(1, perPage, nextKeyword, filterStatus);
    };

    const handleStatusChange = (event) => {
        const nextStatus = event.target.value;
        setFilterStatus(nextStatus);
        setPage(1);
        loadData(1, perPage, appliedFilter, nextStatus);
    };

    const handlePerPageChange = (nextPerPage) => {
        setPerPage(nextPerPage);
        setPage(1);
        loadData(1, nextPerPage, appliedFilter, filterStatus);
    };

    const handlePageChange = (nextPage) => {
        setPage(nextPage);
        loadData(nextPage, perPage, appliedFilter, filterStatus);
    };

    const handleFormChange = (name, value) => {
        setFormValues(prev => {
            const next = { ...prev, [name]: value };
            if (name === "KODE_MAPEL") {
                next.ID_ATP = "";
                next.ID_KELAS = "";
            }
            return next;
        });

        if (formErrors[name]) {
            setFormErrors(prev => {
                const next = { ...prev };
                delete next[name];
                return next;
            });
        }
    };

    const validateFormValues = (values) => {
        const errors = {};
        if (!values.KODE_MAPEL) errors.KODE_MAPEL = "Mata pelajaran wajib dipilih";
        if (!values.ID_ATP) errors.ID_ATP = "ATP wajib dipilih";
        if (!values.ID_KELAS) errors.ID_KELAS = "Kelas wajib dipilih";
        if (!values.TGL_MULAI_LESSON_PLAN) errors.TGL_MULAI_LESSON_PLAN = "Tanggal mulai wajib diisi";
        if (!values.TGL_SELESAI_LESSON_PLAN) errors.TGL_SELESAI_LESSON_PLAN = "Tanggal selesai wajib diisi";
        if (!values.MATERI_PELAJARAN?.trim()) errors.MATERI_PELAJARAN = "Materi pelajaran wajib diisi";

        if (values.TGL_MULAI_LESSON_PLAN && values.TGL_SELESAI_LESSON_PLAN) {
            const start = new Date(values.TGL_MULAI_LESSON_PLAN);
            const end = new Date(values.TGL_SELESAI_LESSON_PLAN);
            if (start > end) {
                errors.TGL_SELESAI_LESSON_PLAN = "Tanggal selesai harus setelah atau sama dengan tanggal mulai";
            }
        }
        return errors;
    };

    const handleSubmitCreate = async (e) => {
        e.preventDefault();
        const errors = validateFormValues(formValues);
        if (Object.keys(errors).length > 0) {
            setFormErrors(errors);
            return;
        }

        const confirmed = await alert.confirm({
            title: "Simpan Lesson Plan",
            message: "Apakah Anda yakin data yang dimasukkan sudah benar?",
            confirmText: "Ya, Simpan",
        });
        if (!confirmed) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await createLessonPlan({
                ID_ATP: Number(formValues.ID_ATP),
                KODE_MAPEL: formValues.KODE_MAPEL,
                ID_KELAS: Number(formValues.ID_KELAS),
                TGL_MULAI_LESSON_PLAN: formValues.TGL_MULAI_LESSON_PLAN,
                TGL_SELESAI_LESSON_PLAN: formValues.TGL_SELESAI_LESSON_PLAN,
                MATERI_PELAJARAN: formValues.MATERI_PELAJARAN.trim(),
            });

            alert.success("Lesson plan berhasil disimpan");
            setShowCreateModal(false);
            setFormValues(initialForm);
            loadData(1, perPage, appliedFilter, filterStatus);
        } catch (error) {
            setErrorMessage(error?.response?.data?.message || error?.message || "Gagal membuat lesson plan.");
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleOpenEdit = (row) => {
        setSelectedRow(row);
        setFormValues({
            ID_ATP: row.ID_ATP ? String(row.ID_ATP) : "",
            KODE_MAPEL: row.KODE_MAPEL ? String(row.KODE_MAPEL) : "",
            ID_KELAS: row.ID_KELAS ? String(row.ID_KELAS) : "",
            TGL_MULAI_LESSON_PLAN: row.TGL_MULAI_LESSON_PLAN || "",
            TGL_SELESAI_LESSON_PLAN: row.TGL_SELESAI_LESSON_PLAN || "",
            MATERI_PELAJARAN: row.MATERI_PELAJARAN || "",
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleSubmitEdit = async (e) => {
        e.preventDefault();
        const errors = validateFormValues(formValues);
        if (Object.keys(errors).length > 0) {
            setFormErrors(errors);
            return;
        }

        const id = getLessonPlanId(selectedRow);
        if (!id) return;

        const confirmed = await alert.confirm({
            title: "Ubah Lesson Plan",
            message: "Apakah Anda yakin ingin menyimpan perubahan pada lesson plan ini?",
            confirmText: "Ya, Simpan",
        });
        if (!confirmed) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await updateLessonPlan(id, {
                ID_ATP: Number(formValues.ID_ATP),
                KODE_MAPEL: formValues.KODE_MAPEL,
                ID_KELAS: Number(formValues.ID_KELAS),
                TGL_MULAI_LESSON_PLAN: formValues.TGL_MULAI_LESSON_PLAN,
                TGL_SELESAI_LESSON_PLAN: formValues.TGL_SELESAI_LESSON_PLAN,
                MATERI_PELAJARAN: formValues.MATERI_PELAJARAN.trim(),
            });

            alert.success("Lesson plan berhasil diubah");
            setShowEditModal(false);
            setSelectedRow(null);
            setFormValues(initialForm);
            loadData(page, perPage, appliedFilter, filterStatus);
        } catch (error) {
            setErrorMessage(error?.response?.data?.message || error?.message || "Gagal mengubah lesson plan.");
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleDeleteRow = async (row) => {
        const id = getLessonPlanId(row);
        if (!id) return;

        const confirmed = await alert.confirm({
            title: "Hapus Lesson Plan",
            message: `Apakah Anda yakin ingin menghapus lesson plan "${row.MATERI_PELAJARAN}"?`,
            confirmText: "Ya, Hapus",
            confirmClassName: "btn-danger",
        });
        if (!confirmed) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await deleteLessonPlan(id);
            alert.success("Lesson plan berhasil dihapus");
            if (showDetailModal) {
                closeDetailModal();
            }
            loadData(page, perPage, appliedFilter, filterStatus);
        } catch (error) {
            setErrorMessage(error?.response?.data?.message || error?.message || "Gagal menghapus lesson plan.");
        } finally {
            setIsActionLoading(false);
        }
    };

    // AI logic
    // const handleAiFormChange = (name, value) => {
    //     setAiFormValues(prev => ({ ...prev, [name]: value }));
    // };

    // const handleGenerateAi = async (e) => {
    //     e.preventDefault();
    //     if (!aiFormValues.id_prota_prosem || !aiFormValues.ID_KELAS || !aiFormValues.tanggal_mulai || !aiFormValues.tanggal_selesai) {
    //         alert.warning("Mohon isi seluruh data form AI");
    //         return;
    //     }

    //     setIsActionLoading(true);
    //     setErrorMessage("");

    //     try {
    //         const selectedKelas = kelasOptions.find(opt => opt.value === aiFormValues.ID_KELAS);
    //         const response = await generateWeeklyLessonPlan({
    //             id_prota_prosem: Number(aiFormValues.id_prota_prosem),
    //             kelas: selectedKelas?.label || "",
    //             tanggal_mulai: aiFormValues.tanggal_mulai,
    //             tanggal_selesai: aiFormValues.tanggal_selesai
    //         });

    //         setAiContext(response?.context || null);
    //         setAiResult(response?.data || null);
            
    //         setShowAiModal(false);
    //         setShowAiResultModal(true);
    //         alert.success("Draft lesson plan AI berhasil digenerate!");
    //     } catch (error) {
    //         setErrorMessage(error?.response?.data?.message || error?.message || "Gagal menggenerate lesson plan.");
    //         alert.error(error?.response?.data?.message || error?.message || "Gagal menggenerate lesson plan.");
    //     } finally {
    //         setIsActionLoading(false);
    //     }
    // };

    // const handleApplyAiDraft = () => {
    //     if (!aiContext || !aiResult) return;

    //     setFormValues({
    //         ID_ATP: aiContext.id_atp ? String(aiContext.id_atp) : "",
    //         KODE_MAPEL: aiContext.kode_mapel ? String(aiContext.kode_mapel) : "",
    //         ID_KELAS: aiFormValues.ID_KELAS ? String(aiFormValues.ID_KELAS) : "",
    //         TGL_MULAI_LESSON_PLAN: aiContext.tanggal_mulai || "",
    //         TGL_SELESAI_LESSON_PLAN: aiContext.tanggal_selesai || "",
    //         MATERI_PELAJARAN: aiResult.topik_mingguan || "",
    //     });
        
    //     setFormErrors({});
    //     setShowAiResultModal(false);
    //     setShowCreateModal(true);
    // };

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
            label: "Status Validasi",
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
                const status = normalizeStatus(row.raw?.STATUS_LESSON_PLAN);
                const isEditable = status === "Menunggu Verifikasi" || status === "Draft" || status === "Ditolak";
                
                const actions = [
                    { label: "Detail", onClick: () => { setSelectedRow(row.raw); setShowDetailModal(true); }, color: "var(--brand-primary-500)" },
                ];

                if (canEdit && isEditable) {
                    actions.push({ label: "Ubah", onClick: () => handleOpenEdit(row.raw), color: "var(--brand-secondary-500)" });
                }

                if (canDelete && isEditable) {
                    actions.push({ label: "Hapus", onClick: () => handleDeleteRow(row.raw), color: "var(--text-alert)" });
                }

                return (
                    <div onClick={(event) => event.stopPropagation()}>
                        <ActionMenu actions={actions} />
                    </div>
                );
            },
        },
    ];

    return (
        <div className="p-0">
            <DataTable
                columns={tableColumns}
                data={tableRows}
                loading={isLoading || isActionLoading}
                title="Kelola Lesson Plan"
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
                                    loadData(1, perPage, "", filterStatus);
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
                        <div className="d-flex flex-wrap align-items-center gap-2">
                            {canCreate && (
                                <>
                                    {/* <Button
                                        type="button"
                                        onClick={() => {
                                            setAiFormValues(initialAiForm);
                                            setAiResult(null);
                                            setAiContext(null);
                                            setShowAiModal(true);
                                        }}
                                        className="d-flex align-items-center gap-1 btn-warning text-dark"
                                    >
                                        Generate AI
                                    </Button> */}
                                    <Button
                                        type="button"
                                        variant="primary"
                                        onClick={() => {
                                            setFormValues(initialForm);
                                            setFormErrors({});
                                            setShowCreateModal(true);
                                        }}
                                    >
                                        <span className="d-inline-flex align-items-center">
                                            <Plus size={16} className="me-2" />
                                            Tambah Rencana
                                        </span>
                                    </Button>
                                </>
                            )}
                        </div>
                        <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
                            <FormSelect
                                value={filterStatus}
                                onChange={handleStatusChange}
                                options={STATUS_OPTIONS}
                                placeholder={null}
                                wrapperClassName="mb-0"
                                className="form-select-sm"
                                style={{ width: "170px" }}
                            />
                        </div>
                    </div>
                )}
                meta={meta}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePerPageChange}
                onRowClick={(row) => { setSelectedRow(row.raw); setShowDetailModal(true); }}
            />

            {errorMessage ? (
                <div className="alert alert-danger mt-3 mb-0" role="alert">
                    {errorMessage}
                </div>
            ) : null}

            {/* Create Modal */}
            <Modal
                isOpen={showCreateModal}
                onClose={() => setShowCreateModal(false)}
                title="Tambah Lesson Plan"
                subtitle="Isi form di bawah untuk membuat rencana pembelajaran baru"
                size="md"
            >
                <form onSubmit={handleSubmitCreate}>
                    <FormSelect
                        label="Mata Pelajaran"
                        value={formValues.KODE_MAPEL}
                        onChange={(e) => handleFormChange("KODE_MAPEL", e.target.value)}
                        options={mapelOptions}
                        error={formErrors.KODE_MAPEL}
                        required
                    />
                    <FormSelect
                        label="ATP"
                        value={formValues.ID_ATP}
                        onChange={(e) => handleFormChange("ID_ATP", e.target.value)}
                        options={atpOptions}
                        error={formErrors.ID_ATP}
                        disabled={!formValues.KODE_MAPEL}
                        required
                    />
                    <FormSelect
                        label="Kelas"
                        value={formValues.ID_KELAS}
                        onChange={(e) => handleFormChange("ID_KELAS", e.target.value)}
                        options={kelasOptions}
                        error={formErrors.ID_KELAS}
                        disabled={!formValues.KODE_MAPEL}
                        required
                    />
                    <FormInput
                        label="Tanggal Mulai"
                        type="date"
                        value={formValues.TGL_MULAI_LESSON_PLAN}
                        onChange={(e) => handleFormChange("TGL_MULAI_LESSON_PLAN", e.target.value)}
                        error={formErrors.TGL_MULAI_LESSON_PLAN}
                        required
                    />
                    <FormInput
                        label="Tanggal Selesai"
                        type="date"
                        value={formValues.TGL_SELESAI_LESSON_PLAN}
                        onChange={(e) => handleFormChange("TGL_SELESAI_LESSON_PLAN", e.target.value)}
                        error={formErrors.TGL_SELESAI_LESSON_PLAN}
                        required
                    />
                    <FormInput
                        label="Materi Pembelajaran"
                        value={formValues.MATERI_PELAJARAN}
                        onChange={(e) => handleFormChange("MATERI_PELAJARAN", e.target.value)}
                        error={formErrors.MATERI_PELAJARAN}
                        required
                    />
                    <div className="d-flex justify-content-end gap-2 mt-4">
                        <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                            <span className="d-inline-flex align-items-center">
                                <X size={16} className="me-2" />
                                Batal
                            </span>
                        </Button>
                        <Button type="submit" disabled={isActionLoading}>
                            <span className="d-inline-flex align-items-center">
                                <Save size={16} className="me-2" />
                                Simpan
                            </span>
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Edit Modal */}
            <Modal
                isOpen={showEditModal}
                onClose={() => setShowEditModal(false)}
                title="Ubah Lesson Plan"
                subtitle="Ubah data rencana pembelajaran Anda"
                size="md"
            >
                <form onSubmit={handleSubmitEdit}>
                    <FormSelect
                        label="Mata Pelajaran"
                        value={formValues.KODE_MAPEL}
                        onChange={(e) => handleFormChange("KODE_MAPEL", e.target.value)}
                        options={mapelOptions}
                        error={formErrors.KODE_MAPEL}
                        required
                    />
                    <FormSelect
                        label="ATP"
                        value={formValues.ID_ATP}
                        onChange={(e) => handleFormChange("ID_ATP", e.target.value)}
                        options={atpOptions}
                        error={formErrors.ID_ATP}
                        disabled={!formValues.KODE_MAPEL}
                        required
                    />
                    <FormSelect
                        label="Kelas"
                        value={formValues.ID_KELAS}
                        onChange={(e) => handleFormChange("ID_KELAS", e.target.value)}
                        options={kelasOptions}
                        error={formErrors.ID_KELAS}
                        disabled={!formValues.KODE_MAPEL}
                        required
                    />
                    <FormInput
                        label="Tanggal Mulai"
                        type="date"
                        value={formValues.TGL_MULAI_LESSON_PLAN}
                        onChange={(e) => handleFormChange("TGL_MULAI_LESSON_PLAN", e.target.value)}
                        error={formErrors.TGL_MULAI_LESSON_PLAN}
                        required
                    />
                    <FormInput
                        label="Tanggal Selesai"
                        type="date"
                        value={formValues.TGL_SELESAI_LESSON_PLAN}
                        onChange={(e) => handleFormChange("TGL_SELESAI_LESSON_PLAN", e.target.value)}
                        error={formErrors.TGL_SELESAI_LESSON_PLAN}
                        required
                    />
                    <FormInput
                        label="Materi Pembelajaran"
                        value={formValues.MATERI_PELAJARAN}
                        onChange={(e) => handleFormChange("MATERI_PELAJARAN", e.target.value)}
                        error={formErrors.MATERI_PELAJARAN}
                        required
                    />
                    <div className="d-flex justify-content-end gap-2 mt-4">
                        <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>
                                Batal
                        </Button>
                        <Button type="submit" disabled={isActionLoading}>
                                Simpan Perubahan
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Detail Modal */}
            <Modal
                isOpen={showDetailModal}
                onClose={closeDetailModal}
                title="Detail Lesson Plan"
                subtitle="Detail data dan status rencana pembelajaran"
                size="lg"
                footer={(
                    <>
                        {canDelete && selectedRow && ["Menunggu Verifikasi", "Draft", "Ditolak"].includes(normalizeStatus(pickValue(selectedRow, ["STATUS_LESSON_PLAN", "status_lesson_plan"], ""))) ? (
                            <Button type="button" variant="danger" onClick={() => handleDeleteRow(selectedRow)} disabled={isActionLoading}>
                                <span className="d-inline-flex align-items-center">
                                    <Trash2 size={16} className="me-2" />
                                    Hapus
                                </span>
                            </Button>
                        ) : null}
                        {canEdit && selectedRow && ["Menunggu Verifikasi", "Draft", "Ditolak"].includes(normalizeStatus(pickValue(selectedRow, ["STATUS_LESSON_PLAN", "status_lesson_plan"], ""))) ? (
                            <Button type="button" onClick={() => {
                                const row = selectedRow;
                                closeDetailModal();
                                handleOpenEdit(row);
                            }} disabled={isActionLoading}>
                                <span className="d-inline-flex align-items-center">
                                    <Pencil size={16} className="me-2" />
                                    Ubah
                                </span>
                            </Button>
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
                                <div>
                                    <div className="text-low-emphasis small">Status</div>
                                    <Badge variant={getStatusVariant(normalizeStatus(pickValue(selectedRow, ["STATUS_LESSON_PLAN", "status_lesson_plan"], "")))}>
                                        {normalizeStatus(pickValue(selectedRow, ["STATUS_LESSON_PLAN", "status_lesson_plan"], ""))}
                                    </Badge>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </Modal>

            {/* AI Generate Modal */}
            {/* <Modal
                isOpen={showAiModal}
                onClose={() => setShowAiModal(false)}
                title="Generate Lesson Plan via AI"
                subtitle="Masukkan parameter mingguan untuk membuat draft lesson plan otomatis"
                size="md"
            >
                <form onSubmit={handleGenerateAi}>
                    <FormSelect
                        label="Pilih Pokok Materi Mingguan (Prosem)"
                        value={aiFormValues.id_prota_prosem}
                        onChange={(e) => handleAiFormChange("id_prota_prosem", e.target.value)}
                        options={_prosemOptions}
                        required
                    />
                    <FormSelect
                        label="Pilih Kelas"
                        value={aiFormValues.ID_KELAS}
                        onChange={(e) => handleAiFormChange("ID_KELAS", e.target.value)}
                        options={kelasOptions}
                        required
                    />
                    <FormInput
                        label="Tanggal Mulai Minggu"
                        type="date"
                        value={aiFormValues.tanggal_mulai}
                        onChange={(e) => handleAiFormChange("tanggal_mulai", e.target.value)}
                        required
                    />
                    <FormInput
                        label="Tanggal Selesai Minggu"
                        type="date"
                        value={aiFormValues.tanggal_selesai}
                        onChange={(e) => handleAiFormChange("tanggal_selesai", e.target.value)}
                        required
                    />
                    <div className="d-flex justify-content-end gap-2 mt-4">
                        <Button type="button" variant="outline" onClick={() => setShowAiModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={isActionLoading} className="btn-warning text-dark">
                            Generate Draft
                        </Button>
                    </div>
                </form>
            </Modal> */}

            {/* AI Result Review Modal */}
            {/* <Modal
                isOpen={showAiResultModal}
                onClose={() => setShowAiResultModal(false)}
                title="Review Draft Lesson Plan AI"
                subtitle="Tinjau hasil generate AI sebelum menyimpannya ke form pembuatan"
                size="lg"
            >
                {aiResult ? (
                    <div className="d-flex flex-column gap-3">
                        <div className="border rounded-3 p-3 bg-light">
                            <h6 className="mb-2 fw-bold text-primary">Informasi Hasil AI</h6>
                            <div className="d-grid gap-2">
                                <div>
                                    <div className="text-muted small">Topik Mingguan / Materi</div>
                                    <div className="fw-semibold fs-5">{aiResult.topik_mingguan || "-"}</div>
                                </div>
                            </div>
                        </div>

                        <div className="border rounded-3 p-3">
                            <h6 className="mb-3 fw-bold">Rincian Rencana Pembelajaran Mingguan</h6>
                            <div className="row g-3">
                                <div className="col-md-6">
                                    <div className="text-muted small">Aktivitas Belajar</div>
                                    <div className="fw-semibold">{aiResult.aktivitas_belajar || "-"}</div>
                                </div>
                                <div className="col-md-6">
                                    <div className="text-muted small">Tujuan Pembelajaran</div>
                                    <div className="fw-semibold">{aiResult.tujuan_pembelajaran || "-"}</div>
                                </div>
                                <div className="col-md-6">
                                    <div className="text-muted small">Asesmen / Penilaian</div>
                                    <div className="fw-semibold">{aiResult.asesmen || "-"}</div>
                                </div>
                                <div className="col-md-6">
                                    <div className="text-muted small">Metode & Sumber Belajar</div>
                                    <div className="fw-semibold">{aiResult.metode_pembelajaran || "-"}</div>
                                </div>
                            </div>
                        </div>

                        <div className="alert alert-warning mb-0">
                            Klik tombol <strong>Gunakan Draft</strong> untuk menyalin data hasil AI ini ke form pembuatan rencana pembelajaran.
                        </div>

                        <div className="d-flex justify-content-end gap-2 mt-3">
                            <Button type="button" variant="outline" onClick={() => setShowAiResultModal(false)}>
                                Batal
                            </Button>
                            <Button type="button" onClick={handleApplyAiDraft} className="btn-primary">
                                Gunakan Draft
                            </Button>
                        </div>
                    </div>
                ) : (
                    <p className="text-muted">Tidak ada hasil generate AI yang tersedia.</p>
                )}
            </Modal> */}
        </div>
    );
}

export default KelolaLessonPlan;
