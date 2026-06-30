import { useCallback, useEffect, useMemo, useState } from "react";
import { motion as Motion } from "framer-motion";
import { Plus } from "lucide-react";
import { showPerpustakaanAlert } from "../../../../utils/perpustakaan/sweetalert.js";

import ActionButton from "../../../../components/perpustakaan/ui/ActionButton.jsx";
import LaporanCopyModal from "../../../../components/perpustakaan/pustakawan/laporan/LaporanCopyModal.jsx";
import LaporanDetailModal from "../../../../components/perpustakaan/pustakawan/laporan/LaporanDetailModal.jsx";
import LaporanFormModal from "../../../../components/perpustakaan/pustakawan/laporan/LaporanFormModal.jsx";
import LaporanTable from "../../../../components/perpustakaan/pustakawan/laporan/LaporanTable.jsx";
import SearchInput from "../../../../components/perpustakaan/ui/SearchInput.jsx";
import {
    createCopyLaporan,
    createLaporan,
    deleteCopyLaporan,
    deleteLaporan,
    getCopyLaporan,
    getDetailLaporan,
    getLaporan,
    getPklSiswaLaporanOptions,
    updateCopyLaporan,
    updateLaporan,
} from "../../../../api/perpustakaan/laporan-api.js";
import {
    buildLaporanPayload,
    buildUpdateLaporanPayload,
    getLaporanValidationMessage,
    initialCopyLaporanForm,
    initialLaporanForm,
    laporanStatusOptions,
    mapCopyLaporanRow,
    mapLaporanRow,
    mapPklOption,
} from "../../../../utils/perpustakaan/laporan/laporan.js";

const showLaporanConfirm = showPerpustakaanAlert;

const pageVariants = {
    hidden: { opacity: 0, y: 16 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.45, ease: "easeOut", staggerChildren: 0.08 },
    },
};

const itemVariants = {
    hidden: { opacity: 0, y: 18 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.42, ease: [0.16, 1, 0.3, 1] },
    },
};

