import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Download, LoaderCircle, Plus } from "lucide-react";
import { showPerpustakaanAlert } from "../../../../utils/perpustakaan/sweetalert.js";

import ActionButton from "../../../../components/perpustakaan/ui/ActionButton.jsx";
import PemusnahanFormModal from "../../../../components/perpustakaan/pustakawan/pemusnahan/PemusnahanFormModal.jsx";
import PemusnahanTable from "../../../../components/perpustakaan/pustakawan/pemusnahan/PemusnahanTable.jsx";
import SearchInput from "../../../../components/perpustakaan/ui/SearchInput.jsx";
import {
    createPemusnahan,
    deletePemusnahan,
    downloadPemusnahanBeritaAcara,
    finishPemusnahan,
    getPemusnahan,
    getPemusnahanCandidatesHilang,
    getPemusnahanCandidatesRusak,
    updatePemusnahan,
} from "../../../../api/perpustakaan/pemusnahan-api.js";
import {
    buildPemusnahanPayload,
    buildUpdatePemusnahanPayload,
    formFromPemusnahanRow,
    getPemusnahanValidationMessage,
    initialPemusnahanForm,
    mapPemusnahanCandidate,
    mapPemusnahanRow,
    pemusnahanStatusOptions,
} from "../../../../utils/perpustakaan/pemusnahan/pemusnahan.js";

const today = () => new Date().toISOString().slice(0, 10);

const showPemusnahanConfirm = showPerpustakaanAlert;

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

const LoadingIcon = (props) => (
    <LoaderCircle {...props} className="animate-spin" />
);

