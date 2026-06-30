/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import Button from "../../components/ui/Button.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import {
    fetchMapelByTahunAjaran,
    searchMapel,
    storeAllMapelByTa,
} from "../../api/kurikulum/apiMapel.js";
import { fetchKurikulum } from "../../api/kurikulum/apiKurikulum.js";
import { fetchTahunAjaran, fetchTahunAjaranAktif } from "../../api/kurikulum/apiTahunAjaran.js";

const pickValue = (row, keys, fallback = "") => {
    for (const key of keys) {
        const value = row?.[key];
        if (value !== undefined && value !== null && value !== "") {
            return value;
        }
    }

    return fallback;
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

const pickActiveKurikulumId = (rows) => {
    const active = rows.find((item) => String(item?.STATUS_KURIKULUM || "").trim().toLowerCase() === "aktif");

    if (active?.ID_KURIKULUM !== undefined && active?.ID_KURIKULUM !== null) {
        return String(active.ID_KURIKULUM);
    }

    const latest = [...rows]
        .filter((item) => item?.ID_KURIKULUM !== undefined && item?.ID_KURIKULUM !== null)
        .sort((a, b) => Number(b.ID_KURIKULUM) - Number(a.ID_KURIKULUM))[0];

    return latest ? String(latest.ID_KURIKULUM) : "";
};

function DuplikasiMapelPage() {
    const { user, loading } = useAuth();
    const navigate = useNavigate();
    const alert = useAlert();

    const [sourceTahunAjaran, setSourceTahunAjaran] = useState("");
    const [targetTahunAjaran, setTargetTahunAjaran] = useState("");
    const [keyword, setKeyword] = useState("");
    const [appliedKeyword, setAppliedKeyword] = useState("");
    const [items, setItems] = useState([]);
    const [meta, setMeta] = useState(null);
    const [allFilteredIds, setAllFilteredIds] = useState([]);
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [selectedIds, setSelectedIds] = useState([]);
    const [tahunAjaranOptions, setTahunAjaranOptions] = useState([]);
    const [activeKurikulumId, setActiveKurikulumId] = useState("");
    const [activeKurikulumLabel, setActiveKurikulumLabel] = useState("");
    const [initialLoaded, setInitialLoaded] = useState(false);

    const userMenus = useMemo(
        () => (Array.isArray(user?.menus) ? user.menus.map((menu) => menu?.nama_menu).filter(Boolean) : []),
        [user],
    );

    const hasMenuAccess = useCallback(
        (...menuNames) => menuNames.some((menuName) => userMenus.includes(menuName)),
        [userMenus],
    );

    const canReadMapel = hasMenuAccess("mapel_read", "Lihat Mata Pelajaran");
    const canDuplicate = hasMenuAccess("mapel_duplicate", "Duplikasi Mapel");

    const loadMasters = useCallback(async () => {
        const [tahunAjaranRows, kurikulumRows] = await Promise.all([
            loadAllPages(fetchTahunAjaran, { page: 1, per_page: 100 }),
            loadAllPages(fetchKurikulum, { page: 1, per_page: 100 }),
        ]);

        let activeTaResponse = null;
        try {
            activeTaResponse = await fetchTahunAjaranAktif();
        } catch {
            activeTaResponse = null;
        }

        const activeTaId = String(activeTaResponse?.data?.KODE_TA || activeTaResponse?.data?.kode_ta || "");
        const nextSourceTa = activeTaId || pickLatestTahunAjaranId(tahunAjaranRows);
        const nextKurikulumId = pickActiveKurikulumId(kurikulumRows);
        const nextKurikulumLabel = kurikulumRows.find((item) => String(item?.ID_KURIKULUM) === String(nextKurikulumId))?.NAMA_KURIKULUM || "-";

        setTahunAjaranOptions(tahunAjaranRows.map((item) => ({
            value: String(item.KODE_TA || ""),
            label: `${item.TA || item.tahun_ajaran || item.KODE_TA}${item.SEMESTER || item.semester ? ` - ${item.SEMESTER || item.semester}` : ""}`,
        })).filter((item) => item.value));

        setActiveKurikulumId(nextKurikulumId);
        setActiveKurikulumLabel(nextKurikulumLabel);
        setSourceTahunAjaran(nextSourceTa);
        setTargetTahunAjaran("");
        setInitialLoaded(true);
    }, []);

    const loadMapel = useCallback(async (kodeTa, targetPage = 1, targetPerPage = 10, keywordFilter = "") => {
        if (!kodeTa || !activeKurikulumId) {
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
                KODE_TA: kodeTa,
                ID_KURIKULUM: activeKurikulumId,
            };

            const response = keywordFilter.trim()
                ? await searchMapel(keywordFilter.trim(), params)
                : await fetchMapelByTahunAjaran(params);

            setItems(Array.isArray(response?.data) ? response.data : []);
            setMeta(response?.meta || null);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal mengambil data mata pelajaran.";
            setItems([]);
            setMeta(null);
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsLoading(false);
        }
    }, [activeKurikulumId, alert]);

    const loadAllFilteredIds = useCallback(async (kodeTa, keywordFilter = "") => {
        if (!kodeTa || !activeKurikulumId) {
            setAllFilteredIds([]);
            return;
        }

        try {
            const params = {
                page: 1,
                per_page: 100,
                KODE_TA: kodeTa,
                ID_KURIKULUM: activeKurikulumId,
            };

            const rows = keywordFilter.trim()
                ? await loadAllPages((query) => searchMapel(keywordFilter.trim(), query), params)
                : await loadAllPages(fetchMapelByTahunAjaran, params);

            setAllFilteredIds(
                Array.isArray(rows)
                    ? rows
                        .map((row) => String(pickValue(row, ["KODE_MAPEL", "kode_mapel", "id"], "")))
                        .filter(Boolean)
                    : [],
            );
        } catch {
            setAllFilteredIds([]);
        }
    }, [activeKurikulumId]);

    useEffect(() => {
        if (!user || !canReadMapel) return;
        void loadMasters();
    }, [canReadMapel, loadMasters, user]);

    useEffect(() => {
        if (!initialLoaded || !sourceTahunAjaran) return;

        setSelectedIds([]);
        setPage(1);
    }, [initialLoaded, sourceTahunAjaran]);

    useEffect(() => {
        if (!initialLoaded || !sourceTahunAjaran) return;
        void loadMapel(sourceTahunAjaran, page, perPage, appliedKeyword);
    }, [appliedKeyword, initialLoaded, loadMapel, page, perPage, sourceTahunAjaran]);

    useEffect(() => {
        if (!initialLoaded || !sourceTahunAjaran) return;
        void loadAllFilteredIds(sourceTahunAjaran, appliedKeyword);
    }, [appliedKeyword, initialLoaded, loadAllFilteredIds, sourceTahunAjaran]);

    const tableRows = useMemo(() => items.map((row, index) => {
        const rowId = String(pickValue(row, ["KODE_MAPEL", "kode_mapel", "id"], `${sourceTahunAjaran}-${page}-${index}`));

        return {
            id: rowId,
            select: rowId,
            no: ((meta?.current_page || page) - 1) * (meta?.per_page || perPage) + index + 1,
            namaMapel: pickValue(row, ["NAMA_MAPEL", "nama_mapel"], "-"),
            tingkat: row?.tingkat?.NAMA_TINGKATAN || "-",
            programKeahlian: row?.programKeahlian?.NAMA_PROG_KEAHLIAN || "-",
            konsentrasiKeahlian: row?.konsentrasiKeahlian?.NAMA_KONSENTRASI_KEAHLIAN || "-",
            kategoriKejuruan: pickValue(row, ["KATEGORI_KEJURUAN", "kategori_kejuruan"], "-"),
            jp: pickValue(row, ["JP", "jp"], "-"),
            totalJp: pickValue(row, ["TOTAL_JP", "total_jp"], "-"),
            fase: pickValue(row, ["FASE", "fase"], "-"),
            raw: row,
        };
    }), [items, meta?.current_page, meta?.per_page, page, perPage, sourceTahunAjaran]);

    const selectedCount = selectedIds.length;
    const isAllSelected = allFilteredIds.length > 0 && allFilteredIds.every((id) => selectedIds.includes(id));
    const isSaveDisabled = isSaving || !selectedCount || !sourceTahunAjaran || !targetTahunAjaran || sourceTahunAjaran === targetTahunAjaran;

    const handleToggleAll = () => {
        if (allFilteredIds.length === 0) return;

        setSelectedIds((current) => {
            const hasAll = allFilteredIds.every((id) => current.includes(id));
            return hasAll ? current.filter((id) => !allFilteredIds.includes(id)) : Array.from(new Set([...current, ...allFilteredIds]));
        });
    };

    const handleToggleRow = (rowId) => {
        setSelectedIds((current) => (
            current.includes(rowId)
                ? current.filter((id) => id !== rowId)
                : [...current, rowId]
        ));
    };

    const handleSearch = () => {
        setPage(1);
        setSelectedIds([]);
        setAppliedKeyword(keyword.trim());
    };

    const handleDuplicate = async () => {
        if (!sourceTahunAjaran || !targetTahunAjaran) {
            alert.error("Tahun ajaran asal dan tujuan wajib dipilih.");
            return;
        }

        if (sourceTahunAjaran === targetTahunAjaran) {
            alert.error("Tahun ajaran tujuan harus berbeda dari tahun ajaran asal.");
            return;
        }

        if (selectedIds.length === 0) {
            alert.error("Pilih minimal satu mata pelajaran.");
            return;
        }

        const confirmed = await alert.confirm({
            title: "Konfirmasi Duplikasi",
            message: `Duplikasi ${selectedIds.length} mata pelajaran ke tahun ajaran tujuan?`,
            confirmText: "Ya, duplikasi",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        setIsSaving(true);
        setErrorMessage("");

        try {
            const response = await storeAllMapelByTa({
                KODE_TA_ASAL: sourceTahunAjaran,
                KODE_TA_TUJUAN: targetTahunAjaran,
                ID_KURIKULUM: activeKurikulumId,
                selected_ids: selectedIds,
            });

            const createdCount = response?.data?.created_count ?? 0;
            const skippedCount = response?.data?.skipped_count ?? 0;

            alert.success(`Duplikasi selesai. ${createdCount} data dibuat${skippedCount ? `, ${skippedCount} data dilewati karena sudah memiliki data yang sama.` : ""}.`);
            setSelectedIds([]);
            void loadMapel(sourceTahunAjaran, page, perPage, appliedKeyword);
            void loadAllFilteredIds(sourceTahunAjaran, appliedKeyword);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal menduplikasi data mata pelajaran.";
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsSaving(false);
        }
    };

    if (loading) {
        return <div className="p-8 text-center text-muted">Memuat...</div>;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (!canReadMapel || !canDuplicate) {
        return <Navigate to="/403" replace />;
    }

    const tableColumns = [
        {
            key: "select",
            label: (
                <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={handleToggleAll}
                    onClick={(event) => event.stopPropagation()}
                    aria-label="Checklist semua"
                />
            ),
            align: "center",
            sortable: false,
            render: (_, row) => (
                <input
                    type="checkbox"
                    checked={selectedIds.includes(row.id)}
                    onChange={() => handleToggleRow(row.id)}
                    onClick={(event) => event.stopPropagation()}
                    aria-label={`Checklist ${row.namaMapel}`}
                />
            ),
        },
        { key: "no", label: "No", align: "center", sortable: false },
        { key: "namaMapel", label: "Nama Mapel", sortable: true },
        { key: "tingkat", label: "Tingkat", align: "center", sortable: true },
        { key: "programKeahlian", label: "Program", align: "center", sortable: true },
        { key: "konsentrasiKeahlian", label: "Konsentrasi", align: "center", sortable: true },
        { key: "kategoriKejuruan", label: "Kategori Kejuruan", align: "center", sortable: true },
        { key: "jp", label: "JP", align: "center", sortable: true },
        { key: "totalJp", label: "Total JP", align: "center", sortable: true },
        { key: "fase", label: "Fase", align: "center", sortable: true },
    ];

    return (
        <div className="p-3">
            <div className="d-flex flex-wrap align-items-start justify-content-end gap-3 mb-3">
                <Button
                    type="button"
                    variant="primary"
                    onClick={handleDuplicate}
                    disabled={isSaveDisabled}
                >
                    {isSaving ? "Menyimpan..." : `Duplikasi Terpilih (${selectedCount})`}
                </Button>
                <Button
                    type="button"
                    variant="danger"
                    onClick={() => navigate("/kurikulum/mapel")}
                >
                    Batal
                </Button>
            </div>
            <div className="card shadow-sm border-0 mb-3">
                <div className="card-body p-4">
                    <div className="row g-3 align-items-end">
                        <div className="col-lg-4">
                            <FormSelect
                                label="Tahun Ajaran Asal"
                                value={sourceTahunAjaran}
                                onChange={(event) => setSourceTahunAjaran(event.target.value)}
                                options={[{ value: "", label: "Pilih Salah Satu" }, ...tahunAjaranOptions]}
                                placeholder="Pilih Salah Satu"
                            />
                        </div>
                        <div className="col-lg-4">
                            <FormSelect
                                label="Tahun Ajaran Tujuan"
                                value={targetTahunAjaran}
                                onChange={(event) => setTargetTahunAjaran(event.target.value)}
                                options={[{ value: "", label: "Pilih Salah Satu" }, ...tahunAjaranOptions]}
                                placeholder="Pilih Salah Satu"
                            />
                        </div>
                        <div className="col-lg-4">
                            <div className="border rounded-3 p-3 bg-light-subtle h-100">
                                <div className="small text-muted mb-1">Kurikulum aktif</div>
                                <div className="fw-semibold">{activeKurikulumLabel || "-"}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <DataTable
                title="Daftar Mata Pelajaran"
                columns={tableColumns}
                data={tableRows}
                loading={isLoading || isSaving}
                emptyText={sourceTahunAjaran ? "Data mata pelajaran tidak tersedia." : "Pilih tahun ajaran asal untuk memuat data."}
                searchActions={(
                    <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end">
                        <SearchInput
                            value={keyword}
                            onChange={setKeyword}
                            onSearch={handleSearch}
                            placeholder="Cari mapel..."
                            className="w-auto"
                        />
                    </div>
                )}
                meta={meta}
                onPageChange={(nextPage) => {
                    setPage(nextPage);
                }}
                onPageSizeChange={(nextPerPage) => {
                    setPerPage(nextPerPage);
                    setPage(1);
                }}
            />

            {errorMessage ? (
                <div className="alert alert-danger mt-3 mb-0" role="alert">
                    {errorMessage}
                </div>
            ) : null}
        </div>
    );
}

export default DuplikasiMapelPage;