function RepositoryLaporanPKL() {
    const [filters, setFilters] = useState({
        search: "",
        status: "",
    });
    const [searchInput, setSearchInput] = useState("");
    const [rows, setRows] = useState([]);
    const [pklOptions, setPklOptions] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [loadError, setLoadError] = useState("");

    const [formMode, setFormMode] = useState("create");
    const [form, setForm] = useState(initialLaporanForm);
    const [formError, setFormError] = useState("");
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [selectedRow, setSelectedRow] = useState(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [detailCopyList, setDetailCopyList] = useState([]);

    const [isCopyOpen, setIsCopyOpen] = useState(false);
    const [copyList, setCopyList] = useState([]);
    const [copyForm, setCopyForm] = useState(initialCopyLaporanForm);
    const [laporanStatusValue, setLaporanStatusValue] = useState("0");
    const [originalLaporanStatusValue, setOriginalLaporanStatusValue] = useState("0");
    const [copyStatusChanges, setCopyStatusChanges] = useState({});
    const [copyError, setCopyError] = useState("");
    const [isCopySubmitting, setIsCopySubmitting] = useState(false);

    const fetchLaporan = useCallback(async () => {
        setIsLoading(true);
        setLoadError("");

        try {
            const data = await getLaporan({ search: filters.search });
            setRows(data.map(mapLaporanRow));
        } catch (error) {
            console.error("Gagal mengambil data laporan PKL:", error);
            setLoadError(error.message || "Gagal mengambil data laporan PKL.");
            setRows([]);
        } finally {
            setIsLoading(false);
        }
    }, [filters.search]);

    const fetchPklOptions = useCallback(async () => {
        try {
            const data = await getPklSiswaLaporanOptions();
            setPklOptions(data.map(mapPklOption).filter((item) => item.value));
        } catch (error) {
            console.error("Gagal mengambil pilihan PKL siswa:", error);
            setPklOptions([]);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchLaporan();
    }, [fetchLaporan]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchPklOptions();
    }, [fetchPklOptions]);

    const filteredRows = useMemo(() => {
        return rows.filter((row) => {
            if (filters.status === "tersedia" && row.availableCopy < 1) return false;
            if (filters.status === "kosong" && row.availableCopy > 0) return false;

            return true;
        });
    }, [filters.status, rows]);

    const resetFormState = () => {
        setForm(initialLaporanForm);
        setFormError("");
        setSelectedRow(null);
        setFormMode("create");
    };

    const handleOpenCreate = () => {
        resetFormState();
        setIsFormOpen(true);
    };

    const handleCloseForm = () => {
        if (isSubmitting) return;

        setIsFormOpen(false);
        resetFormState();
    };

    const handleFormChange = (field, value) => {
        setFormError("");
        setForm((currentForm) => ({
            ...currentForm,
            [field]: field === "jumlahCopy"
                ? String(value ?? "").replace(/\D/g, "").slice(0, 3)
                : value,
            ...(field === "idPklSiswa"
                ? {
                    selectedPklStatus: pklOptions.find((item) => item.value === String(value))?.raw?.status_pkl_siswa || "",
                }
                : {}),
        }));
    };

    const handleSubmitLaporan = async (event) => {
        event.preventDefault();

        const message = getLaporanValidationMessage(form, formMode);

        if (message) {
            setFormError(message);
            return;
        }

        const isEdit = formMode === "edit";
        const result = await showLaporanConfirm({
            icon: "question",
            title: isEdit ? "Simpan perubahan laporan?" : "Tambah laporan PKL?",
            text: isEdit
                ? "Status koleksi laporan akan diperbarui."
                : "Laporan PKL akan ditambahkan ke repository.",
            showCancelButton: true,
            confirmButtonText: isEdit ? "Ya, simpan" : "Ya, tambah",
            cancelButtonText: "Batal",
            confirmButtonColor: "#2563eb",
            cancelButtonColor: "#6b7280",
        });

        if (!result.isConfirmed) return;

        setIsSubmitting(true);
        setFormError("");

        try {
            if (isEdit) {
                await updateLaporan(selectedRow.reportId, buildUpdateLaporanPayload(form));
            } else {
                await createLaporan(buildLaporanPayload(form));
            }

            setIsFormOpen(false);
            resetFormState();
            await fetchLaporan();
            await fetchPklOptions();

            await showPerpustakaanAlert({
                icon: "success",
                title: "Berhasil",
                text: isEdit ? "Laporan PKL berhasil diperbarui." : "Laporan PKL berhasil ditambahkan.",
                confirmButtonColor: "#2563eb",
            });
        } catch (error) {
            setFormError(error.message || "Gagal menyimpan laporan PKL.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const loadCopyList = async (row) => {
        const data = await getCopyLaporan(row.reportId);
        return data.map(mapCopyLaporanRow);
    };

    const openDetail = async (row) => {
        try {
            const detail = await getDetailLaporan(row.reportId);
            setSelectedRow(mapLaporanRow(detail));
        } catch {
            setSelectedRow(row);
        }

        try {
            setDetailCopyList(await loadCopyList(row));
        } catch (error) {
            console.error("Gagal mengambil copy laporan untuk detail:", error);
            setDetailCopyList([]);
        }

        setIsDetailOpen(true);
    };

    const openCopy = async (row) => {
        setSelectedRow(row);
        setCopyError("");
        setCopyForm(initialCopyLaporanForm);
        setLaporanStatusValue(row.isDelete ? "1" : "0");
        setOriginalLaporanStatusValue(row.isDelete ? "1" : "0");
        setCopyStatusChanges({});

        try {
            setCopyList(await loadCopyList(row));
        } catch (error) {
            setCopyList([]);
            setCopyError(error.message || "Gagal mengambil data copy laporan.");
        }

        setIsDetailOpen(false);
        setIsCopyOpen(true);
    };

    const handleCopyChange = (field, value) => {
        setCopyError("");
        setCopyForm((current) => ({
            ...current,
            [field]: value,
        }));
    };

    const handleCopyStatusChange = (item, statusBuku) => {
        if (statusBuku === item.statusBuku) return;

        setCopyError("");
        setCopyList((current) => current.map((copy) => (
            copy.idCpKoleksi === item.idCpKoleksi
                ? { ...copy, statusBuku }
                : copy
        )));
        setCopyStatusChanges((current) => {
            const existingChange = current[item.idCpKoleksi];
            const originalStatus = existingChange?.originalStatus || item.statusBuku;
            const next = { ...current };

            if (statusBuku === originalStatus) {
                delete next[item.idCpKoleksi];
            } else {
                next[item.idCpKoleksi] = {
                    originalStatus,
                    statusBuku,
                };
            }

            return next;
        });
    };

    const handleSaveCopyStatus = async () => {
        const changes = Object.entries(copyStatusChanges);
        const hasLaporanStatusChange = laporanStatusValue !== originalLaporanStatusValue;
        const jumlahCopy = Number(copyForm.jumlahCopy || 0);
        const hasNewCopy = Number.isInteger(jumlahCopy) && jumlahCopy > 0;

        if (!Number.isInteger(jumlahCopy) || jumlahCopy < 0) {
            setCopyError("Jumlah copy minimal 0.");
            return;
        }

        if (changes.length === 0 && !hasLaporanStatusChange && !hasNewCopy) return;

        const result = await showLaporanConfirm({
            icon: "question",
            title: "Simpan perubahan laporan?",
            text: hasNewCopy
                ? `${jumlahCopy} copy laporan akan ditambahkan, dan perubahan lain akan disimpan.`
                : "Perubahan laporan akan disimpan.",
            showCancelButton: true,
            confirmButtonText: "Ya, simpan",
            cancelButtonText: "Batal",
            confirmButtonColor: "#2563eb",
            cancelButtonColor: "#6b7280",
        });

        if (!result.isConfirmed) return;

        setCopyError("");
        setIsCopySubmitting(true);

        try {
            if (hasLaporanStatusChange) {
                await updateLaporan(selectedRow.reportId, {
                    IS_DELETE: laporanStatusValue === "1" ? 1 : 0,
                });
            }

            await Promise.all(changes.map(([idCpKoleksi, change]) => (
                updateCopyLaporan(idCpKoleksi, { STATUS_BUKU: change.statusBuku })
            )));

            if (hasNewCopy) {
                await createCopyLaporan(selectedRow.reportId, {
                    STATUS_BUKU: copyForm.statusBuku,
                    JUMLAH_COPY: jumlahCopy,
                });
            }

            setCopyList(await loadCopyList(selectedRow));
            await fetchLaporan();
            setCopyForm(initialCopyLaporanForm);
            setCopyStatusChanges({});
            setOriginalLaporanStatusValue(laporanStatusValue);
        } catch (error) {
            setCopyError(error.message || "Gagal memperbarui status laporan.");
        } finally {
            setIsCopySubmitting(false);
        }
    };

    const handleDeleteCopy = async (item) => {
        const result = await showLaporanConfirm({
            icon: "warning",
            title: "Hapus copy laporan?",
            text: `Copy ${item.idCpKoleksi} akan dihapus.`,
            showCancelButton: true,
            confirmButtonText: "Ya, hapus",
            cancelButtonText: "Batal",
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#6b7280",
        });

        if (!result.isConfirmed) return;

        try {
            await deleteCopyLaporan(item.idCpKoleksi);
            setCopyStatusChanges((current) => {
                const next = { ...current };
                delete next[item.idCpKoleksi];
                return next;
            });
            setCopyList(await loadCopyList(selectedRow));
            await fetchLaporan();
        } catch (error) {
            setCopyError(error.message || "Gagal menghapus copy laporan.");
        }
    };

    const handleDeleteLaporan = async (row) => {
        const result = await showLaporanConfirm({
            icon: "warning",
            title: "Hapus laporan PKL?",
            text: `Laporan ${row.title || row.reportId} akan dihapus permanen.`,
            showCancelButton: true,
            confirmButtonText: "Ya, hapus",
            cancelButtonText: "Batal",
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#6b7280",
        });

        if (!result.isConfirmed) return;

        try {
            await deleteLaporan(row.reportId);
            await fetchLaporan();
            await fetchPklOptions();

            await showPerpustakaanAlert({
                icon: "success",
                title: "Berhasil",
                text: "Laporan PKL berhasil dihapus.",
                confirmButtonColor: "#2563eb",
            });
        } catch (error) {
            await showPerpustakaanAlert({
                icon: "error",
                title: "Gagal",
                text: error.message || "Gagal menghapus laporan PKL.",
                confirmButtonColor: "#dc2626",
            });
        }
    };

    const openReportFile = async (row) => {
        if (!row?.reportUrl) {
            await showLaporanConfirm({
                icon: "info",
                title: "File belum tersedia",
                text: "Link laporan PKL belum tersedia pada data ini.",
                confirmButtonColor: "#2563eb",
            });
            return;
        }

        window.open(row.reportUrl, "_blank", "noopener,noreferrer");
    };

    const handleTableAction = (action, row) => {
        if (action === "detail") openDetail(row);
        if (action === "copy") openCopy(row);
        if (action === "delete") handleDeleteLaporan(row);
    };

    return (
        <Motion.main
            className="flex-1 p-0 font-roboto"
            initial="hidden"
            animate="visible"
            variants={pageVariants}
        >
            {loadError ? (
                <Motion.div
                    className="mb-3 rounded border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-700"
                    variants={itemVariants}
                >
                    {loadError}
                </Motion.div>
            ) : null}

            <Motion.div variants={itemVariants}>
                <LaporanTable
                    data={filteredRows}
                    isLoading={isLoading}
                    onAction={handleTableAction}
                    title="Repository Laporan PKL"
                    searchActions={(
                        <div className="w-full sm:w-64">
                            <SearchInput
                                value={searchInput}
                                onChange={(event) => {
                                    const value = event.target.value;
                                    setSearchInput(value);

                                    if (value === "") {
                                        setFilters((current) => ({ ...current, search: "" }));
                                    }
                                }}
                                onSearch={(value) => setFilters((current) => ({
                                    ...current,
                                    search: String(value ?? "").trim(),
                                }))}
                                placeholder="Cari judul / ID laporan / ID PKL..."
                            />
                        </div>
                    )}
                    headerActions={(
                        <div className="flex w-full flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <ActionButton
                            text="Tambah Laporan"
                            icon={Plus}
                            color="blue"
                            onClick={handleOpenCreate}
                            className="!h-9 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!text-[13px] lg:!h-10 lg:!w-auto lg:min-w-[170px] lg:!px-4 lg:!text-[14px]"
                        />

                        <select
                            value={filters.status}
                            onChange={(event) => setFilters((current) => ({
                                ...current,
                                status: event.target.value,
                            }))}
                            className="h-9 w-full rounded border border-slate-300 bg-slate-50 px-3 !pr-10 font-roboto text-[13px] text-slate-900 outline-none transition focus:border-[#265F9C] focus:bg-white focus:ring-2 focus:ring-[#265F9C]/20 lg:w-[170px] lg:shrink-0"
                            style={{
                                backgroundPosition: "right 0.75rem center",
                                backgroundSize: "16px 12px",
                                cursor: "pointer",
                            }}
                        >
                            {laporanStatusOptions.map((item) => (
                                <option key={item.value} value={item.value}>{item.label}</option>
                            ))}
                        </select>
                        </div>
                    )}
                />
            </Motion.div>

            <LaporanFormModal
                isOpen={isFormOpen}
                mode={formMode}
                form={form}
                pklOptions={pklOptions}
                errorMessage={formError}
                isSubmitting={isSubmitting}
                onChange={handleFormChange}
                onClose={handleCloseForm}
                onSubmit={handleSubmitLaporan}
            />

            <LaporanDetailModal
                isOpen={isDetailOpen}
                row={selectedRow}
                copyList={detailCopyList}
                onClose={() => {
                    setIsDetailOpen(false);
                    setDetailCopyList([]);
                }}
                onOpenFile={() => openReportFile(selectedRow)}
            />

            <LaporanCopyModal
                isOpen={isCopyOpen}
                laporan={selectedRow}
                copyList={copyList}
                form={copyForm}
                errorMessage={copyError}
                isSubmitting={isCopySubmitting}
                onChange={handleCopyChange}
                laporanStatusValue={laporanStatusValue}
                onLaporanStatusChange={setLaporanStatusValue}
                onClose={() => {
                    if (isCopySubmitting) return;

                    setIsCopyOpen(false);
                    setCopyForm(initialCopyLaporanForm);
                    setLaporanStatusValue("0");
                    setOriginalLaporanStatusValue("0");
                    setCopyStatusChanges({});
                    setCopyError("");
                }}
                onStatusChange={handleCopyStatusChange}
                onSaveStatus={handleSaveCopyStatus}
                hasStatusChanges={Object.keys(copyStatusChanges).length > 0 || laporanStatusValue !== originalLaporanStatusValue}
                onDeleteCopy={handleDeleteCopy}
            />
        </Motion.main>
    );
}

export default RepositoryLaporanPKL;
