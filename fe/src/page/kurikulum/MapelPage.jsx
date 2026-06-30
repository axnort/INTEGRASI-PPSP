/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import ActionMenu from "../../components/ActionMenu.jsx";
import Button from "../../components/ui/Button.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import Modal from "../../components/ui/Modal.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import { ButtonAdd } from "../../components/ui/Buttons.jsx";
import {
    createMapel,
    deleteMapel,
    fetchMapel,
    searchMapel,
    updateMapel,
} from "../../api/kurikulum/apiMapel.js";
import { fetchTingkat } from "../../api/kurikulum/apiTingkat.js";
import { fetchKurikulum } from "../../api/kurikulum/apiKurikulum.js";
import { fetchProgramKeahlian } from "../../api/kurikulum/apiProgramKeahlian.js";
import { fetchKonsentrasiKeahlian } from "../../api/kurikulum/apiKonsentrasiKeahlian.js";
import { fetchTahunAjaran, fetchTahunAjaranAktif } from "../../api/kurikulum/apiTahunAjaran.js";

const initialForm = {
    ID_TINGKAT: "",
    ID_KURIKULUM: "",
    ID_PROG_KEAHLIAN: "",
    ID_KONSENTRASI_KEAHLIAN: "",
    KATEGORI_KEJURUAN: "",
    NAMA_MAPEL: "",
    JP: "",
    TOTAL_JP: "",
    FASE: "",
    KODE_TA: "",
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

const getMapelId = (row) => pickValue(row, ["KODE_MAPEL", "kode_mapel", "id"], "");

const normalizeMeta = (meta, fallbackPage, fallbackPerPage, totalFallback) => {
    if (!meta) return null;

    return {
        current_page: meta.current_page ?? meta.currentPage ?? meta.page ?? fallbackPage,
        per_page: meta.per_page ?? meta.perPage ?? fallbackPerPage,
        last_page: meta.last_page ?? meta.lastPage ?? meta.pages ?? 1,
        total: meta.total ?? totalFallback ?? 0,
    };
};

const resolveListResponse = (response, fallbackPage, fallbackPerPage) => {
    const payload = response?.data ?? response;

    let list = [];
    let metaSource = null;

    if (Array.isArray(payload?.[0])) {
        list = payload[0];
        metaSource = payload[1] || null;
    } else if (Array.isArray(payload?.items)) {
        list = payload.items;
        metaSource = payload.meta || payload.pagination || null;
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
};

const loadAllPages = async (fetchPage, params = {}) => {
    const first = await fetchPage(params);
    const firstRows = Array.isArray(first?.data) ? first.data : [];
    const lastPage = Number(first?.meta?.last_page || first?.meta?.pages || 1);

    if (lastPage <= 1) {
        return firstRows;
    }

    const requests = [];
    for (let page = 2; page <= lastPage; page += 1) {
        requests.push(fetchPage({ ...params, page }));
    }

    const responses = await Promise.all(requests);
    const nextRows = responses.flatMap((response) =>
        Array.isArray(response?.data) ? response.data : [],
    );

    return [...firstRows, ...nextRows];
};

const KATEGORI_KEJURUAN_OPTIONS = [
    { value: "Umum", label: "Kategori Umum" },
    { value: "Kejuruan", label: "Kategori Kejuruan" },
];

const FASE_OPTIONS = [
    { value: "E", label: "E" },
    { value: "F", label: "F" },
];

const normalizeKategoriKejuruan = (value) => {
    const normalized = String(value || "").trim().toLowerCase();

    if (normalized === "umum") return "Umum";
    if (normalized === "kejuruan") return "Kejuruan";

    return String(value || "");
};

const normalizeValidationErrors = (errors) => Object.fromEntries(
    Object.entries(errors || {}).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
);

const findOptionLabel = (options, value, fallback = "-") => {
    const matched = options.find((option) => String(option.value) === String(value));
    return matched?.label || fallback;
};

const formatTahunAjaranLabel = (row) => {
    if (!row) return "-";
    const nestedTa = row.tahunAjaran?.TA || row.tahun_ajaran?.TA || row.tahunAjaran?.ta || row.tahun_ajaran?.ta || "";
    const nestedSemester = row.tahunAjaran?.SEMESTER || row.tahun_ajaran?.SEMESTER || row.tahunAjaran?.semester || row.tahun_ajaran?.semester || "";
    const tahun = row.TA || nestedTa || row.KODE_TA || row.kode_ta || "-";
    const semester = row.SEMESTER || row.semester || nestedSemester || "";
    return semester ? `${tahun} - ${semester}` : `${tahun}`;
};

const pickLatestKurikulumId = (rows) => {
    const latest = [...rows]
        .filter((item) => item?.ID_KURIKULUM !== undefined && item?.ID_KURIKULUM !== null)
        .sort((a, b) => Number(b.ID_KURIKULUM) - Number(a.ID_KURIKULUM))[0];

    return latest ? String(latest.ID_KURIKULUM) : "";
};

const pickActiveKurikulumId = (rows) => {
    const active = rows.find((item) => String(item?.STATUS_KURIKULUM || "").trim().toLowerCase() === "aktif");
    return active?.ID_KURIKULUM !== undefined && active?.ID_KURIKULUM !== null
        ? String(active.ID_KURIKULUM)
        : pickLatestKurikulumId(rows);
};

const pickLatestTahunAjaranId = (rows) => {
    const current = rows.find((item) => Number(item?.IS_CURRENT) === 1);
    if (current?.KODE_TA !== undefined && current?.KODE_TA !== null) {
        return String(current.KODE_TA);
    }

    const latest = [...rows]
        .filter((item) => item?.KODE_TA !== undefined && item?.KODE_TA !== null)
        .sort((a, b) => Number(b.KODE_TA) - Number(a.KODE_TA))[0];

    return latest ? String(latest.KODE_TA) : "";
};

function MapelPage() {
    const { user, loading } = useAuth();
    const navigate = useNavigate();
    const alert = useAlert();

    const [items, setItems] = useState([]);
    const [meta, setMeta] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isActionLoading, setIsActionLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [keyword, setKeyword] = useState("");
    const [appliedKeyword, setAppliedKeyword] = useState("");
    const [kategoriFilter, setKategoriFilter] = useState("");
    const [selectedTahunAjaran, setSelectedTahunAjaran] = useState("");
    const [selectedKurikulum, setSelectedKurikulum] = useState("");
    const [mastersLoaded, setMastersLoaded] = useState(false);

    const [showCreate, setShowCreate] = useState(false);
    const [showEdit, setShowEdit] = useState(false);
    const [showDetail, setShowDetail] = useState(false);
    const [showDelete, setShowDelete] = useState(false);

    const [selectedRow, setSelectedRow] = useState(null);
    const [createForm, setCreateForm] = useState(initialForm);
    const [editForm, setEditForm] = useState(initialForm);
    const [createErrors, setCreateErrors] = useState({});
    const [editErrors, setEditErrors] = useState({});

    const [tingkatOptions, setTingkatOptions] = useState([]);
    const [kurikulumOptions, setKurikulumOptions] = useState([]);
    const [programOptions, setProgramOptions] = useState([]);
    const [konsentrasiOptions, setKonsentrasiOptions] = useState([]);
    const [tahunAjaranOptions, setTahunAjaranOptions] = useState([]);
    const [defaultKurikulumId, setDefaultKurikulumId] = useState("");
    const [defaultTahunAjaranId, setDefaultTahunAjaranId] = useState("");

    const userMenus = useMemo(
        () => (Array.isArray(user?.menus) ? user.menus.map((menu) => menu?.nama_menu).filter(Boolean) : []),
        [user],
    );

    const hasMenuAccess = useCallback(
        (...menuNames) => menuNames.some((menuName) => userMenus.includes(menuName)),
        [userMenus],
    );

    const canView = hasMenuAccess("mapel_read", "Lihat Mata Pelajaran");
    const canCreate = hasMenuAccess("mapel_create", "Tambah Mapel");
    const canEdit = hasMenuAccess("mapel_update", "Ubah Mapel");
    const canDelete = hasMenuAccess("mapel_delete", "Hapus Mapel");
    const canDuplicate = hasMenuAccess("mapel_duplicate", "Duplikasi Mapel");

    const loadData = useCallback(async (
        targetPage = 1,
        targetPerPage = 10,
        targetKeyword = "",
        targetKategori = "",
        targetTahunAjaran = "",
        targetKurikulum = "",
    ) => {
        if (!canView) {
            setItems([]);
            setMeta(null);
            return;
        }

        setIsLoading(true);
        setErrorMessage("");

        try {
            const params = {
                page: targetPage,
                per_page: targetPerPage,
            };

            if (targetKategori) {
                params.KATEGORI_KEJURUAN = targetKategori;
            }
            if (targetTahunAjaran) {
                params.KODE_TA = targetTahunAjaran;
            }
            if (targetKurikulum) {
                params.ID_KURIKULUM = targetKurikulum;
            }

            const response = targetKeyword.trim()
                ? await searchMapel(targetKeyword.trim(), params)
                : await fetchMapel(params);

            const { list, meta: nextMeta } = resolveListResponse(response, targetPage, targetPerPage);
            setItems(list);
            setMeta(nextMeta);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal mengambil data mata pelajaran.";
            setItems([]);
            setMeta(null);
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsLoading(false);
        }
    }, [alert, canView]);

    useEffect(() => {
        if (!user || !canView || !mastersLoaded) return;
        void loadData(page, perPage, appliedKeyword, kategoriFilter, selectedTahunAjaran, selectedKurikulum);
    }, [
        appliedKeyword,
        canView,
        kategoriFilter,
        loadData,
        mastersLoaded,
        page,
        perPage,
        selectedKurikulum,
        selectedTahunAjaran,
        user,
    ]);

    useEffect(() => {
        const loadMasters = async () => {
            try {
                const [tingkatRows, kurikulumRows, programRows, konsentrasiRows, tahunAjaranRows] = await Promise.all([
                    loadAllPages(fetchTingkat, { page: 1, per_page: 100 }),
                    loadAllPages(fetchKurikulum, { page: 1, per_page: 100 }),
                    loadAllPages(fetchProgramKeahlian, { page: 1, per_page: 100 }),
                    loadAllPages(fetchKonsentrasiKeahlian, { page: 1, per_page: 100 }),
                    loadAllPages(fetchTahunAjaran, { page: 1, per_page: 100 }),
                ]);
                let activeTahunAjaranResponse = null;

                try {
                    activeTahunAjaranResponse = await fetchTahunAjaranAktif();
                } catch {
                    activeTahunAjaranResponse = null;
                }

                setTingkatOptions(tingkatRows.map((item) => ({
                    value: String(item.ID_TINGKAT || ""),
                    label: item.NAMA_TINGKATAN || `Tingkat #${item.ID_TINGKAT}`,
                })).filter((item) => item.value));

                setKurikulumOptions(kurikulumRows.map((item) => ({
                    value: String(item.ID_KURIKULUM || ""),
                    label: item.NAMA_KURIKULUM || `Kurikulum #${item.ID_KURIKULUM}`,
                })).filter((item) => item.value));

                setProgramOptions(programRows.map((item) => ({
                    value: String(item.ID_PROG_KEAHLIAN || ""),
                    label: item.NAMA_PROG_KEAHLIAN || `Program #${item.ID_PROG_KEAHLIAN}`,
                })).filter((item) => item.value));

                setKonsentrasiOptions(konsentrasiRows.map((item) => ({
                    value: String(item.ID_KONSENTRASI_KEAHLIAN || ""),
                    label: item.NAMA_KONSENTRASI_KEAHLIAN || `Konsentrasi #${item.ID_KONSENTRASI_KEAHLIAN}`,
                })).filter((item) => item.value));

                setTahunAjaranOptions(tahunAjaranRows.map((item) => ({
                    value: String(item.KODE_TA || ""),
                    label: `${item.TA || item.tahun_ajaran || item.KODE_TA}${item.SEMESTER || item.semester ? ` - ${item.SEMESTER || item.semester}` : ""}`,
                })).filter((item) => item.value));

                const latestKurikulumId = pickActiveKurikulumId(kurikulumRows);
                const activeTahunAjaranId = String(activeTahunAjaranResponse?.data?.KODE_TA || activeTahunAjaranResponse?.data?.kode_ta || "");
                const latestTahunAjaranId = activeTahunAjaranId || pickLatestTahunAjaranId(tahunAjaranRows);

                setDefaultKurikulumId(latestKurikulumId);
                setDefaultTahunAjaranId(latestTahunAjaranId);
                setSelectedKurikulum((prev) => prev || latestKurikulumId);
                setSelectedTahunAjaran((prev) => prev || latestTahunAjaranId);
                setCreateForm((prev) => ({
                    ...prev,
                    ID_KURIKULUM: prev.ID_KURIKULUM || latestKurikulumId,
                    KODE_TA: prev.KODE_TA || latestTahunAjaranId,
                }));
            } catch {
                setTingkatOptions([]);
                setKurikulumOptions([]);
                setProgramOptions([]);
                setKonsentrasiOptions([]);
                setTahunAjaranOptions([]);
                setDefaultKurikulumId("");
                setDefaultTahunAjaranId("");
            } finally {
                setMastersLoaded(true);
            }
        };

        void loadMasters();
    }, []);

    const resetCreateForm = useCallback(() => {
        setCreateForm({
            ...initialForm,
            ID_KURIKULUM: defaultKurikulumId,
            KODE_TA: defaultTahunAjaranId,
        });
        setCreateErrors({});
    }, [defaultKurikulumId, defaultTahunAjaranId]);

    const resetEditForm = useCallback(() => {
        setEditForm(initialForm);
        setEditErrors({});
    }, []);

    const openCreate = () => {
        resetCreateForm();
        setShowCreate(true);
    };

    const openDetail = (row) => {
        setSelectedRow(row);
        setShowDetail(true);
    };

    const openEdit = (row) => {
        setSelectedRow(row);
        setEditForm({
            ID_TINGKAT: String(pickValue(row, ["ID_TINGKAT", "id_tingkat"], "")),
            ID_KURIKULUM: String(pickValue(row, ["ID_KURIKULUM", "id_kurikulum"], "")),
            ID_PROG_KEAHLIAN: String(pickValue(row, ["ID_PROG_KEAHLIAN", "id_prog_keahlian"], "")),
            ID_KONSENTRASI_KEAHLIAN: String(pickValue(row, ["ID_KONSENTRASI_KEAHLIAN", "id_konsentrasi_keahlian"], "")),
            KATEGORI_KEJURUAN: normalizeKategoriKejuruan(pickValue(row, ["KATEGORI_KEJURUAN", "kategori_kejuruan"], "")),
            NAMA_MAPEL: String(pickValue(row, ["NAMA_MAPEL", "nama_mapel"], "")),
            JP: String(pickValue(row, ["JP", "jp"], "")),
            TOTAL_JP: String(pickValue(row, ["TOTAL_JP", "total_jp"], "")),
            FASE: String(pickValue(row, ["FASE", "fase"], "")),
            KODE_TA: String(pickValue(row, ["KODE_TA", "kode_ta"], "")),
        });
        setShowEdit(true);
    };

    const openDelete = (row) => {
        setSelectedRow(row);
        setShowDelete(true);
    };

    const handleFieldChange = (setter, errorsSetter, field, value) => {
        setter((prev) => ({ ...prev, [field]: value }));
        errorsSetter((prev) => {
            if (!prev[field]) return prev;
            const next = { ...prev };
            delete next[field];
            return next;
        });
    };

    const buildPayload = (form) => ({
        ID_TINGKAT: form.ID_TINGKAT ? Number(form.ID_TINGKAT) : null,
        ID_KURIKULUM: form.ID_KURIKULUM ? Number(form.ID_KURIKULUM) : null,
        ID_PROG_KEAHLIAN: form.ID_PROG_KEAHLIAN ? Number(form.ID_PROG_KEAHLIAN) : null,
        ID_KONSENTRASI_KEAHLIAN: form.ID_KONSENTRASI_KEAHLIAN ? Number(form.ID_KONSENTRASI_KEAHLIAN) : null,
        KATEGORI_KEJURUAN: form.KATEGORI_KEJURUAN || null,
        NAMA_MAPEL: String(form.NAMA_MAPEL || "").trim(),
        JP: form.JP ? Number(form.JP) : null,
        TOTAL_JP: form.TOTAL_JP ? Number(form.TOTAL_JP) : null,
        FASE: form.FASE || null,
        KODE_TA: form.KODE_TA ? Number(form.KODE_TA) : null,
    });

    const validate = (values) => {
        const errors = {};
        [
            { key: "ID_TINGKAT", label: "Tingkat" },
            { key: "ID_KURIKULUM", label: "Kurikulum" },
            { key: "ID_PROG_KEAHLIAN", label: "Program Keahlian" },
            { key: "ID_KONSENTRASI_KEAHLIAN", label: "Konsentrasi Keahlian" },
            { key: "KATEGORI_KEJURUAN", label: "Kategori Kejuruan" },
            { key: "NAMA_MAPEL", label: "Mata Pelajaran" },
            { key: "JP", label: "JP" },
            { key: "TOTAL_JP", label: "Total JP" },
            { key: "FASE", label: "Fase" },
            { key: "KODE_TA", label: "Tahun Ajaran" },
        ].forEach(({ key, label }) => {
            if (!String(values[key] || "").trim()) {
                errors[key] = `${label} wajib diisi.`;
            }
        });

        const jpValue = String(values.JP || "").trim();
        const totalJpValue = String(values.TOTAL_JP || "").trim();
        if (jpValue && Number.isNaN(Number(jpValue))) {
            errors.JP = "JP harus berupa angka.";
        }
        if (totalJpValue && Number.isNaN(Number(totalJpValue))) {
            errors.TOTAL_JP = "Total JP harus berupa angka.";
        }
        if (!errors.JP && !errors.TOTAL_JP && jpValue && totalJpValue && Number(totalJpValue) < Number(jpValue)) {
            errors.TOTAL_JP = "Total JP harus lebih besar dari JP.";
        }
        if (String(values.KODE_TA || "").trim() && Number.isNaN(Number(values.KODE_TA))) {
            errors.KODE_TA = "Tahun Ajaran harus berupa angka.";
        }

        return errors;
    };

    const handleCreate = async (event) => {
        event.preventDefault();
        const nextErrors = validate(createForm);
        if (Object.keys(nextErrors).length > 0) {
            setCreateErrors(nextErrors);
            return;
        }

        const confirmed = await alert.confirm({
            title: "Konfirmasi Tambah",
            message: "Apakah Anda yakin ingin menambahkan data mata pelajaran ini?",
            confirmText: "Ya, simpan",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await createMapel(buildPayload(createForm));
            alert.success("Data mata pelajaran berhasil ditambahkan.");
            setShowCreate(false);
            resetCreateForm();
            await loadData(page, perPage, appliedKeyword, kategoriFilter, selectedTahunAjaran, selectedKurikulum);
        } catch (error) {
            const fieldErrors = normalizeValidationErrors(error?.data?.errors);
            if (fieldErrors && typeof fieldErrors === "object") {
                setCreateErrors((prev) => ({ ...prev, ...fieldErrors }));
            }
            const message = error?.data?.message || error?.response?.data?.message || error?.message || "Gagal menambah data mata pelajaran.";
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleEdit = async (event) => {
        event.preventDefault();
        const nextErrors = validate(editForm);
        if (Object.keys(nextErrors).length > 0) {
            setEditErrors(nextErrors);
            return;
        }

        const confirmed = await alert.confirm({
            title: "Konfirmasi Simpan",
            message: "Apakah Anda yakin ingin menyimpan perubahan data mata pelajaran ini?",
            confirmText: "Ya, simpan",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        const mapelId = pickValue(selectedRow, ["KODE_MAPEL", "kode_mapel", "id"], null);
        if (!mapelId) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await updateMapel(mapelId, buildPayload(editForm));
            alert.success("Data mata pelajaran berhasil diupdate.");
            setShowEdit(false);
            resetEditForm();
            await loadData(page, perPage, appliedKeyword, kategoriFilter, selectedTahunAjaran, selectedKurikulum);
        } catch (error) {
            const fieldErrors = normalizeValidationErrors(error?.data?.errors);
            if (fieldErrors && typeof fieldErrors === "object") {
                setEditErrors((prev) => ({ ...prev, ...fieldErrors }));
            }
            const message = error?.data?.message || error?.response?.data?.message || error?.message || "Gagal mengupdate data mata pelajaran.";
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleDelete = async () => {
        const mapelId = pickValue(selectedRow, ["KODE_MAPEL", "kode_mapel", "id"], null);
        if (!mapelId) return;

        const confirmed = await alert.confirm({
            title: "Hapus Mata Pelajaran",
            message: `Apakah Anda yakin ingin menghapus data mata pelajaran "${pickValue(selectedRow, ["NAMA_MAPEL", "nama_mapel"], "-")}"?`,
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });

        if (!confirmed) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await deleteMapel(mapelId);
            alert.success("Data mata pelajaran berhasil dihapus.");
            setShowDelete(false);
            setSelectedRow(null);
            await loadData(page, perPage, appliedKeyword, kategoriFilter, selectedTahunAjaran, selectedKurikulum);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal menghapus data mata pelajaran.";
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsActionLoading(false);
        }
    };

    const tableRows = useMemo(
        () => items.map((row, index) => ({
            id: String(getMapelId(row) || `${page}-${index}`),
            no: ((meta?.current_page || page) - 1) * (meta?.per_page || perPage) + index + 1,
            tingkat: findOptionLabel(tingkatOptions, pickValue(row, ["ID_TINGKAT", "id_tingkat"], row?.tingkat?.NAMA_TINGKATAN || "-")),
            kurikulum: findOptionLabel(kurikulumOptions, pickValue(row, ["ID_KURIKULUM", "id_kurikulum"], row?.kurikulum?.NAMA_KURIKULUM || "-")),
            programKeahlian: findOptionLabel(programOptions, pickValue(row, ["ID_PROG_KEAHLIAN", "id_prog_keahlian"], row?.programKeahlian?.NAMA_PROG_KEAHLIAN || "-")),
            konsentrasiKeahlian: findOptionLabel(konsentrasiOptions, pickValue(row, ["ID_KONSENTRASI_KEAHLIAN", "id_konsentrasi_keahlian"], row?.konsentrasiKeahlian?.NAMA_KONSENTRASI_KEAHLIAN || "-")),
            namaMapel: pickValue(row, ["NAMA_MAPEL", "nama_mapel"], "-"),
            kategoriKejuruan: pickValue(row, ["KATEGORI_KEJURUAN", "kategori_kejuruan"], "-"),
            jp: pickValue(row, ["JP", "jp"], "-"),
            totalJp: pickValue(row, ["TOTAL_JP", "total_jp"], "-"),
            fase: pickValue(row, ["FASE", "fase"], "-"),
            tahunAjaran: formatTahunAjaranLabel(row),
            raw: row,
        })),
        [items, konsentrasiOptions, kurikulumOptions, meta?.current_page, meta?.per_page, page, perPage, programOptions, tingkatOptions],
    );

    const handleSearch = () => {
        const nextKeyword = keyword.trim();
        setPage(1);
        setAppliedKeyword(nextKeyword);
    };

    const handlePerPageChange = (nextPerPage) => {
        setPerPage(nextPerPage);
        setPage(1);
    };

    const handlePageChange = (nextPage) => {
        setPage(nextPage);
    };

    const tableColumns = [
        { key: "no", label: "No", align: "center", sortable: false },
        { key: "namaMapel", label: "Nama Mapel", sortable: true },
        { key: "tingkat", label: "Tingkat", align: "center", sortable: true },
        { key: "programKeahlian", label: "Program", align: "center", sortable: true },
        { key: "konsentrasiKeahlian", label: "Konsentrasi", align: "center", sortable: true },
        { key: "kategoriKejuruan", label: "Kategori Kejuruan", align: "center", sortable: true },
        { key: "jp", label: "JP", align: "center", sortable: true },
        { key: "totalJp", label: "Total JP", align: "center", sortable: true },
        { key: "fase", label: "Fase", align: "center", sortable: true },
        {
            key: "actions",
            label: "Aksi",
            align: "center",
            sortable: false,
            render: (_, row) => {
                const actions = [
                    { label: "Detail", onClick: () => openDetail(row.raw), color: "var(--brand-primary-500)" },
                    ...(canEdit ? [{ label: "Ubah", onClick: () => openEdit(row.raw), color: "var(--brand-secondary-500)" }] : []),
                    ...(canDelete ? [{ label: "Hapus", onClick: () => openDelete(row.raw), color: "var(--text-alert)" }] : []),
                ];

                return (
                    <div onClick={(event) => event.stopPropagation()}>
                        <ActionMenu actions={actions} />
                    </div>
                );
            },
        },
    ];

    if (loading) {
        return <div className="p-8 text-center text-muted">Memuat...</div>;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (!canView) {
        return <Navigate to="/403" replace />;
    }

    return (
        <div className="p-0">
            <DataTable
                title="Kelola Mata Pelajaran"
                columns={tableColumns}
                data={tableRows}
                loading={isLoading || isActionLoading}
                emptyText="Data mata pelajaran tidak tersedia."
                searchActions={
                    <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end">
                        <SearchInput
                            value={keyword}
                            onChange={setKeyword}
                            onSearch={handleSearch}
                            placeholder="Cari mapel, guru, ruang, kelas..."
                            className="w-auto"
                        />
                        
                        
                    </div>
                }
                headerActions={
                    <div className="d-flex flex-wrap align-items-center gap-2">
                        {canCreate ? (
                            <ButtonAdd
                                label="Tambah Mapel"
                                onClick={openCreate}
                            />
                        ) : null}
                        {canDuplicate ? (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => navigate("/kurikulum/mapel/duplikasi")}
                            >
                                <i className="bi bi-files me-1" />
                                Duplikasi
                            </Button>
                        ) : null}
                        <FormSelect
                            label={null}
                            value={selectedTahunAjaran}
                            onChange={(event) => {
                                setSelectedTahunAjaran(event.target.value);
                                setPage(1);
                            }}
                            options={[
                                { value: "", label: "Semua Tahun Ajaran" },
                                ...tahunAjaranOptions,
                            ]}
                            placeholder="Semua Tahun Ajaran"
                            wrapperClassName="mb-0"
                            className="form-select-sm"
                            style={{ minWidth: "190px" }}
                        />
                        <FormSelect
                            label={null}
                            value={selectedKurikulum}
                            onChange={(event) => {
                                setSelectedKurikulum(event.target.value);
                                setPage(1);
                            }}
                            options={[
                                { value: "", label: "Semua Kurikulum" },
                                ...kurikulumOptions,
                            ]}
                            placeholder="Semua Kurikulum"
                            wrapperClassName="mb-0"
                            className="form-select-sm"
                            style={{ minWidth: "190px" }}
                        />
                        <FormSelect
                            label={null}
                            value={kategoriFilter}
                            onChange={(event) => {
                                setKategoriFilter(event.target.value);
                                setPage(1);
                            }}
                            options={[
                                { value: "", label: "Semua Kategori" },
                                ...KATEGORI_KEJURUAN_OPTIONS,
                            ]}
                            placeholder="Semua Kategori"
                            wrapperClassName="mb-0"
                            className="form-select-sm"
                            style={{ minWidth: "180px" }}
                        />
                    </div>
                    
                }
                meta={meta}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePerPageChange}
            />

            {errorMessage ? (
                <div className="alert alert-danger mt-3 mb-0" role="alert">
                    {errorMessage}
                </div>
            ) : null}

            <Modal
                isOpen={showCreate}
                onClose={() => {
                    setShowCreate(false);
                    resetCreateForm();
                }}
                title="Tambah Mata Pelajaran"
                subtitle="Masukkan data mapel baru"
                size="lg"
                footer={(
                    <>
                        <Button type="button" variant="outline" onClick={() => {
                            setShowCreate(false);
                            resetCreateForm();
                        }}>
                            Batal
                        </Button>
                        <Button type="submit" form="mapel-create-form" disabled={isActionLoading}>
                            {isActionLoading ? "Menyimpan..." : "Simpan"}
                        </Button>
                    </>
                )}
            >
                <form id="mapel-create-form" onSubmit={handleCreate}>
                    <div className="row g-3">
                        <div className="col-md-6">
                            <FormSelect label="Tingkat" name="ID_TINGKAT" required value={createForm.ID_TINGKAT} onChange={(event) => handleFieldChange(setCreateForm, setCreateErrors, "ID_TINGKAT", event.target.value)} options={tingkatOptions} placeholder="Pilih Tingkat" error={createErrors.ID_TINGKAT} />
                        </div>
                        <div className="col-md-6">
                            <FormSelect label="Kurikulum" name="ID_KURIKULUM" required value={createForm.ID_KURIKULUM} onChange={(event) => handleFieldChange(setCreateForm, setCreateErrors, "ID_KURIKULUM", event.target.value)} options={kurikulumOptions} placeholder="Pilih Kurikulum" error={createErrors.ID_KURIKULUM} />
                        </div>
                        <div className="col-md-6">
                            <FormSelect label="Program Keahlian" name="ID_PROG_KEAHLIAN" required value={createForm.ID_PROG_KEAHLIAN} onChange={(event) => handleFieldChange(setCreateForm, setCreateErrors, "ID_PROG_KEAHLIAN", event.target.value)} options={programOptions} placeholder="Pilih Program" error={createErrors.ID_PROG_KEAHLIAN} />
                        </div>
                        <div className="col-md-6">
                            <FormSelect label="Konsentrasi Keahlian" name="ID_KONSENTRASI_KEAHLIAN" required value={createForm.ID_KONSENTRASI_KEAHLIAN} onChange={(event) => handleFieldChange(setCreateForm, setCreateErrors, "ID_KONSENTRASI_KEAHLIAN", event.target.value)} options={konsentrasiOptions} placeholder="Pilih Konsentrasi" error={createErrors.ID_KONSENTRASI_KEAHLIAN} />
                        </div>
                        <div className="col-md-6">
                            <FormSelect label="Kategori Kejuruan" name="KATEGORI_KEJURUAN" required value={createForm.KATEGORI_KEJURUAN} onChange={(event) => handleFieldChange(setCreateForm, setCreateErrors, "KATEGORI_KEJURUAN", event.target.value)} options={KATEGORI_KEJURUAN_OPTIONS} placeholder="Pilih Kategori" error={createErrors.KATEGORI_KEJURUAN} />
                        </div>
                        <div className="col-md-6">
                            <FormInput label="Nama Mata Pelajaran" name="NAMA_MAPEL" required value={createForm.NAMA_MAPEL} onChange={(event) => handleFieldChange(setCreateForm, setCreateErrors, "NAMA_MAPEL", event.target.value)} placeholder="Contoh: Matematika" error={createErrors.NAMA_MAPEL} />
                        </div>
                        <div className="col-md-4">
                            <FormInput label="JP" name="JP" type="number" required value={createForm.JP} onChange={(event) => handleFieldChange(setCreateForm, setCreateErrors, "JP", event.target.value)} placeholder="Contoh: 4" error={createErrors.JP} />
                        </div>
                        <div className="col-md-4">
                            <FormInput label="Total JP" name="TOTAL_JP" type="number" required value={createForm.TOTAL_JP} onChange={(event) => handleFieldChange(setCreateForm, setCreateErrors, "TOTAL_JP", event.target.value)} placeholder="Contoh: 8" error={createErrors.TOTAL_JP} />
                        </div>
                        <div className="col-md-4">
                            <FormSelect label="Fase" name="FASE" required value={createForm.FASE} onChange={(event) => handleFieldChange(setCreateForm, setCreateErrors, "FASE", event.target.value)} options={FASE_OPTIONS} placeholder="Pilih Fase" error={createErrors.FASE} />
                        </div>
                        <div className="col-12">
                            <FormSelect label="Tahun Ajaran" name="KODE_TA" required value={createForm.KODE_TA} onChange={(event) => handleFieldChange(setCreateForm, setCreateErrors, "KODE_TA", event.target.value)} options={tahunAjaranOptions} placeholder="Pilih Tahun Ajaran" error={createErrors.KODE_TA} />
                        </div>
                    </div>
                </form>
            </Modal>

            <Modal
                isOpen={showEdit}
                onClose={() => {
                    setShowEdit(false);
                    resetEditForm();
                }}
                title="Edit Mata Pelajaran"
                subtitle="Perbarui data mata pelajaran yang sudah ada"
                size="lg"
                footer={(
                    <>
                        <Button type="button" variant="outline" onClick={() => {
                            setShowEdit(false);
                            resetEditForm();
                        }}>
                            Batal
                        </Button>
                        <Button type="submit" form="mapel-edit-form" disabled={isActionLoading}>
                            {isActionLoading ? "Menyimpan..." : "Simpan Perubahan"}
                        </Button>
                    </>
                )}
            >
                <form id="mapel-edit-form" onSubmit={handleEdit}>
                    <div className="row g-3">
                        <div className="col-md-6">
                            <FormSelect label="Tingkat" name="ID_TINGKAT" required value={editForm.ID_TINGKAT} onChange={(event) => handleFieldChange(setEditForm, setEditErrors, "ID_TINGKAT", event.target.value)} options={tingkatOptions} placeholder="Pilih Tingkat" error={editErrors.ID_TINGKAT} />
                        </div>
                        <div className="col-md-6">
                            <FormSelect label="Kurikulum" name="ID_KURIKULUM" required value={editForm.ID_KURIKULUM} onChange={(event) => handleFieldChange(setEditForm, setEditErrors, "ID_KURIKULUM", event.target.value)} options={kurikulumOptions} placeholder="Pilih Kurikulum" error={editErrors.ID_KURIKULUM} />
                        </div>
                        <div className="col-md-6">
                            <FormSelect label="Program Keahlian" name="ID_PROG_KEAHLIAN" required value={editForm.ID_PROG_KEAHLIAN} onChange={(event) => handleFieldChange(setEditForm, setEditErrors, "ID_PROG_KEAHLIAN", event.target.value)} options={programOptions} placeholder="Pilih Program" error={editErrors.ID_PROG_KEAHLIAN} />
                        </div>
                        <div className="col-md-6">
                            <FormSelect label="Konsentrasi Keahlian" name="ID_KONSENTRASI_KEAHLIAN" required value={editForm.ID_KONSENTRASI_KEAHLIAN} onChange={(event) => handleFieldChange(setEditForm, setEditErrors, "ID_KONSENTRASI_KEAHLIAN", event.target.value)} options={konsentrasiOptions} placeholder="Pilih Konsentrasi" error={editErrors.ID_KONSENTRASI_KEAHLIAN} />
                        </div>
                        <div className="col-md-6">
                            <FormSelect label="Kategori Kejuruan" name="KATEGORI_KEJURUAN" required value={editForm.KATEGORI_KEJURUAN} onChange={(event) => handleFieldChange(setEditForm, setEditErrors, "KATEGORI_KEJURUAN", event.target.value)} options={KATEGORI_KEJURUAN_OPTIONS} placeholder="Pilih Kategori" error={editErrors.KATEGORI_KEJURUAN} />
                        </div>
                        <div className="col-md-6">
                            <FormInput label="Nama Mata Pelajaran" name="NAMA_MAPEL" required value={editForm.NAMA_MAPEL} onChange={(event) => handleFieldChange(setEditForm, setEditErrors, "NAMA_MAPEL", event.target.value)} placeholder="Contoh: Matematika" error={editErrors.NAMA_MAPEL} />
                        </div>
                        <div className="col-md-4">
                            <FormInput label="JP" name="JP" type="number" required value={editForm.JP} onChange={(event) => handleFieldChange(setEditForm, setEditErrors, "JP", event.target.value)} placeholder="Contoh: 4" error={editErrors.JP} />
                        </div>
                        <div className="col-md-4">
                            <FormInput label="Total JP" name="TOTAL_JP" type="number" required value={editForm.TOTAL_JP} onChange={(event) => handleFieldChange(setEditForm, setEditErrors, "TOTAL_JP", event.target.value)} placeholder="Contoh: 8" error={editErrors.TOTAL_JP} />
                        </div>
                        <div className="col-md-4">
                            <FormSelect label="Fase" name="FASE" required value={editForm.FASE} onChange={(event) => handleFieldChange(setEditForm, setEditErrors, "FASE", event.target.value)} options={FASE_OPTIONS} placeholder="Pilih Fase" error={editErrors.FASE} />
                        </div>
                        <div className="col-12">
                            <FormSelect label="Tahun Ajaran" name="KODE_TA" required value={editForm.KODE_TA} onChange={(event) => handleFieldChange(setEditForm, setEditErrors, "KODE_TA", event.target.value)} options={tahunAjaranOptions} placeholder="Pilih Tahun Ajaran" error={editErrors.KODE_TA} />
                        </div>
                    </div>
                </form>
            </Modal>

            <Modal
                isOpen={showDetail}
                onClose={() => {
                    setShowDetail(false);
                    setSelectedRow(null);
                }}
                title="Detail Mata Pelajaran"
                subtitle="Ringkasan data mata pelajaran"
                size="lg"
                footer={(
                    <>
                        {canDelete ? (
                            <Button type="button" variant="danger" onClick={async () => {
                                setShowDetail(false);
                                await handleDelete();
                            }}>
                                Hapus
                            </Button>
                        ) : null}
                        {canEdit ? (
                            <Button type="button" onClick={() => {
                                const row = selectedRow;
                                setShowDetail(false);
                                if (row) openEdit(row);
                            }}>
                                Ubah
                            </Button>
                        ) : null}
                        <Button type="button" variant="outline" onClick={() => {
                            setShowDetail(false);
                            setSelectedRow(null);
                        }}>
                            Tutup
                        </Button>
                    </>
                )}
            >
                <div className="row g-3">
                    <div className="col-lg-6">
                        <div className="border rounded-3 p-3 h-100">
                            <h6 className="mb-3">Informasi Dasar</h6>
                            <div className="d-grid gap-2">
                                <div>
                                    <div className="text-low-emphasis small">Nama Mata Pelajaran</div>
                                    <div className="fw-semibold">{pickValue(selectedRow, ["NAMA_MAPEL", "nama_mapel"], "-")}</div>
                                </div>
                                <div>
                                    <div className="text-low-emphasis small">Tingkat</div>
                                    <div className="fw-semibold">{findOptionLabel(tingkatOptions, pickValue(selectedRow, ["ID_TINGKAT", "id_tingkat"], selectedRow?.tingkat?.NAMA_TINGKATAN || "-"), "-")}</div>
                                </div>
                                <div>
                                    <div className="text-low-emphasis small">Kurikulum</div>
                                    <div className="fw-semibold">{findOptionLabel(kurikulumOptions, pickValue(selectedRow, ["ID_KURIKULUM", "id_kurikulum"], selectedRow?.kurikulum?.NAMA_KURIKULUM || "-"), "-")}</div>
                                </div>
                                <div>
                                    <div className="text-low-emphasis small">Program Keahlian</div>
                                    <div className="fw-semibold">{findOptionLabel(programOptions, pickValue(selectedRow, ["ID_PROG_KEAHLIAN", "id_prog_keahlian"], selectedRow?.programKeahlian?.NAMA_PROG_KEAHLIAN || "-"), "-")}</div>
                                </div>
                                <div>
                                    <div className="text-low-emphasis small">Konsentrasi Keahlian</div>
                                    <div className="fw-semibold">{findOptionLabel(konsentrasiOptions, pickValue(selectedRow, ["ID_KONSENTRASI_KEAHLIAN", "id_konsentrasi_keahlian"], selectedRow?.konsentrasiKeahlian?.NAMA_KONSENTRASI_KEAHLIAN || "-"), "-")}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="col-lg-6">
                        <div className="border rounded-3 p-3 h-100">
                            <h6 className="mb-3">Rincian Pengaturan</h6>
                            <div className="d-grid gap-2">
                                <div>
                                    <div className="text-low-emphasis small">Kategori Kejuruan</div>
                                    <div className="fw-semibold">{pickValue(selectedRow, ["KATEGORI_KEJURUAN", "kategori_kejuruan"], "-")}</div>
                                </div>
                                <div>
                                    <div className="text-low-emphasis small">JP</div>
                                    <div className="fw-semibold">{pickValue(selectedRow, ["JP", "jp"], "-")}</div>
                                </div>
                                <div>
                                    <div className="text-low-emphasis small">Total JP</div>
                                    <div className="fw-semibold">{pickValue(selectedRow, ["TOTAL_JP", "total_jp"], "-")}</div>
                                </div>
                                <div>
                                    <div className="text-low-emphasis small">Fase</div>
                                    <div className="fw-semibold">{pickValue(selectedRow, ["FASE", "fase"], "-")}</div>
                                </div>
                                <div>
                                    <div className="text-low-emphasis small">Tahun Ajaran</div>
                                    <div className="fw-semibold">{formatTahunAjaranLabel(selectedRow)}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </Modal>

            <Modal
                isOpen={showDelete}
                onClose={() => setShowDelete(false)}
                title="Konfirmasi Hapus"
                footer={(
                    <>
                        <Button type="button" variant="outline" onClick={() => setShowDelete(false)}>
                            Batal
                        </Button>
                        <Button type="button" variant="danger" onClick={handleDelete} disabled={isActionLoading}>
                            {isActionLoading ? "Menghapus..." : "Hapus"}
                        </Button>
                    </>
                )}
            >
                <p className="mb-0 text-start">
                    Apakah Anda yakin ingin menghapus mata pelajaran "{pickValue(selectedRow, ["NAMA_MAPEL", "nama_mapel"], "")}"?
                </p>
            </Modal>
        </div>
    );
}

export default MapelPage;
