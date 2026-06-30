import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { showPerpustakaanAlert } from "../../../../utils/perpustakaan/sweetalert.js";
import PengembalianDetailModal from "../../../../components/perpustakaan/pustakawan/pengembalian/PengembalianDetailModal.jsx";
import PengembalianEditModal from "../../../../components/perpustakaan/pustakawan/pengembalian/PengembalianEditModal.jsx";
import PengembalianFilter from "../../../../components/perpustakaan/pustakawan/pengembalian/PengembalianFilter.jsx";
import PengembalianTable from "../../../../components/perpustakaan/pustakawan/pengembalian/PengembalianTable.jsx";
import SearchInput from "../../../../components/perpustakaan/ui/SearchInput.jsx";
import {
    cancelPengembalian,
    getPengembalianCandidates,
    savePengembalian,
} from "../../../../api/perpustakaan/pengembalian-api.js";
import { mapTransaksiRow } from "../../../../utils/perpustakaan/peminjaman/peminjaman.js";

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

function isSudahDikembalikan(item) {
    const status = String(
        item?.status_peminjaman ?? item?.STATUS_PEMINJAMAN ?? "",
    ).trim().toLowerCase();
    const tanggalKembali = item?.tgl_kembali ?? item?.TGL_KEMBALI;

    return Boolean(tanggalKembali) && ["dikembalikan", "terlambat"].includes(status);
}

function getReturnStatusLabel(row) {
    if (!row.returnDate || !row.dueDate) {
        return row.rawStatus || "Dikembalikan";
    }

    return new Date(row.returnDate) > new Date(row.dueDate)
        ? "Terlambat"
        : "Dikembalikan";
}

