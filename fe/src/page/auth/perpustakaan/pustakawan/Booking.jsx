import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";

import BookingDetailModal from "../../../../components/perpustakaan/pustakawan/booking/BookingDetailModal.jsx";
import BookingFilter from "../../../../components/perpustakaan/pustakawan/booking/BookingFilter.jsx";
import BookingTable from "../../../../components/perpustakaan/pustakawan/booking/BookingTable.jsx";
import SearchInput from "../../../../components/perpustakaan/ui/SearchInput.jsx";
import {
    cancelBooking,
    confirmBooking,
    getBookingEntries,
} from "../../../../api/perpustakaan/booking-api.js";
import { mapBookingRow } from "../../../../utils/perpustakaan/booking/booking.js";
import { showPerpustakaanAlert } from "../../../../utils/perpustakaan/sweetalert.js";

const initialFilters = {
    search: "",
    tanggal: "",
    status_booking: "",
    page: 1,
    per_page: 10,
};

const pageVariants = {
    hidden: { opacity: 0, y: 16 },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.45,
            ease: "easeOut",
            staggerChildren: 0.08,
        },
    },
};

const itemVariants = {
    hidden: { opacity: 0, y: 18 },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.42,
            ease: [0.16, 1, 0.3, 1],
        },
    },
};

function Booking() {
    const [filters, setFilters] = useState(initialFilters);
    const [searchInput, setSearchInput] = useState("");
    const [rows, setRows] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [selectedDetailRow, setSelectedDetailRow] = useState(null);
    const [processingId, setProcessingId] = useState(null);

    const fetchBooking = useCallback(async () => {
        setIsLoading(true);
        setLoadError("");

        try {
            const data = await getBookingEntries({
                tanggal: filters.tanggal,
                status_booking: filters.status_booking,
            });

            const mappedRows = data.map(mapBookingRow);
            setRows(mappedRows);
        } catch (error) {
            console.error("Gagal mengambil data booking:", error);
            setLoadError(error.message || "Gagal mengambil data booking.");
            setRows([]);
        } finally {
            setIsLoading(false);
        }
    }, [filters.tanggal, filters.status_booking]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchBooking();
    }, [fetchBooking]);

    const filteredRows = useMemo(() => {
        const normalizedSearch = filters.search.trim().toLowerCase();

        if (!normalizedSearch) {
            return rows;
        }

        return rows.filter((row) => {
            const searchTargets = [
                row.idBooking,
                row.idCopy,
                row.memberName,
                row.nisn,
                row.judulKoleksi,
                row.statusLabel,
            ];

            return searchTargets.some((value) =>
                String(value || "").toLowerCase().includes(normalizedSearch),
            );
        });
    }, [filters.search, rows]);

    const handleTableAction = async (action, row) => {
        if (action === "detail") {
            setSelectedDetailRow(row);
            return;
        }

        if (!row?.rawIdBooking || processingId) {
            return;
        }

        const isConfirm = action === "confirm";
        const result = await showPerpustakaanAlert({
            icon: isConfirm ? "question" : "warning",
            title: isConfirm ? "Konfirmasi Booking" : "Batalkan Booking",
            text: isConfirm
                ? `Ubah booking ${row.idBooking} menjadi peminjaman untuk ${row.memberName}?`
                : `Batalkan booking ${row.idBooking} milik ${row.memberName}?`,
            showCancelButton: true,
            confirmButtonText: isConfirm ? "Ya, Konfirmasi" : "Ya, Batalkan",
            cancelButtonText: "Kembali",
            confirmButtonColor: isConfirm ? "#2F855A" : "#DC2626",
        });

        if (!result.isConfirmed) {
            return;
        }

        setProcessingId(row.rawIdBooking);

        try {
            if (isConfirm) {
                await confirmBooking(row.rawIdBooking);
            } else {
                await cancelBooking(row.rawIdBooking);
            }

            setSelectedDetailRow(null);
            await fetchBooking();
            await showPerpustakaanAlert({
                icon: "success",
                title: "Berhasil",
                text: isConfirm
                    ? "Booking berhasil dikonfirmasi menjadi peminjaman."
                    : "Booking berhasil dibatalkan.",
                timer: 1700,
                showConfirmButton: false,
            });
        } catch (error) {
            await fetchBooking();
            await showPerpustakaanAlert({
                icon: "error",
                title: "Gagal",
                text: error.message || "Status booking gagal diperbarui.",
            });
        } finally {
            setProcessingId(null);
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
                <BookingTable
                    data={filteredRows}
                    isLoading={isLoading}
                    onAction={handleTableAction}
                    processingId={processingId}
                    title="Data Booking"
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
                                placeholder="Cari nama / NISN / judul / ID booking..."
                            />
                        </div>
                    )}
                    headerActions={(
                        <BookingFilter
                            filters={filters}
                            onFilterChange={setFilters}
                        />
                    )}
                />
            </motion.div>

            <BookingDetailModal
                isOpen={Boolean(selectedDetailRow)}
                row={selectedDetailRow}
                onClose={() => setSelectedDetailRow(null)}
            />
        </motion.main>
    );
}

export default Booking;
