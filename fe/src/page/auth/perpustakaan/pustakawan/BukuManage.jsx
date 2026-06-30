import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Barcode, Download, FileSpreadsheet, LoaderCircle, Plus } from "lucide-react";
import { showPerpustakaanAlert } from "../../../../utils/perpustakaan/sweetalert.js";

import ActionButton from "../../../../components/perpustakaan/ui/ActionButton.jsx";
import BukuBarcodeModal, {
    initialBukuBarcodeForm,
} from "../../../../components/perpustakaan/pustakawan/buku/BukuBarcodeModal.jsx";
import BukuCopyModal from "../../../../components/perpustakaan/pustakawan/buku/BukuCopyModal.jsx";
import BukuDetailModal from "../../../../components/perpustakaan/pustakawan/buku/BukuDetailModal.jsx";
import BukuExportModal, {
    initialBukuExportForm,
} from "../../../../components/perpustakaan/pustakawan/buku/BukuExportModal.jsx";
import BukuFormModal from "../../../../components/perpustakaan/pustakawan/buku/BukuFormModal.jsx";
import BukuImportModal from "../../../../components/perpustakaan/pustakawan/buku/BukuImportModal.jsx";
import BukuTable from "../../../../components/perpustakaan/pustakawan/buku/BukuTable.jsx";
import SearchInput from "../../../../components/perpustakaan/ui/SearchInput.jsx";
import { getKategoriBuku } from "../../../../api/perpustakaan/kategori-api.js";
import {
    createBuku,
    createCopyBuku,
    deleteBuku,
    deleteCopyBuku,
    downloadBarcodeBukuPdf,
    downloadBlob,
    downloadInventarisasiBukuPdf,
    downloadTemplateImportBukuExcel,
    exportBukuExcel,
    exportBukuPdf,
    getBuku,
    getCopyBuku,
    getDetailBuku,
    importBukuExcel,
    updateBuku,
    updateCopyBuku,
} from "../../../../api/perpustakaan/buku-api.js";
import {
    buildBukuPayload,
    formFromBukuRow,
    getBukuValidationMessage,
    initialBukuForm,
    mapBukuRow,
    mapCopyRow,
    mapKategoriOption,
} from "../../../../utils/perpustakaan/buku/buku.js";

const initialCopyForm = {
    statusBuku: "Tersedia",
    jumlahCopy: "1",
};

const showBukuConfirm = showPerpustakaanAlert;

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

const importFieldLabels = {
    noinduk: "No. Induk",
    nokode: "No. Kode",
    nokategoribuku: "Nomor kategori buku",
    isbn: "ISBN",
    judulbuku: "Judul buku",
    juduljudulasli: "Judul buku",
    judulkoleksi: "Judul buku",
    pengarang: "Pengarang",
    penerbit: "Penerbit",
    tahun: "Tahun terbit",
    tanggalditerima: "Tanggal diterima",
    tglmasukkoleksi: "Tanggal masuk koleksi",
    jumlaheksemplar: "Jumlah eksemplar",
    jumlahhalaman: "Jumlah halaman",
    jumlahhalamanromawiangka: "Jumlah halaman",
    tinggiukurancm: "Tinggi/ukuran buku",
    ukuranbuku: "Ukuran buku",
    bibliografi: "Bibliografi",
    indeksawalakhir: "Indeks awal/akhir",
    keteranganbuku: "Keterangan buku",
    keterangan: "Keterangan",
    norak: "No. rak buku",
    norakbuku: "Nomor rak buku",
};

const normalizeImportFieldKey = (value = "") =>
    String(value)
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");

