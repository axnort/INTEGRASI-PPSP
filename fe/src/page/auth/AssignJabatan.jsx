import { useState, useEffect, useMemo, useCallback } from "react";
import { batchAttachJabatan, getKaryawan, unassignJabatan } from "../../api/karyawan-api.js";
import { getJabatan } from "../../api/jabatan-api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { Navigate } from "react-router";
import { useAlert } from "../../hooks/useAlert.js";

// Reusable Primitive UI Components
import Button from "../../components/ui/Button.jsx";
import { Card, CardHeader, CardTitle, CardBody, CardFooter } from "../../components/ui/Card.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import Badge from "../../components/ui/Badge.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";

const getPivotData = (karyawan, idJabatan) => {
    let pivot = {};
    if (karyawan.jabatan_roles && Array.isArray(karyawan.jabatan_roles)) {
        const matchedRole = karyawan.jabatan_roles.find(role => String(role.id_jabatan) === String(idJabatan));
        if (matchedRole) {
            pivot = matchedRole.pivot || matchedRole;
        }
    }
    if ((!pivot.no_sk_jabatan && !pivot.tgl_mulai_jabatan) && karyawan.jabatan && Array.isArray(karyawan.jabatan)) {
        const matchedJabatan = karyawan.jabatan.find(jab => String(jab.id_jabatan) === String(idJabatan));
        if (matchedJabatan) {
            pivot = matchedJabatan.pivot || matchedJabatan;
        }
    }
    if ((!pivot.no_sk_jabatan && !pivot.tgl_mulai_jabatan) && karyawan.pivot) {
        pivot = karyawan.pivot;
    }
    console.log("[getPivotData] Karyawan:", karyawan.nama_karyawan, "idJabatan:", idJabatan, "pivot:", pivot, "Full Karyawan:", karyawan);
    return pivot;
};

const hasJabatan = (karyawan, idJabatan) => {
    let result = false;
    if (karyawan.jabatan_roles && Array.isArray(karyawan.jabatan_roles)) {
        if (karyawan.jabatan_roles.some(role => String(role.id_jabatan) === String(idJabatan))) {
            result = true;
        }
    }
    if (!result && karyawan.jabatan && Array.isArray(karyawan.jabatan)) {
        if (karyawan.jabatan.some(jab => String(jab.id_jabatan) === String(idJabatan))) {
            result = true;
        }
    }
    if (!result && karyawan.pivot && String(karyawan.pivot.id_jabatan) === String(idJabatan)) {
        result = true;
    }
    console.log("[hasJabatan] Karyawan:", karyawan.nama_karyawan, "idJabatan:", idJabatan, "result:", result);
    return result;
};

const formatForInput = (val) => {
    if (!val) return "";
    return val.split(/[ T]/)[0];
};