function Pengembalian() {
    const [filters, setFilters] = useState({
        search: "",
        tipePeminjam: "",
        status: "",
        tanggal: "",
        page: 1,
        per_page: 10,
    });
    const [searchInput, setSearchInput] = useState("");
    const [rows, setRows] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [selectedDetailRow, setSelectedDetailRow] = useState(null);
    const [selectedEditRow, setSelectedEditRow] = useState(null);
    const [editError, setEditError] = useState("");
    const [isSavingEdit, setIsSavingEdit] = useState(false);

    const fetchPengembalian = useCallback(async () => {
        setIsLoading(true);
        setLoadError("");

        try {
            const data = await getPengembalianCandidates({
                search: filters.search,
                tanggal: filters.tanggal,
            });

            const mappedRows = data
                .filter(isSudahDikembalikan)
                .map((item) => {
                    const row = mapTransaksiRow(item);

                    return {
                        ...row,
                        statusLabel: getReturnStatusLabel(row),
                    };
                })
                .filter((row) => {
                    if (filters.tipePeminjam && row.tipePeminjam !== filters.tipePeminjam) {
                        return false;
                    }

                    if (filters.status && row.statusLabel !== filters.status) {
                        return false;
                    }

                    return true;
                });

            const sortedRows = [...mappedRows].sort((a, b) => {
                return new Date(b.returnDate) - new Date(a.returnDate);
            });

            setRows(sortedRows);
        } catch (error) {
            console.error("Gagal mengambil data pengembalian:", error);
            setLoadError(error.message || "Gagal mengambil data pengembalian.");
            setRows([]);
        } finally {
            setIsLoading(false);
        }
    }, [filters.search, filters.status, filters.tanggal, filters.tipePeminjam]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchPengembalian();
    }, [fetchPengembalian]);

    const handleTableAction = (action, row) => {
        if (action === "detail") {
            setSelectedDetailRow(row);
            return;
        }

        if (action === "edit") {
            setEditError("");
            setSelectedEditRow(row);
            return;
        }

        if (action === "cancel-return") {
            handleCancelPengembalian(row);
        }
    };

    const handleSubmitEdit = async (form) => {
        if (!selectedEditRow) return;

        if ((form.kondisi === "Rusak" || form.kondisi === "Hilang") && form.metode === "none") {
            setEditError("Pilih metode penyelesaian untuk kondisi rusak atau hilang.");
            return;
        }

        const fineAmount = Number(form.denda || 0);

        if (form.metode === "denda" && (!Number.isFinite(fineAmount) || fineAmount < 0)) {
            setEditError("Nominal denda tidak valid.");
            return;
        }

        setIsSavingEdit(true);
        setEditError("");

        try {
            await savePengembalian(selectedEditRow.idPeminjaman, {
                STATUS_PENGEMBALIAN: "Tidak Aktif",
                STATUS_PEMINJAMAN: getReturnStatusLabel(selectedEditRow),
                TGL_KEMBALI: selectedEditRow.returnDate,
                TGL_HARUS_KEMBALI: selectedEditRow.dueDate,
                KONDISI_BUKU: form.kondisi,
                METODE_PENYELESAIAN: form.kondisi === "Baik" ? "none" : form.metode,
                DENDA_PEMINJAMAN: form.metode === "denda" ? fineAmount : 0,
                KETERANGAN_PEMINJAMAN: form.keterangan?.trim() || null,
            });

            setSelectedEditRow(null);
            await fetchPengembalian();

            await showPerpustakaanAlert({
                icon: "success",
                title: "Berhasil",
                text: "Data pengembalian berhasil diperbarui.",
                confirmButtonColor: "#2563eb",
            });
        } catch (error) {
            setEditError(error.message || "Data pengembalian gagal diperbarui.");
        } finally {
            setIsSavingEdit(false);
        }
    };

    const handleCancelPengembalian = async (row) => {
        const result = await showPerpustakaanAlert({
            icon: "warning",
            title: "Batalkan pengembalian?",
            text: `Pengembalian ${row.idPeminjaman} akan dibatalkan dan status peminjaman kembali menjadi Dipinjam.`,
            showCancelButton: true,
            confirmButtonText: "Ya, batalkan",
            cancelButtonText: "Tidak",
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#6b7280",
        });

        if (!result.isConfirmed) {
            return;
        }

        try {
            await cancelPengembalian(row.idPeminjaman, {
                TGL_HARUS_KEMBALI: row.dueDate,
            });
            await fetchPengembalian();

            await showPerpustakaanAlert({
                icon: "success",
                title: "Berhasil",
                text: `Pengembalian ${row.idPeminjaman} berhasil dibatalkan.`,
                confirmButtonColor: "#2563eb",
            });
        } catch (error) {
            await showPerpustakaanAlert({
                icon: "error",
                title: "Gagal",
                text: error.message || "Pengembalian gagal dibatalkan.",
                confirmButtonColor: "#dc2626",
            });
        }
    };

    return (
        <motion.main
            className="flex-1 p-0 font-roboto"
            initial="hidden"
            animate="visible"
            variants={pageVariants}
        >
            {loadError && (
                <motion.div
                    className="mb-3 rounded border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-700"
                    variants={itemVariants}
                >
                    {loadError}
                </motion.div>
            )}

            <motion.div variants={itemVariants}>
                <PengembalianTable
                    data={rows}
                    isLoading={isLoading}
                    onAction={handleTableAction}
                    title="Data Pengembalian"
                    searchActions={(
                        <div className="w-full sm:w-64">
                            <SearchInput
                                value={searchInput}
                                onChange={(event) => {
                                    const value = event.target.value;

                                    setSearchInput(value);

                                    if (value === "") {
                                        setFilters((current) => ({
                                            ...current,
                                            search: "",
                                            page: 1,
                                        }));
                                    }
                                }}
                                onSearch={(value) => setFilters((current) => ({
                                    ...current,
                                    search: String(value ?? "").trim(),
                                    page: 1,
                                }))}
                                placeholder="Cari nama / NISN / NIP / ID copy..."
                            />
                        </div>
                    )}
                    headerActions={(
                        <PengembalianFilter
                            filters={filters}
                            onFilterChange={setFilters}
                            onSuccess={fetchPengembalian}
                        />
                    )}
                />
            </motion.div>

            <PengembalianDetailModal
                isOpen={Boolean(selectedDetailRow)}
                row={selectedDetailRow}
                onClose={() => setSelectedDetailRow(null)}
            />

            <PengembalianEditModal
                isOpen={Boolean(selectedEditRow)}
                row={selectedEditRow}
                errorMessage={editError}
                isSaving={isSavingEdit}
                onClose={() => {
                    if (isSavingEdit) return;
                    setSelectedEditRow(null);
                    setEditError("");
                }}
                onSubmit={handleSubmitEdit}
            />
        </motion.main>
    );
}

export default Pengembalian;