const formatImportValidationLine = (value) => {
    const rawMessage = String(value || "").trim();
    const rowMatch = rawMessage.match(/^Baris\s+(\d+)\s*:\s*(.*)$/i);
    const rowPrefix = rowMatch ? `Baris ${rowMatch[1]}: ` : "";
    const message = rowMatch ? rowMatch[2].trim() : rawMessage;
    const requiredMatch = message.match(/^The\s+(.+?)\s+field\s+is\s+required\.?$/i);
    const dateMatch = message.match(/^The\s+(.+?)\s+field\s+must\s+be\s+a\s+valid\s+date\.?$/i);
    const digitsMatch = message.match(/^The\s+(.+?)\s+field\s+must\s+be\s+(\d+)\s+digits\.?$/i);
    const integerMatch = message.match(/^The\s+(.+?)\s+field\s+must\s+be\s+an\s+integer\.?$/i);
    const numericMatch = message.match(/^The\s+(.+?)\s+field\s+must\s+be\s+a\s+number\.?$/i);
    const stringMatch = message.match(/^The\s+(.+?)\s+field\s+must\s+be\s+a\s+string\.?$/i);
    const uniqueMatch = message.match(/^The\s+(.+?)\s+has\s+already\s+been\s+taken\.?$/i);
    const maxMatch = message.match(/^The\s+(.+?)\s+field\s+must\s+not\s+be\s+greater\s+than\s+(\d+)\s+characters\.?$/i);
    const minMatch = message.match(/^The\s+(.+?)\s+field\s+must\s+be\s+at\s+least\s+(\d+)\.?$/i);

    const getFieldLabel = (fieldName) => {
        const fieldKey = normalizeImportFieldKey(fieldName);
        return importFieldLabels[fieldKey] || fieldName.replace(/\s+/g, " ").trim();
    };

    if (requiredMatch) {
        return `${rowPrefix}${getFieldLabel(requiredMatch[1])} wajib diisi.`;
    }

    if (dateMatch) {
        return `${rowPrefix}${getFieldLabel(dateMatch[1])} harus berupa tanggal yang valid.`;
    }

    if (digitsMatch) {
        return `${rowPrefix}${getFieldLabel(digitsMatch[1])} harus berisi ${digitsMatch[2]} digit angka.`;
    }

    if (integerMatch) {
        return `${rowPrefix}${getFieldLabel(integerMatch[1])} harus berupa angka bulat.`;
    }

    if (numericMatch) {
        return `${rowPrefix}${getFieldLabel(numericMatch[1])} harus berupa angka.`;
    }

    if (stringMatch) {
        return `${rowPrefix}${getFieldLabel(stringMatch[1])} harus berupa teks.`;
    }

    if (uniqueMatch) {
        return `${rowPrefix}${getFieldLabel(uniqueMatch[1])} sudah terdaftar.`;
    }

    if (maxMatch) {
        return `${rowPrefix}${getFieldLabel(maxMatch[1])} maksimal ${maxMatch[2]} karakter.`;
    }

    if (minMatch) {
        return `${rowPrefix}${getFieldLabel(minMatch[1])} minimal ${minMatch[2]}.`;
    }

    return rawMessage;
};

const formatImportErrorMessage = (error) => {
    const fieldErrors = error?.errors && typeof error.errors === "object"
        ? Object.values(error.errors).flat().filter(Boolean)
        : [];

    if (fieldErrors.length > 0) {
        return [
            "Import gagal. Periksa data berikut:",
            ...fieldErrors.map((item) => `- ${formatImportValidationLine(item)}`),
        ].join("\n");
    }

    return error?.message || "Gagal mengimpor file Excel buku.";
};