function PemusnahanBuku() {
    const [filters, setFilters] = useState({
        search: "",
        status: "",
        tanggal: "",
    });
    const [searchInput, setSearchInput] = useState("");
    const [rows, setRows] = useState([]);
    const [candidates, setCandidates] = useState([]);
    const [selectedIds, setSelectedIds] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isDownloadingBeritaAcara, setIsDownloadingBeritaAcara] = useState(false);
    const [loadError, setLoadError] = useState("");

    const [formMode, setFormMode] = useState("create");
    const [form, setForm] = useState(initialPemusnahanForm);
    const [formError, setFormError] = useState("");
    const [selectedRow, setSelectedRow] = useState(null);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const fetchPemusnahan = useCallback(async () => {
        setIsLoading(true);
        setLoadError("");

        try {
            const data = await getPemusnahan({
                judul: filters.search,
                tanggal_awal: filters.tanggal,
                tanggal_akhir: filters.tanggal,
            });
            setRows(data.map(mapPemusnahanRow).sort((first, second) => {
                if (first.isDelete !== second.isDelete) {
                    return first.isDelete ? 1 : -1;
                }

                return String(second.tanggalPemusnahan || "").localeCompare(String(first.tanggalPemusnahan || ""));
            }));
            setSelectedIds([]);
        } catch (error) {
            console.error("Gagal mengambil data pemusnahan:", error);
            setLoadError(error.message || "Gagal mengambil data pemusnahan.");
            setRows([]);
            setSelectedIds([]);
        } finally {
            setIsLoading(false);
        }
    }, [filters.search, filters.tanggal]);

    const fetchCandidates = useCallback(async () => {
        try {
            const [rusakData, hilangData] = await Promise.all([
                getPemusnahanCandidatesRusak(),
                getPemusnahanCandidatesHilang(),
            ]);
            const merged = [...rusakData, ...hilangData]
                .map(mapPemusnahanCandidate)
                .filter((item) => item.idCpKoleksi);
            const unique = Array.from(new Map(merged.map((item) => [item.idCpKoleksi, item])).values());

            setCandidates(unique);
        } catch (error) {
            console.error("Gagal mengambil kandidat pemusnahan:", error);
            setCandidates([]);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchPemusnahan();
    }, [fetchPemusnahan]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchCandidates();
    }, [fetchCandidates]);

    const filteredRows = useMemo(() => {
        return rows.filter((row) => {
            if (filters.status && row.statusBuku !== filters.status) return false;

            return true;
        });
    }, [filters.status, rows]);

    const resetFormState = () => {
        setForm(initialPemusnahanForm);
        setFormError("");
        setSelectedRow(null);
        setFormMode("create");
    };

    const handleOpenCreate = () => {
        setFormMode("create");
        setSelectedRow(null);
        setForm({
            ...initialPemusnahanForm,
            tanggalPemusnahan: today(),
        });
        setFormError("");
        setIsFormOpen(true);
    };

    const handleOpenEdit = (row) => {
        setFormMode("edit");
        setSelectedRow(row);
        setForm(formFromPemusnahanRow(row));
        setFormError("");
        setIsFormOpen(true);
    };

    const handleCloseForm = () => {
        if (isSubmitting) return;

        setIsFormOpen(false);
        resetFormState();
    };

    const handleFormChange = (field, value) => {
        setFormError("");

        setForm((current) => {
            if (field !== "idCpKoleksi") {
                return {
                    ...current,
                    [field]: value,
                };
            }

            const candidate = candidates.find((item) => item.idCpKoleksi === value);

            return {
                ...current,
                idCpKoleksi: value,
                judulKoleksi: candidate?.title || "",
                jenisKoleksi: candidate?.jenisKoleksi || "",
                statusBuku: candidate?.statusBuku || "",
            };
        });
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        const message = getPemusnahanValidationMessage(form);

        if (message) {
            setFormError(message);
            return;
        }

        const isEdit = formMode === "edit";
        const result = await showPemusnahanConfirm({
            icon: "question",
            title: isEdit ? "Simpan perubahan pemusnahan?" : "Tambah data pemusnahan?",
            text: isEdit
                ? "Tanggal dan keterangan pemusnahan akan diperbarui."
                : "Data pemusnahan akan dicatat.",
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
                await updatePemusnahan(selectedRow.id, buildUpdatePemusnahanPayload(form));
            } else {
                await createPemusnahan(buildPemusnahanPayload(form));
            }

            setIsFormOpen(false);
            resetFormState();
            await fetchPemusnahan();
            await fetchCandidates();

            await showPerpustakaanAlert({
                icon: "success",
                title: "Berhasil",
                text: isEdit ? "Data pemusnahan berhasil diperbarui." : "Data pemusnahan berhasil ditambahkan.",
                confirmButtonColor: "#2563eb",
            });
        } catch (error) {
            setFormError(error.message || "Gagal menyimpan data pemusnahan.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (row) => {
        const result = await showPemusnahanConfirm({
            icon: "warning",
            title: "Hapus data pemusnahan?",
            text: `Data pemusnahan copy ${row.idCpKoleksi || "-"} akan dihapus.`,
            showCancelButton: true,
            confirmButtonText: "Ya, hapus",
            cancelButtonText: "Batal",
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#6b7280",
        });

        if (!result.isConfirmed) return;

        try {
            await deletePemusnahan(row.id);
            await fetchPemusnahan();
            await fetchCandidates();

            await showPerpustakaanAlert({
                icon: "success",
                title: "Berhasil",
                text: "Data pemusnahan berhasil dihapus.",
                confirmButtonColor: "#2563eb",
            });
        } catch (error) {
            await showPerpustakaanAlert({
                icon: "error",
                title: "Gagal",
                text: error.message || "Gagal menghapus data pemusnahan.",
                confirmButtonColor: "#dc2626",
            });
        }
    };

    const handleDownloadBeritaAcara = async () => {
        if (isDownloadingBeritaAcara) return;

        if (selectedIds.length === 0) {
            await showPerpustakaanAlert({
                icon: "warning",
                title: "Pilih data dulu",
                text: "Centang minimal satu data pemusnahan untuk download berita acara.",
                confirmButtonColor: "#2563eb",
            });
            return;
        }

        setIsDownloadingBeritaAcara(true);

        try {
            const { blob, filename } = await downloadPemusnahanBeritaAcara(selectedIds);
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);

            await Promise.all(selectedIds.map((id) => finishPemusnahan(id)));
            await fetchPemusnahan();
            await fetchCandidates();

            await showPerpustakaanAlert({
                icon: "success",
                title: "Berita acara diunduh",
                text: "Data yang dipilih sudah ditandai selesai.",
                confirmButtonColor: "#2563eb",
            });
        } catch (error) {
            await showPerpustakaanAlert({
                icon: "error",
                title: "Gagal download",
                text: error.message || "Gagal mengunduh berita acara pemusnahan.",
                confirmButtonColor: "#dc2626",
            });
        } finally {
            setIsDownloadingBeritaAcara(false);
        }
    };

    const handleTableAction = (action, row) => {
        if (action === "edit") handleOpenEdit(row);
        if (action === "delete") handleDelete(row);
    };

    const toggleRow = (id) => {
        const row = filteredRows.find((item) => item.id === id);

        if (row?.isDelete) return;

        setSelectedIds((current) => (
            current.includes(id)
                ? current.filter((item) => item !== id)
                : [...current, id]
        ));
    };

    const toggleAll = (checked) => {
        setSelectedIds(checked ? filteredRows.filter((row) => !row.isDelete).map((row) => row.id) : []);
    };

    return (
        <motion.main
            className="flex-1 p-0 font-roboto"
            initial="hidden"
            animate="visible"
            variants={pageVariants}
        >
            {loadError ? (
                <motion.div
                    className="mb-3 rounded border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-700"
                    variants={itemVariants}
                >
                    {loadError}
                </motion.div>
            ) : null}

            <motion.div variants={itemVariants}>
                <PemusnahanTable
                    data={filteredRows}
                    isLoading={isLoading}
                    selectedIds={selectedIds}
                    onToggleRow={toggleRow}
                    onToggleAll={toggleAll}
                    onAction={handleTableAction}
                    title="Data Pemusnahan Buku"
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
                                placeholder="Cari judul koleksi..."
                            />
                        </div>
                    )}
                    headerActions={(
                        <div className="flex w-full flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
                            <ActionButton
                                text="Tambah Pemusnahan"
                                icon={Plus}
                                color="blue"
                                onClick={handleOpenCreate}
                                className="!h-9 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!text-[13px] lg:!h-10 lg:!w-auto lg:min-w-[190px] lg:!px-4 lg:!text-[14px]"
                            />
                            <button
                                type="button"
                                onClick={handleDownloadBeritaAcara}
                                disabled={selectedIds.length === 0 || isDownloadingBeritaAcara}
                                className="inline-flex h-9 items-center justify-center gap-2 rounded bg-emerald-600 px-3 text-[12px] font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 sm:text-[13px] lg:h-10 lg:px-4 lg:text-[14px]"
                            >
                                {isDownloadingBeritaAcara ? (
                                    <LoadingIcon size={16} strokeWidth={2.2} />
                                ) : (
                                    <Download size={16} strokeWidth={2.2} />
                                )}
                                {isDownloadingBeritaAcara ? "Mengunduh..." : "Download Berita Acara"}
                            </button>
                        </div>

                        <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:flex lg:flex-nowrap lg:items-center lg:justify-end">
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
                                {pemusnahanStatusOptions.map((item) => (
                                    <option key={item.value} value={item.value}>{item.label}</option>
                                ))}
                            </select>
                            <input
                                type="date"
                                value={filters.tanggal}
                                onChange={(event) => setFilters((current) => ({
                                    ...current,
                                    tanggal: event.target.value,
                                }))}
                                className="h-9 w-full rounded border border-slate-300 bg-slate-50 px-3 font-roboto text-[13px] text-slate-900 outline-none transition focus:border-[#265F9C] focus:bg-white focus:ring-2 focus:ring-[#265F9C]/20 lg:w-[170px] lg:shrink-0"
                                aria-label="Tanggal pemusnahan"
                            />
                        </div>
                        </div>
                    )}
                />
            </motion.div>

            <PemusnahanFormModal
                isOpen={isFormOpen}
                mode={formMode}
                form={form}
                candidates={candidates}
                errorMessage={formError}
                isSubmitting={isSubmitting}
                onChange={handleFormChange}
                onClose={handleCloseForm}
                onSubmit={handleSubmit}
            />
        </motion.main>
    );
}

export default PemusnahanBuku;