function AssignJabatan() {
    const { user, loading } = useAuth();
    const alert = useAlert();

    const [jabatans, setJabatans] = useState([]);
    const [isLoadingJabatans, setIsLoadingJabatans] = useState(false);
    const [pageJabatan, setPageJabatan] = useState(1);
    const [perPageJabatan, setPerPageJabatan] = useState(10);
    const [filterJabatan, setFilterJabatan] = useState("");
    const [searchQueryJabatan, setSearchQueryJabatan] = useState("");
    const [metaJabatan, setMetaJabatan] = useState(null);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

    const [selectedJabatan, setSelectedJabatan] = useState(null);
    const [karyawans, setKaryawans] = useState([]);
    const [isLoadingKaryawans, setIsLoadingKaryawans] = useState(false);
    const [pageKaryawan, setPageKaryawan] = useState(1);
    const [perPageKaryawan, setPerPageKaryawan] = useState(10);
    const [filterKaryawan, setFilterKaryawan] = useState("");
    const [searchQueryKaryawan, setSearchQueryKaryawan] = useState("");
    const [statusKaryawan, setStatusKaryawan] = useState("Tetap");
    const [metaKaryawan, setMetaKaryawan] = useState(null);

    const [selectedKaryawanData, setSelectedKaryawanData] = useState({});
    const [initialAssignedNips, setInitialAssignedNips] = useState([]);
    const [unassignedNips, setUnassignedNips] = useState([]);

    const [validationErrors, setValidationErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const fetchJabatans = useCallback(async (targetPage = pageJabatan, targetPerPage = perPageJabatan, targetFilter = searchQueryJabatan) => {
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

            setJabatans(list.filter(item => item !== null && typeof item === "object"));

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
    }, [pageJabatan, perPageJabatan, searchQueryJabatan, alert]);

    const fetchKaryawans = useCallback(async () => {
        if (!selectedJabatan) return;
        const jabId = selectedJabatan.id_jabatan;
        const targetPage = pageKaryawan;
        const targetPerPage = perPageKaryawan;
        const targetFilter = searchQueryKaryawan;
        const targetStatus = statusKaryawan;

        setIsLoadingKaryawans(true);
        try {
            const res = await getKaryawan(targetPage, targetPerPage, targetFilter, targetStatus);
            let list = [];
            let metaData = null;

            if (res && res.data) {
                if (Array.isArray(res.data[0])) {
                    list = res.data[0];
                    metaData = res.data[1] || null;
                } else if (res.data.data && Array.isArray(res.data.data)) {
                    list = res.data.data;
                } else if (Array.isArray(res.data)) {
                    list = res.data;
                }
            } else if (Array.isArray(res)) {
                list = res;
            }

            const fetchedList = list.filter(item => item !== null && typeof item === "object");
            setKaryawans(fetchedList);

            // Pre-populate selectedKaryawanData for any employee in the fetched list who already has this jabatan
            const nipsToAddToInitial = [];
            setSelectedKaryawanData(prev => {
                const nextData = { ...prev };
                fetchedList.forEach(karyawan => {
                    const nip = karyawan.nip_karyawan;
                    if (!nip) return;

                    // Only pre-populate if not already in selectedKaryawanData
                    if (nextData[nip] === undefined) {
                        const isAssigned = hasJabatan(karyawan, jabId);
                        if (isAssigned) {
                            const pivot = getPivotData(karyawan, jabId);
                            nextData[nip] = {
                                tgl_mulai_jabatan: formatForInput(pivot.tgl_mulai_jabatan),
                                tgl_selesai_jabatan: pivot.tgl_selesai_jabatan === "9999-12-31" ? "" : formatForInput(pivot.tgl_selesai_jabatan),
                                no_sk_jabatan: pivot.no_sk_jabatan || "",
                                isChecked: true
                            };
                            nipsToAddToInitial.push(nip);
                        }
                    }
                });
                return nextData;
            });

            if (nipsToAddToInitial.length > 0) {
                setInitialAssignedNips(prev => {
                    const nextNips = [...prev];
                    nipsToAddToInitial.forEach(nip => {
                        if (!nextNips.includes(nip)) {
                            nextNips.push(nip);
                        }
                    });
                    return nextNips;
                });
            }

            let metaObj = null;
            if (metaData) {
                metaObj = metaData;
            } else if (res?.data?.meta) {
                metaObj = res.data.meta;
            } else if (res?.meta) {
                metaObj = res.meta;
            }

            if (metaObj) {
                setMetaKaryawan({
                    current_page: metaObj.currentPage || metaObj.current_page || targetPage,
                    per_page: metaObj.perPage || metaObj.per_page || targetPerPage,
                    last_page: metaObj.lastPage || metaObj.last_page || 1,
                    total: metaObj.total || 0
                });
            } else {
                setMetaKaryawan(null);
            }
        } catch {
            alert.error("Gagal memuat daftar karyawan.");
        } finally {
            setIsLoadingKaryawans(false);
        }
    }, [pageKaryawan, perPageKaryawan, searchQueryKaryawan, statusKaryawan, selectedJabatan, alert]);

    useEffect(() => {
        if (user && !selectedJabatan) {
            fetchJabatans();
        }
    }, [user, selectedJabatan, fetchJabatans]);

    useEffect(() => {
        if (user && selectedJabatan) {
            fetchKaryawans();
        }
    }, [user, selectedJabatan, fetchKaryawans]);

    const handleSort = (key, direction) => {
        setSortConfig({ key, direction });
    };

    const getSortValue = useCallback((item, key) => {
        const valueMap = {
            row_number: jabatans.indexOf(item),
            id_jabatan: item.id_jabatan,
            deskripsi_jabatan: item.deskripsi_jabatan,
            is_valid_jabatan: item.is_valid_jabatan ? 1 : 0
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
        const currentPage = metaJabatan?.current_page || pageJabatan;
        const rowsPerPage = metaJabatan?.per_page || perPageJabatan;
        return ((currentPage - 1) * rowsPerPage) + idx + 1;
    };

    const getVisiblePagesKaryawan = () => {
        if (!metaKaryawan) return [1];
        const maxVisible = 6;
        let start = Math.max(1, pageKaryawan - Math.floor(maxVisible / 2));
        let end = start + maxVisible - 1;

        if (end > metaKaryawan.last_page) {
            end = metaKaryawan.last_page;
            start = Math.max(1, end - maxVisible + 1);
        }

        const pages = [];
        for (let i = start; i <= end; i++) {
            pages.push(i);
        }
        return pages;
    };

    const handleSelectJabatan = async (item) => {
        setSelectedJabatan(item);
        setSelectedKaryawanData({});
        setValidationErrors({});
        setPageKaryawan(1);
        setFilterKaryawan("");
        setSearchQueryKaryawan("");
        window.scrollTo(0, 0);

        try {
            const res = await getKaryawan(null, null, "", "", item.id_jabatan);
            let list = [];
            if (res && res.data) {
                if (Array.isArray(res.data[0])) {
                    list = res.data[0];
                } else if (res.data.data && Array.isArray(res.data.data)) {
                    list = res.data.data;
                } else if (Array.isArray(res.data)) {
                    list = res.data;
                }
            } else if (Array.isArray(res)) {
                list = res;
            }

            const initialData = {};
            list.forEach(karyawan => {
                const pivot = getPivotData(karyawan, item.id_jabatan);
                initialData[karyawan.nip_karyawan] = {
                    tgl_mulai_jabatan: formatForInput(pivot.tgl_mulai_jabatan),
                    tgl_selesai_jabatan: pivot.tgl_selesai_jabatan === "9999-12-31" ? "" : formatForInput(pivot.tgl_selesai_jabatan),
                    no_sk_jabatan: pivot.no_sk_jabatan || "",
                    isChecked: true
                };
            });
            setSelectedKaryawanData(initialData);
            setInitialAssignedNips(Object.keys(initialData));
            setUnassignedNips([]);
        } catch (error) {
            console.error("Gagal memuat data karyawan untuk jabatan ini:", error);
        }
    };

    const handleBackToJabatan = () => {
        setSelectedJabatan(null);
        setSelectedKaryawanData({});
        setInitialAssignedNips([]);
        setUnassignedNips([]);
        setValidationErrors({});
    };

    const handleKaryawanToggle = (nip) => {
        setSelectedKaryawanData(prev => {
            const entry = prev[nip];
            const nextChecked = entry ? !entry.isChecked : true;

            if (initialAssignedNips.includes(nip)) {
                setUnassignedNips(unassigned => {
                    if (!nextChecked) {
                        if (!unassigned.includes(nip)) {
                            return [...unassigned, nip];
                        }
                    } else {
                        return unassigned.filter(n => n !== nip);
                    }
                    return unassigned;
                });
            }

            if (entry) {
                return {
                    ...prev,
                    [nip]: { ...entry, isChecked: nextChecked }
                };
            }

            const karyawan = karyawans.find(k => k.nip_karyawan === nip);
            const pivot = karyawan && selectedJabatan ? getPivotData(karyawan, selectedJabatan.id_jabatan) : null;

            return {
                ...prev,
                [nip]: {
                    tgl_mulai_jabatan: pivot ? formatForInput(pivot.tgl_mulai_jabatan) : "",
                    tgl_selesai_jabatan: pivot ? (pivot.tgl_selesai_jabatan === "9999-12-31" ? "" : formatForInput(pivot.tgl_selesai_jabatan)) : "",
                    no_sk_jabatan: pivot ? (pivot.no_sk_jabatan || "") : "",
                    isChecked: nextChecked
                }
            };
        });
    };

    const handleSelectVisibleKaryawan = () => {
        const visibleNips = karyawans.map(karyawan => karyawan.nip_karyawan).filter(Boolean);
        const allSelected = visibleNips.length > 0 && visibleNips.every(nip => selectedKaryawanData[nip]?.isChecked);

        if (allSelected) {
            setSelectedKaryawanData(prev => {
                const newData = { ...prev };
                visibleNips.forEach(nip => {
                    if (newData[nip]) {
                        newData[nip] = { ...newData[nip], isChecked: false };
                    }
                });
                return newData;
            });
            setUnassignedNips(prev => {
                const newUnassigned = [...prev];
                visibleNips.forEach(nip => {
                    if (initialAssignedNips.includes(nip) && !newUnassigned.includes(nip)) {
                        newUnassigned.push(nip);
                    }
                });
                return newUnassigned;
            });
        } else {
            setSelectedKaryawanData(prev => {
                const newData = { ...prev };
                visibleNips.forEach(nip => {
                    if (newData[nip]) {
                        newData[nip] = { ...newData[nip], isChecked: true };
                    } else {
                        const karyawan = karyawans.find(k => k.nip_karyawan === nip);
                        const pivot = karyawan && selectedJabatan ? getPivotData(karyawan, selectedJabatan.id_jabatan) : null;
                        newData[nip] = {
                            tgl_mulai_jabatan: pivot ? formatForInput(pivot.tgl_mulai_jabatan) : "",
                            tgl_selesai_jabatan: pivot ? (pivot.tgl_selesai_jabatan === "9999-12-31" ? "" : formatForInput(pivot.tgl_selesai_jabatan)) : "",
                            no_sk_jabatan: pivot ? (pivot.no_sk_jabatan || "") : "",
                            isChecked: true
                        };
                    }
                });
                return newData;
            });
            setUnassignedNips(prev => prev.filter(nip => !visibleNips.includes(nip)));
        }
    };

    const handleKaryawanFieldChange = (nip, field, value) => {
        setSelectedKaryawanData(prev => ({
            ...prev,
            [nip]: {
                ...prev[nip],
                [field]: value
            }
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const confirmed = await alert.confirm({
            title: "Simpan Penugasan Jabatan",
            message: `Apakah Anda yakin ingin menyimpan perubahan penugasan jabatan "${selectedJabatan.deskripsi_jabatan}" untuk karyawan yang dipilih?`,
            confirmText: "Ya, simpan",
            cancelText: "Batal",
            confirmClassName: "btn-primary",
        });
        if (!confirmed) return;

        setIsSubmitting(true);
        setValidationErrors({});

        const dataKaryawan = Object.keys(selectedKaryawanData)
            .filter(nip => selectedKaryawanData[nip]?.isChecked)
            .map(nip => ({
                nip_karyawan: nip,
                tgl_mulai_jabatan: selectedKaryawanData[nip].tgl_mulai_jabatan,
                tgl_selesai_jabatan: selectedKaryawanData[nip].tgl_selesai_jabatan || null,
                no_sk_jabatan: selectedKaryawanData[nip].no_sk_jabatan
            }));

        const payload = {
            id_jabatan: selectedJabatan.id_jabatan,
            data_karyawan: dataKaryawan
        };

        try {
            if (unassignedNips.length > 0) {
                await Promise.all(
                    unassignedNips.map(nip =>
                        unassignJabatan({
                            nip_karyawan: nip,
                            id_jabatan: [selectedJabatan.id_jabatan]
                        })
                    )
                );
            }

            await batchAttachJabatan(payload);
            const message = `Jabatan "${selectedJabatan.deskripsi_jabatan}" berhasil di-assign ke ${dataKaryawan.length} karyawan.`;
            alert.success(message);
            setTimeout(() => {
                handleBackToJabatan();
            }, 1500);
        } catch (error) {
            if (error.data && error.data.errors) {
                setValidationErrors(error.data.errors);
            }
            const message = error.message || "Terjadi kesalahan sistem saat menyimpan jabatan.";
            alert.error(message);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) return <div>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    const selectedCount = Object.values(selectedKaryawanData).filter(item => item.isChecked).length;
    const visibleNips = karyawans.map(karyawan => karyawan.nip_karyawan).filter(Boolean);
    const allVisibleSelected = visibleNips.length > 0 && visibleNips.every(nip => selectedKaryawanData[nip]?.isChecked);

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
            key: "is_valid_jabatan",
            label: "Status",
            sortable: true,
            render: (val) => (
                <Badge variant={val ? "success" : "danger"}>
                    {val ? "AKTIF" : "TIDAK AKTIF"}
                </Badge>
            )
        },
        {
            key: "actions",
            label: "Aksi",
            sortable: false,
            align: "center",
            render: (_, item) => (
                <Button
                    onClick={() => handleSelectJabatan(item)}
                    disabled={!item.is_valid_jabatan}
                    size="sm"
                >
                    Assign
                </Button>
            )
        }
    ];

    console.log("[AssignJabatan render] selectedJabatan:", selectedJabatan);
    console.log("[AssignJabatan render] selectedKaryawanData:", selectedKaryawanData);

    return (
        <div style={{ padding: "0" }}>
            {!selectedJabatan ? (
                <DataTable
                    columns={columns}
                    data={sortedJabatans}
                    loading={isLoadingJabatans}
                    emptyText="Tidak ada data jabatan ditemukan."
                    title="Kelola Assign Jabatan"
                    searchActions={
                        <SearchInput
                            placeholder="Cari jabatan..."
                            value={filterJabatan}
                            onChange={(val) => {
                                setFilterJabatan(val);
                                if (val === "") {
                                    setPageJabatan(1);
                                    setSearchQueryJabatan("");
                                }
                            }}
                            onSearch={() => {
                                setPageJabatan(1);
                                setSearchQueryJabatan(filterJabatan);
                            }}
                        />
                    }
                    meta={metaJabatan}
                    onPageChange={(newPage) => setPageJabatan(newPage)}
                    onPageSizeChange={(newSize) => { setPerPageJabatan(newSize); setPageJabatan(1); }}
                    onSort={handleSort}
                    sort={{ key: sortConfig.key, dir: sortConfig.direction }}
                />
            ) : (
                <form id="assignJabatanForm" onSubmit={handleSubmit}>
                    <Card>
                        <CardHeader>
                            <div style={{ minWidth: 0 }}>
                                <CardTitle>Assign Karyawan - {selectedJabatan.deskripsi_jabatan}</CardTitle>
                                <p className="text-body-small text-low-em" style={{ margin: "4px 0 0" }}>
                                    {selectedCount} karyawan dipilih untuk jabatan ini.
                                </p>
                            </div>
                            <Button type="button" variant="outline" onClick={handleBackToJabatan}>
                                Kembali
                            </Button>
                        </CardHeader>

                        <div className="adminlte-toolbar">
                            <div className="adminlte-toolbar-filters d-flex flex-wrap align-items-center gap-3">
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={async () => {
                                        const actionText = allVisibleSelected
                                            ? "Batal Pilih Tampil"
                                            : "Pilih Semua Tampil";

                                        const confirmed = await alert.confirm({
                                            title: actionText,
                                            message: `Apakah Anda yakin ingin ${actionText}?`,
                                            confirmText: `Ya, ${actionText}`,
                                            cancelText: "Batal",
                                            confirmClassName: "btn-primary",
                                        });

                                        if (!confirmed) return;

                                        handleSelectVisibleKaryawan();
                                    }}
                                    disabled={karyawans.length === 0}
                                >
                                    {allVisibleSelected
                                        ? "Batal Pilih Tampil"
                                        : "Pilih Semua Tampil"}
                                </Button>
                                <div className="d-flex align-items-center gap-2">
                                    <span className="text-muted small fw-medium" style={{ whiteSpace: "nowrap" }}>Status:</span>
                                    <FormSelect
                                        value={statusKaryawan}
                                        onChange={(e) => { setStatusKaryawan(e.target.value); setPageKaryawan(1); }}
                                        options={[
                                            { value: "Tetap", label: "Tetap" },
                                            { value: "Kontrak", label: "Kontrak" },
                                            { value: "", label: "Semua Status" }
                                        ]}
                                        placeholder={null}
                                        wrapperClassName="mb-0"
                                        className="form-select-sm"
                                        style={{ width: "130px" }}
                                    />
                                </div>
                            </div>
                            <div className="adminlte-toolbar-actions d-flex gap-2">
                                <SearchInput
                                    placeholder="Cari karyawan..."
                                    value={filterKaryawan}
                                    onChange={(val) => {
                                        setFilterKaryawan(val);
                                        if (val === "") {
                                            setPageKaryawan(1);
                                            setSearchQueryKaryawan("");
                                        }
                                    }}
                                    onSearch={() => {
                                        setPageKaryawan(1);
                                        setSearchQueryKaryawan(filterKaryawan);
                                    }}
                                />
                            </div>
                        </div>

                        <CardBody style={{ padding: "16px" }}>
                            {isLoadingKaryawans ? (
                                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                                    {Array.from({ length: 4 }).map((_, idx) => (
                                        <div key={`karyawan-skeleton-${idx}`} className="card" style={{ padding: "16px", marginBottom: 0 }}>
                                            <span className="adminlte-skeleton" style={{ width: "220px" }} />
                                            <div style={{ marginTop: "12px" }}>
                                                <span className="adminlte-skeleton" style={{ width: "70%" }} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : karyawans.length === 0 ? (
                                <div style={{ padding: "32px", textAlign: "center", color: "var(--text-low-emphasis)" }}>
                                    Tidak ada data karyawan ditemukan.
                                </div>
                            ) : (
                                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                                    {karyawans.map((karyawan, index) => {
                                        const isChecked = !!selectedKaryawanData[karyawan.nip_karyawan]?.isChecked;
                                        const checkedNips = Object.keys(selectedKaryawanData).filter(nip => selectedKaryawanData[nip]?.isChecked);
                                        const selectedIndex = checkedNips.indexOf(karyawan.nip_karyawan);

                                        return (
                                            <section key={karyawan.nip_karyawan || `karyawan-${index}`} className="card shadow-sm" style={{ padding: "14px", marginBottom: 0, border: "1px solid #d8dee6", backgroundColor: isChecked ? "#F3F7FB" : "#FFFFFF", borderRadius: "8px" }}>
                                                <label style={{ display: "flex", alignItems: "flex-start", gap: "10px", cursor: "pointer", margin: 0 }}>
                                                    <input
                                                        type="checkbox"
                                                        checked={isChecked}
                                                        onChange={() => handleKaryawanToggle(karyawan.nip_karyawan)}
                                                        style={{ marginTop: "4px", width: "16px", height: "16px", accentColor: "var(--brand-primary-500)", cursor: "pointer" }}
                                                    />
                                                    <span style={{ minWidth: 0 }}>
                                                        <span style={{ display: "block", fontWeight: 700, color: "var(--text-high-emphasis)", overflowWrap: "anywhere" }}>{karyawan.nama_karyawan}</span>
                                                        <span className="text-caption" style={{ color: "var(--text-low-emphasis)", overflowWrap: "anywhere" }}>
                                                            NIP: {karyawan.nip_karyawan} | Status: {karyawan.status_kepegawaian || "-"}
                                                        </span>
                                                    </span>
                                                </label>

                                                {isChecked && (
                                                    <div style={{ marginTop: "12px", marginLeft: "26px", padding: "14px", backgroundColor: "#FFFFFF", borderRadius: "8px", border: "1px solid #E5E7EB" }}>
                                                        <div className="grid-responsive" style={{ gap: "15px" }}>
                                                            <FormInput
                                                                label="No SK Jabatan"
                                                                required
                                                                placeholder="Format No SK"
                                                                value={selectedKaryawanData[karyawan.nip_karyawan]?.no_sk_jabatan || ""}
                                                                onChange={(e) => handleKaryawanFieldChange(karyawan.nip_karyawan, "no_sk_jabatan", e.target.value)}
                                                                error={validationErrors[`data_karyawan.${selectedIndex}.no_sk_jabatan`]?.[0]}
                                                            />
                                                            <FormInput
                                                                label="Tanggal Mulai"
                                                                required
                                                                type="date"
                                                                value={selectedKaryawanData[karyawan.nip_karyawan]?.tgl_mulai_jabatan || ""}
                                                                onChange={(e) => handleKaryawanFieldChange(karyawan.nip_karyawan, "tgl_mulai_jabatan", e.target.value)}
                                                                error={validationErrors[`data_karyawan.${selectedIndex}.tgl_mulai_jabatan`]?.[0]}
                                                            />
                                                            <FormInput
                                                                label="Tanggal Selesai (Opsional)"
                                                                type="date"
                                                                value={selectedKaryawanData[karyawan.nip_karyawan]?.tgl_selesai_jabatan || ""}
                                                                onChange={(e) => handleKaryawanFieldChange(karyawan.nip_karyawan, "tgl_selesai_jabatan", e.target.value)}
                                                                error={validationErrors[`data_karyawan.${selectedIndex}.tgl_selesai_jabatan`]?.[0]}
                                                            />
                                                        </div>
                                                    </div>
                                                )}
                                            </section>
                                        );
                                    })}
                                </div>
                            )}

                            {validationErrors.data_karyawan && (
                                <div className="text-caption text-danger mt-2">
                                    {validationErrors.data_karyawan[0]}
                                </div>
                            )}
                            {validationErrors.id_jabatan && (
                                <div className="text-caption text-danger mt-2">
                                    {validationErrors.id_jabatan[0]}
                                </div>
                            )}
                        </CardBody>

                        <CardFooter className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                            <div className="adminlte-pagination-info text-body-small">
                                {metaKaryawan ? (
                                    <span>Menampilkan {(pageKaryawan - 1) * perPageKaryawan + 1} sampai {Math.min(pageKaryawan * perPageKaryawan, metaKaryawan.total)} dari {metaKaryawan.total} karyawan</span>
                                ) : (
                                    <span>{selectedCount} karyawan dipilih</span>
                                )}
                            </div>
                            <div className="d-flex align-items-center gap-3 ms-auto">
                                <div className="d-flex align-items-center gap-2">
                                    <span className="text-muted small fw-medium">Per halaman</span>
                                    <FormSelect
                                        value={perPageKaryawan}
                                        onChange={(e) => { setPerPageKaryawan(Number(e.target.value)); setPageKaryawan(1); }}
                                        options={[
                                            { value: 5, label: '5' },
                                            { value: 10, label: '10' },
                                            { value: 25, label: '25' },
                                            { value: 50, label: '50' }
                                        ]}
                                        placeholder={null}
                                        wrapperClassName=""
                                        className="form-select-sm"
                                        style={{ width: '70px', cursor: 'pointer' }}
                                    />
                                </div>
                                <ul className="pagination pagination-sm m-0">
                                    <li className={`page-item ${pageKaryawan === 1 ? 'disabled' : ''}`}>
                                        <button
                                            type="button"
                                            className="page-link border-0 text-secondary bg-transparent"
                                            onClick={() => setPageKaryawan(prev => Math.max(1, prev - 1))}
                                            disabled={pageKaryawan === 1}
                                            aria-label="Sebelumnya"
                                            style={{ boxShadow: 'none' }}
                                        >
                                            <i className="bi bi-chevron-left"></i>
                                        </button>
                                    </li>
                                    {getVisiblePagesKaryawan().map((page) => (
                                        <li
                                            key={page}
                                            className={`page-item ${pageKaryawan === page ? 'active' : ''}`}
                                        >
                                            <button
                                                type="button"
                                                className={`page-link border-0 ${pageKaryawan === page ? 'bg-primary text-white shadow-sm' : 'text-dark bg-transparent'}`}
                                                style={{ borderRadius: '8px', margin: '0 2px', fontWeight: pageKaryawan === page ? 'bold' : 'normal' }}
                                                onClick={() => setPageKaryawan(page)}
                                            >
                                                {page}
                                            </button>
                                        </li>
                                    ))}
                                    <li className={`page-item ${metaKaryawan && pageKaryawan === metaKaryawan.last_page ? 'disabled' : ''}`}>
                                        <button
                                            type="button"
                                            className="page-link border-0 text-secondary bg-transparent"
                                            onClick={() => setPageKaryawan(prev => metaKaryawan ? Math.min(metaKaryawan.last_page, prev + 1) : prev + 1)}
                                            disabled={metaKaryawan && pageKaryawan === metaKaryawan.last_page}
                                            aria-label="Selanjutnya"
                                            style={{ boxShadow: 'none' }}
                                        >
                                            <i className="bi bi-chevron-right"></i>
                                        </button>
                                    </li>
                                </ul>
                            </div>
                        </CardFooter>

                        <CardFooter style={{ borderTop: "1px solid #f1f5f9" }}>
                            <div className="d-flex justify-content-end w-100 gap-2">
                                <Button type="button" variant="outline" onClick={handleBackToJabatan}>Batal</Button>
                                <Button
                                    type="submit"
                                    disabled={isSubmitting}
                                >
                                    {isSubmitting ? "Menyimpan..." : "Simpan dan Assign Karyawan"}
                                </Button>
                            </div>
                        </CardFooter>
                    </Card>
                </form>
            )}
        </div>
    );
}

export default AssignJabatan;