function BukuManage() {
    const [filters, setFilters] = useState({
        search: "",
        kategoriId: "",
        status: "",
    });
    const [searchInput, setSearchInput] = useState("");
    const [rows, setRows] = useState([]);
    const [kategoriOptions, setKategoriOptions] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [formMode, setFormMode] = useState("create");
    const [form, setForm] = useState(initialBukuForm);
    const [formError, setFormError] = useState("");
    const [validationErrors, setValidationErrors] = useState({});
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [selectedRow, setSelectedRow] = useState(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [detailCopyList, setDetailCopyList] = useState([]);
    const [isCopyOpen, setIsCopyOpen] = useState(false);
    const [copyList, setCopyList] = useState([]);
    const [copyForm, setCopyForm] = useState(initialCopyForm);
    const [copyStatusChanges, setCopyStatusChanges] = useState({});
    const [copyError, setCopyError] = useState("");
    const [isCopySubmitting, setIsCopySubmitting] = useState(false);
    const [isExportOpen, setIsExportOpen] = useState(false);
    const [exportForm, setExportForm] = useState(initialBukuExportForm);
    const [isExporting, setIsExporting] = useState(false);
    const [isDownloadingInventarisasi, setIsDownloadingInventarisasi] = useState(false);
    const [isImportOpen, setIsImportOpen] = useState(false);
    const [importFile, setImportFile] = useState(null);
    const [importError, setImportError] = useState("");
    const [isImporting, setIsImporting] = useState(false);
    const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
    const [isBarcodeOpen, setIsBarcodeOpen] = useState(false);
    const [barcodeForm, setBarcodeForm] = useState(initialBukuBarcodeForm);
    const [barcodeError, setBarcodeError] = useState("");
    const [isBarcodePrinting, setIsBarcodePrinting] = useState(false);
    const [isPreparingBarcode, setIsPreparingBarcode] = useState(false);

    const fetchKategori = useCallback(async () => {
        try {
            const data = await getKategoriBuku({ include_inactive: 0 });
            setKategoriOptions(data.map(mapKategoriOption).filter((item) => item.value));
        } catch (error) {
            console.error("Gagal mengambil kategori buku:", error);
            setKategoriOptions([]);
        }
    }, []);

    const fetchBuku = useCallback(async () => {
        setIsLoading(true);
        setLoadError("");

        try {
            const data = await getBuku({
                search: filters.search,
            });
            setRows(data.map(mapBukuRow));
        } catch (error) {
            console.error("Gagal mengambil data buku:", error);
            setLoadError(error.message || "Gagal mengambil data buku.");
            setRows([]);
        } finally {
            setIsLoading(false);
        }
    }, [filters.search]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchKategori();
    }, [fetchKategori]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchBuku();
    }, [fetchBuku]);

    const filteredRows = useMemo(() => {
        return rows.filter((row) => {
            if (filters.kategoriId && !row.kategoriIds.includes(filters.kategoriId)) return false;
            if (filters.status === "tersedia" && row.availableCopy < 1) return false;
            if (filters.status === "kosong" && row.availableCopy > 0) return false;

            return true;
        });
    }, [filters.kategoriId, filters.status, rows]);

    const resetFormState = () => {
        setForm(initialBukuForm);
        setFormError("");
        setValidationErrors({});
        setSelectedRow(null);
    };

    const handleFormChange = (field, value) => {
        setFormError("");
        setValidationErrors((current) => ({
            ...current,
            [field]: undefined,
            [field.toUpperCase()]: undefined,
        }));
        setForm((currentForm) => ({
            ...currentForm,
            [field]: value,
        }));
    };

    const handleOpenCreate = () => {
        resetFormState();
        setFormMode("create");
        setIsFormOpen(true);
    };

    const handleOpenEdit = async (row) => {
        try {
            const detail = await getDetailBuku(row.isbn);
            const mappedRow = mapBukuRow(detail);

            setSelectedRow(mappedRow);
            setForm(formFromBukuRow(mappedRow));
            setFormMode("edit");
            setFormError("");
            setValidationErrors({});
            setIsDetailOpen(false);
            setIsFormOpen(true);
        } catch (error) {
            setLoadError(error.message || "Gagal mengambil detail buku.");
        }
    };

    const handleCloseForm = () => {
        if (isSubmitting) return;

        setIsFormOpen(false);
        resetFormState();
    };

    const handleSubmitBuku = async (event) => {
        event.preventDefault();

        const message = getBukuValidationMessage(form, formMode);

        if (message) {
            setFormError(message);
            return;
        }

        const isEdit = formMode === "edit";
        const result = await showBukuConfirm({
            icon: "question",
            title: isEdit ? "Simpan perubahan buku?" : "Tambah buku baru?",
            text: isEdit
                ? `Buku ${form.judulKoleksi || form.isbn} akan diperbarui.`
                : `Buku ${form.judulKoleksi || form.isbn} akan ditambahkan.`,
            showCancelButton: true,
            confirmButtonText: isEdit ? "Ya, simpan" : "Ya, tambah",
            cancelButtonText: "Batal",
            confirmButtonColor: "#2563eb",
            cancelButtonColor: "#6b7280",
        });

        if (!result.isConfirmed) return;

        setIsSubmitting(true);
        setFormError("");
        setValidationErrors({});

        try {
            const payload = buildBukuPayload(form, formMode);

            if (isEdit) {
                await updateBuku(selectedRow.isbn, payload);
            } else {
                await createBuku(payload);
            }

            setIsFormOpen(false);
            resetFormState();
            await fetchBuku();

            await showPerpustakaanAlert({
                icon: "success",
                title: "Berhasil",
                text: isEdit ? "Data buku berhasil diperbarui." : "Buku berhasil ditambahkan.",
                confirmButtonColor: "#2563eb",
            });
        } catch (error) {
            setValidationErrors(error.data || {});
            setFormError(error.message || "Gagal menyimpan data buku.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const openDetail = async (row) => {
        try {
            const detail = await getDetailBuku(row.isbn);
            setSelectedRow(mapBukuRow(detail));
        } catch {
            setSelectedRow(row);
        }

        try {
            const data = await getCopyBuku(row.isbn);
            setDetailCopyList(data.map(mapCopyRow));
        } catch (error) {
            console.error("Gagal mengambil copy buku untuk detail:", error);
            setDetailCopyList([]);
        }

        setIsDetailOpen(true);
    };

    const loadCopyList = async (row) => {
        const data = await getCopyBuku(row.isbn);
        setCopyList(data.map(mapCopyRow));
    };

    const openCopy = async (row) => {
        setSelectedRow(row);
        setCopyError("");
        setCopyForm(initialCopyForm);
        setCopyStatusChanges({});

        try {
            await loadCopyList(row);
        } catch (error) {
            setCopyList([]);
            setCopyError(error.message || "Gagal mengambil data copy buku.");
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

    const handleSubmitCopy = async (event) => {
        event.preventDefault();

        if (!selectedRow?.isbn) return;

        const jumlahCopy = Number(copyForm.jumlahCopy || 0);

        if (!Number.isInteger(jumlahCopy) || jumlahCopy < 1) {
            setCopyError("Jumlah copy minimal 1.");
            return;
        }

        const result = await showBukuConfirm({
            icon: "question",
            title: "Tambah copy buku?",
            text: `${jumlahCopy} copy buku akan ditambahkan.`,
            showCancelButton: true,
            confirmButtonText: "Ya, tambah",
            cancelButtonText: "Batal",
            confirmButtonColor: "#2563eb",
            cancelButtonColor: "#6b7280",
        });

        if (!result.isConfirmed) return;

        setIsCopySubmitting(true);
        setCopyError("");

        try {
            await createCopyBuku(selectedRow.isbn, {
                STATUS_BUKU: copyForm.statusBuku,
                JUMLAH_COPY: jumlahCopy,
            });

            await loadCopyList(selectedRow);
            await fetchBuku();
            setCopyForm(initialCopyForm);
        } catch (error) {
            setCopyError(error.message || "Gagal menyimpan copy buku.");
        } finally {
            setIsCopySubmitting(false);
        }
    };

    const handleCopyStatusChange = (item, statusBuku) => {
        if (item.isTransactionLocked) {
            setCopyError("Status copy tidak dapat diubah karena sedang dibooking atau dipinjam.");
            return;
        }

        if (item.isPemusnahanLocked) {
            setCopyError("Status copy tidak dapat diubah karena sudah masuk pemusnahan.");
            return;
        }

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
        const lockedCopyIds = new Set(copyList
            .filter((item) => item.isPemusnahanLocked || item.isTransactionLocked)
            .map((item) => String(item.idCpKoleksi)));
        const changes = Object.entries(copyStatusChanges)
            .filter(([idCpKoleksi]) => !lockedCopyIds.has(String(idCpKoleksi)));

        if (changes.length === 0) return;

        setCopyError("");
        setIsCopySubmitting(true);

        try {
            await Promise.all(changes.map(([idCpKoleksi, change]) => (
                updateCopyBuku(idCpKoleksi, { STATUS_BUKU: change.statusBuku })
            )));
            await loadCopyList(selectedRow);
            await fetchBuku();
            setCopyStatusChanges({});
        } catch (error) {
            setCopyError(error.message || "Gagal memperbarui status copy buku.");
        } finally {
            setIsCopySubmitting(false);
        }
    };

    const handleDeleteCopy = async (item) => {
        if (item.isDeleteLocked) {
            setCopyError("Copy tidak dapat dihapus karena memiliki transaksi peminjaman, booking, atau pemusnahan.");
            return;
        }

        const result = await showBukuConfirm({
            icon: "warning",
            title: "Hapus copy buku?",
            text: `Copy ${item.idCpKoleksi} akan dihapus.`,
            showCancelButton: true,
            confirmButtonText: "Ya, hapus",
            cancelButtonText: "Batal",
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#6b7280",
        });

        if (!result.isConfirmed) return;

        try {
            await deleteCopyBuku(item.idCpKoleksi);
            setCopyStatusChanges((current) => {
                const next = { ...current };
                delete next[item.idCpKoleksi];
                return next;
            });
            await loadCopyList(selectedRow);
            await fetchBuku();
        } catch (error) {
            setCopyError(error.message || "Gagal menghapus copy buku.");
        }
    };

    const handleDeleteBuku = async (row) => {
        const result = await showBukuConfirm({
            icon: "warning",
            title: "Hapus buku?",
            text: `Buku ${row.judulKoleksi || row.isbn} akan dihapus permanen.`,
            showCancelButton: true,
            confirmButtonText: "Ya, hapus",
            cancelButtonText: "Batal",
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#6b7280",
        });

        if (!result.isConfirmed) return;

        try {
            await deleteBuku(row.isbn);
            await fetchBuku();

            await showPerpustakaanAlert({
                icon: "success",
                title: "Berhasil",
                text: "Data buku berhasil dihapus.",
                confirmButtonColor: "#2563eb",
            });
        } catch (error) {
            await showPerpustakaanAlert({
                icon: "error",
                title: "Gagal",
                text: error.message || "Gagal menghapus buku.",
                confirmButtonColor: "#dc2626",
            });
        }
    };

    const filteredExportParams = () => Object.fromEntries(
        Object.entries(exportForm).filter(([, value]) => String(value ?? "").trim() !== "")
    );

    const handleExportFormChange = (field, value) => {
        setExportForm((current) => ({
            ...current,
            [field]: value,
        }));
    };

    const handleDownloadExcel = async () => {
        if (isExporting) return;

        setIsExporting(true);
        setLoadError("");

        try {
            downloadBlob(await exportBukuExcel(filteredExportParams()));
            setIsExportOpen(false);
        } catch (error) {
            setLoadError(error.message || "Gagal mengunduh export buku.");
        } finally {
            setIsExporting(false);
        }
    };

    const handleDownloadPdf = async () => {
        if (isExporting) return;

        setIsExporting(true);
        setLoadError("");

        try {
            downloadBlob(await exportBukuPdf(filteredExportParams()));
            setIsExportOpen(false);
        } catch (error) {
            setLoadError(error.message || "Gagal mengunduh PDF buku.");
        } finally {
            setIsExporting(false);
        }
    };

    const handleDownloadInventarisasi = async () => {
        if (isDownloadingInventarisasi) return;

        setIsDownloadingInventarisasi(true);
        setLoadError("");

        try {
            downloadBlob(await downloadInventarisasiBukuPdf());
        } catch (error) {
            setLoadError(error.message || "Gagal mengunduh inventarisasi buku.");
        } finally {
            setIsDownloadingInventarisasi(false);
        }
    };

    const handleOpenBarcodeModal = () => {
        if (isPreparingBarcode) return;

        setIsPreparingBarcode(true);

        window.setTimeout(() => {
            setBarcodeForm(initialBukuBarcodeForm);
            setBarcodeError("");
            setIsBarcodeOpen(true);
            setIsPreparingBarcode(false);
        }, 250);
    };

    const handleDownloadTemplate = async () => {
        if (isDownloadingTemplate) return;

        setIsDownloadingTemplate(true);
        setImportError("");

        try {
            downloadBlob(await downloadTemplateImportBukuExcel());
        } catch (error) {
            setImportError(error.message || "Gagal mengunduh template import buku.");
        } finally {
            setIsDownloadingTemplate(false);
        }
    };

    const handleSubmitImport = async () => {
        if (isImporting) return;

        if (!importFile) {
            setImportError("File Excel buku wajib dipilih.");
            return;
        }

        const confirmation = await showBukuConfirm({
            icon: "question",
            title: "Import data buku?",
            text: `File ${importFile.name} akan diproses.`,
            showCancelButton: true,
            confirmButtonText: "Ya, import",
            cancelButtonText: "Batal",
            confirmButtonColor: "#2563eb",
            cancelButtonColor: "#6b7280",
        });

        if (!confirmation.isConfirmed) return;

        setIsImporting(true);
        setImportError("");

        try {
            const result = await importBukuExcel(importFile);

            setIsImportOpen(false);
            setImportFile(null);
            await fetchBuku();

            await showPerpustakaanAlert({
                icon: "success",
                title: "Import berhasil",
                text: result?.imported_count
                    ? `Total ${result.imported_count} buku berhasil diproses.`
                    : "File Excel buku berhasil diimport.",
                confirmButtonColor: "#2563eb",
            });
        } catch (error) {
            setImportError(formatImportErrorMessage(error));
        } finally {
            setIsImporting(false);
        }
    };

    const handleBarcodeFormChange = (field, value) => {
        setBarcodeError("");
        setBarcodeForm((current) => ({
            ...current,
            [field]: value,
        }));
    };

    const handlePrintBarcode = async () => {
        if (isBarcodePrinting) return;

        if (!barcodeForm.tanggalDari || !barcodeForm.tanggalSampai) {
            setBarcodeError("Tanggal awal dan tanggal akhir wajib diisi.");
            return;
        }

        if (barcodeForm.tanggalSampai < barcodeForm.tanggalDari) {
            setBarcodeError("Tanggal akhir tidak boleh lebih kecil dari tanggal awal.");
            return;
        }

        setIsBarcodePrinting(true);
        setBarcodeError("");
        setLoadError("");

        try {
            downloadBlob(await downloadBarcodeBukuPdf({
                tanggal_dari: barcodeForm.tanggalDari,
                tanggal_sampai: barcodeForm.tanggalSampai,
                sort_by: barcodeForm.sortBy,
                sort_direction: barcodeForm.sortDirection,
            }));
            setIsBarcodeOpen(false);
        } catch (error) {
            setBarcodeError(error.message || "Gagal menyiapkan PDF barcode buku.");
        } finally {
            setIsBarcodePrinting(false);
        }
    };

    const handleTableAction = (action, row) => {
        if (action === "detail") openDetail(row);
        if (action === "edit") handleOpenEdit(row);
        if (action === "copy") openCopy(row);
        if (action === "delete") handleDeleteBuku(row);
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
                <BukuTable
                    data={filteredRows}
                    isLoading={isLoading}
                    onAction={handleTableAction}
                    title="Data Buku"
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
                                placeholder="Cari ISBN / judul / pengarang..."
                            />
                        </div>
                    )}
                    headerActions={(
                        <div className="flex w-full flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:flex xl:flex-wrap xl:items-center">
                            <ActionButton
                                text="Tambah Buku"
                                icon={Plus}
                                color="blue"
                                onClick={handleOpenCreate}
                                className="!h-9 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!text-[13px] xl:!h-10 xl:!w-auto xl:min-w-[150px] xl:!px-4 xl:!text-[14px]"
                            />
                            <ActionButton
                                text="Import Excel"
                                icon={FileSpreadsheet}
                                color="gray"
                                onClick={() => {
                                    setImportFile(null);
                                    setImportError("");
                                    setIsImportOpen(true);
                                }}
                                className="!h-9 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!text-[13px] xl:!h-10 xl:!w-auto xl:min-w-[150px] xl:!px-4 xl:!text-[14px]"
                            />
                            <ActionButton
                                text="Export Buku"
                                icon={Download}
                                color="gray"
                                onClick={() => setIsExportOpen(true)}
                                disabled={isExporting}
                                className="!h-9 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!text-[13px] xl:!h-10 xl:!w-auto xl:min-w-[150px] xl:!px-4 xl:!text-[14px]"
                            />
                            <ActionButton
                                text={isDownloadingInventarisasi ? "Mengunduh..." : "Inventarisasi Buku"}
                                icon={isDownloadingInventarisasi ? LoadingIcon : Download}
                                color="gray"
                                onClick={handleDownloadInventarisasi}
                                disabled={isDownloadingInventarisasi}
                                className="!h-9 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!text-[13px] xl:!h-10 xl:!w-auto xl:min-w-[180px] xl:!px-4 xl:!text-[14px]"
                            />
                            <ActionButton
                                text={isPreparingBarcode ? "Membuka..." : "Cetak Barcode"}
                                icon={isPreparingBarcode ? LoadingIcon : Barcode}
                                color="gray"
                                onClick={handleOpenBarcodeModal}
                                disabled={isPreparingBarcode}
                                className="!h-9 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!text-[13px] xl:!h-10 xl:!w-auto xl:min-w-[160px] xl:!px-4 xl:!text-[14px]"
                            />
                        </div>

                        <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:flex xl:flex-nowrap xl:items-center xl:justify-end">
                            <select
                                value={filters.kategoriId}
                                onChange={(event) => setFilters((current) => ({
                                    ...current,
                                    kategoriId: event.target.value,
                                }))}
                                className="h-9 w-full rounded border border-slate-300 bg-slate-50 px-3 !pr-10 font-roboto text-[13px] text-slate-900 outline-none transition focus:border-[#265F9C] focus:bg-white focus:ring-2 focus:ring-[#265F9C]/20 xl:w-[220px] xl:shrink-0"
                                style={{
                                    backgroundPosition: "right 0.75rem center",
                                    backgroundSize: "16px 12px",
                                    cursor: "pointer",
                                }}
                            >
                                <option value="">Semua Kategori</option>
                                {kategoriOptions.map((item) => (
                                    <option key={item.value} value={item.value}>{item.label}</option>
                                ))}
                            </select>

                            <select
                                value={filters.status}
                                onChange={(event) => setFilters((current) => ({
                                    ...current,
                                    status: event.target.value,
                                }))}
                                className="h-9 w-full rounded border border-slate-300 bg-slate-50 px-3 !pr-10 font-roboto text-[13px] text-slate-900 outline-none transition focus:border-[#265F9C] focus:bg-white focus:ring-2 focus:ring-[#265F9C]/20 xl:w-[170px] xl:shrink-0"
                                style={{
                                    backgroundPosition: "right 0.75rem center",
                                    backgroundSize: "16px 12px",
                                    cursor: "pointer",
                                }}
                            >
                                <option value="">Semua Status</option>
                                <option value="tersedia">Tersedia</option>
                                <option value="kosong">Kosong</option>
                            </select>
                        </div>
                        </div>
                    )}
                />
            </motion.div>

            <BukuFormModal
                isOpen={isFormOpen}
                mode={formMode}
                form={form}
                kategoriOptions={kategoriOptions}
                errorMessage={formError}
                validationErrors={validationErrors}
                isSubmitting={isSubmitting}
                onChange={handleFormChange}
                onClose={handleCloseForm}
                onSubmit={handleSubmitBuku}
            />

            <BukuDetailModal
                isOpen={isDetailOpen}
                row={selectedRow}
                copyList={detailCopyList}
                onClose={() => {
                    setIsDetailOpen(false);
                    setDetailCopyList([]);
                }}
            />

            <BukuCopyModal
                isOpen={isCopyOpen}
                buku={selectedRow}
                copyList={copyList}
                form={copyForm}
                errorMessage={copyError}
                isSubmitting={isCopySubmitting}
                onChange={handleCopyChange}
                onClose={() => {
                    if (isCopySubmitting) return;

                    setIsCopyOpen(false);
                    setCopyForm(initialCopyForm);
                    setCopyStatusChanges({});
                    setCopyError("");
                }}
                onSubmit={handleSubmitCopy}
                onStatusChange={handleCopyStatusChange}
                onSaveStatus={handleSaveCopyStatus}
                hasStatusChanges={Object.keys(copyStatusChanges).length > 0}
                onDeleteCopy={handleDeleteCopy}
            />

            <BukuExportModal
                isOpen={isExportOpen}
                form={exportForm}
                kategoriOptions={kategoriOptions}
                isExporting={isExporting}
                onChange={handleExportFormChange}
                onClose={() => {
                    if (isExporting) return;
                    setIsExportOpen(false);
                }}
                onSubmitExcel={handleDownloadExcel}
                onSubmitPdf={handleDownloadPdf}
            />

            <BukuImportModal
                isOpen={isImportOpen}
                file={importFile}
                errorMessage={importError}
                isSubmitting={isImporting}
                isDownloadingTemplate={isDownloadingTemplate}
                onChangeFile={(file) => {
                    setImportError("");
                    setImportFile(file);
                }}
                onClose={() => {
                    if (isImporting) return;
                    setIsImportOpen(false);
                    setImportFile(null);
                    setImportError("");
                }}
                onSubmit={handleSubmitImport}
                onDownloadTemplate={handleDownloadTemplate}
            />

            <BukuBarcodeModal
                isOpen={isBarcodeOpen}
                form={barcodeForm}
                isSubmitting={isBarcodePrinting}
                errorMessage={barcodeError}
                onChange={handleBarcodeFormChange}
                onClose={() => {
                    if (isBarcodePrinting) return;
                    setIsBarcodeOpen(false);
                    setBarcodeError("");
                }}
                onSubmit={handlePrintBarcode}
            />
        </motion.main>
    );
}

export default BukuManage;
