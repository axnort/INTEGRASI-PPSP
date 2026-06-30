import { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, BookmarkCheck } from "lucide-react";

import PemustakaBookingFilter from "../../../../components/perpustakaan/pemustaka/booking/PemustakaBookingFilter.jsx";
import PemustakaBookingGuideModal from "../../../../components/perpustakaan/pemustaka/booking/PemustakaBookingGuideModal.jsx";
import PemustakaBookingTable from "../../../../components/perpustakaan/pemustaka/booking/PemustakaBookingTable.jsx";
import PemustakaCatalogDetailModal from "../../../../components/perpustakaan/pemustaka/booking/PemustakaCatalogDetailModal.jsx";
import PemustakaCatalogGrid from "../../../../components/perpustakaan/pemustaka/booking/PemustakaCatalogGrid.jsx";
import SearchInput from "../../../../components/perpustakaan/ui/SearchInput.jsx";
import {
    cancelPemustakaBooking,
    createPemustakaBooking,
    getPemustakaBookings,
    getPemustakaCatalog,
} from "../../../../api/perpustakaan/pemustaka-booking-api.js";
import {
    mapBookingItem,
    mapCatalogItem,
    normalizePagedResponse,
} from "../../../../utils/perpustakaan/pemustaka/booking.js";
import { showPerpustakaanAlert } from "../../../../utils/perpustakaan/sweetalert.js";

const initialCatalogFilters = {
    jenis: "buku",
    search: "",
    status: "",
    kategori: "",
    sort_by: "judul",
    sort_direction: "asc",
    page: 1,
    per_page: 10,
};

const initialBookingFilters = {
    search: "",
    sort_by: "tanggal",
    sort_direction: "desc",
    page: 1,
    per_page: 10,
};

function BookingBukuSiswa() {
    const [activeTab, setActiveTab] = useState("catalog");
    const [catalogFilters, setCatalogFilters] = useState(initialCatalogFilters);
    const [bookingFilters, setBookingFilters] = useState(initialBookingFilters);
    const [searchInput, setSearchInput] = useState("");
    const [bookingSearchInput, setBookingSearchInput] = useState("");
    const [catalogRows, setCatalogRows] = useState([]);
    const [catalogMeta, setCatalogMeta] = useState(null);
    const [bookingRows, setBookingRows] = useState([]);
    const [bookingMeta, setBookingMeta] = useState(null);
    const [isCatalogLoading, setIsCatalogLoading] = useState(false);
    const [isBookingLoading, setIsBookingLoading] = useState(false);
    const [catalogError, setCatalogError] = useState("");
    const [bookingError, setBookingError] = useState("");
    const [selectedItem, setSelectedItem] = useState(null);
    const [selectedBooking, setSelectedBooking] = useState(null);
    const [isBookingSubmitting, setIsBookingSubmitting] = useState(false);
    const [cancelingBookingId, setCancelingBookingId] = useState(null);

    const fetchCatalog = useCallback(async () => {
        setIsCatalogLoading(true);
        setCatalogError("");

        try {
            const payload = await getPemustakaCatalog(catalogFilters);
            const normalized = normalizePagedResponse(payload);

            setCatalogRows(normalized.items.map(mapCatalogItem));
            setCatalogMeta(normalized.meta);
        } catch (error) {
            setCatalogRows([]);
            setCatalogMeta(null);
            setCatalogError(error.message || "Gagal mengambil katalog perpustakaan.");
        } finally {
            setIsCatalogLoading(false);
        }
    }, [catalogFilters]);

    const fetchBookings = useCallback(async () => {
        setIsBookingLoading(true);
        setBookingError("");

        try {
            const payload = await getPemustakaBookings(bookingFilters);
            const normalized = normalizePagedResponse(payload);

            setBookingRows(normalized.items.map(mapBookingItem));
            setBookingMeta(normalized.meta);
        } catch (error) {
            setBookingRows([]);
            setBookingMeta(null);
            setBookingError(error.message || "Gagal mengambil data booking.");
        } finally {
            setIsBookingLoading(false);
        }
    }, [bookingFilters]);

    useEffect(() => {
        void Promise.resolve().then(fetchCatalog);
    }, [fetchCatalog]);

    useEffect(() => {
        if (activeTab === "history") {
            void Promise.resolve().then(fetchBookings);
        }
    }, [activeTab, fetchBookings]);

    const bookingSort = useMemo(() => ({
        key: bookingFilters.sort_by === "tanggal"
            ? "tglBooking"
            : bookingFilters.sort_by === "status"
                ? "statusBooking"
                : "title",
        dir: bookingFilters.sort_direction,
    }), [bookingFilters.sort_by, bookingFilters.sort_direction]);

    const handleBooking = async (item) => {
        if (!item?.idCpKoleksi || isBookingSubmitting) return;

        const result = await showPerpustakaanAlert({
            icon: "question",
            title: "Booking Koleksi",
            text: `Booking "${item.title}" sekarang?`,
            showCancelButton: true,
            confirmButtonText: "Ya, Booking",
            cancelButtonText: "Batal",
        });

        if (!result.isConfirmed) return;

        setIsBookingSubmitting(true);

        try {
            await createPemustakaBooking(item.idCpKoleksi);
            await showPerpustakaanAlert({
                icon: "success",
                title: "Berhasil",
                text: "Booking koleksi berhasil dibuat.",
                timer: 1600,
                showConfirmButton: false,
            });
            setSelectedItem(null);
            setActiveTab("history");
            await Promise.all([
                fetchCatalog(),
                fetchBookings(),
            ]);
        } catch (error) {
            await showPerpustakaanAlert({
                icon: "error",
                title: "Gagal",
                text: error.message || "Booking koleksi gagal dibuat.",
            });
        } finally {
            setIsBookingSubmitting(false);
        }
    };

    const handleViewReport = (item) => {
        if (!item?.reportUrl) {
            void showPerpustakaanAlert({
                icon: "info",
                title: "Informasi",
                text: "Link laporan PKL belum tersedia pada data ini.",
            });
            return;
        }

        window.open(item.reportUrl, "_blank", "noopener,noreferrer");
    };

    const handleCancelBooking = async (booking) => {
        if (!booking?.id || cancelingBookingId) return;

        const result = await showPerpustakaanAlert({
            icon: "warning",
            title: "Cancel Booking",
            text: `Batalkan booking "${booking.title}"?`,
            showCancelButton: true,
            confirmButtonText: "Ya, Cancel",
            cancelButtonText: "Batal",
        });

        if (!result.isConfirmed) return;

        setCancelingBookingId(booking.id);

        try {
            await cancelPemustakaBooking(booking.id);
            await showPerpustakaanAlert({
                icon: "success",
                title: "Berhasil",
                text: "Booking berhasil dibatalkan.",
                timer: 1600,
                showConfirmButton: false,
            });
            await Promise.all([
                fetchBookings(),
                fetchCatalog(),
            ]);
        } catch (error) {
            await showPerpustakaanAlert({
                icon: "error",
                title: "Gagal",
                text: error.message || "Booking gagal dibatalkan.",
            });
        } finally {
            setCancelingBookingId(null);
        }
    };

    return (
        <main className="flex-1 p-0 font-roboto">
            <section className="overflow-hidden rounded border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 px-3 py-3 sm:px-4">
                    <div className="grid w-full grid-cols-2 gap-1 rounded-[10px] border border-slate-200 bg-slate-50 p-1 shadow-inner sm:inline-grid sm:w-auto">
                        <button
                            type="button"
                            onClick={() => setActiveTab("catalog")}
                            className={`!inline-flex !h-9 !min-h-0 !items-center !justify-center !gap-1 !rounded-[7px] !border-0 !px-2 !py-0 !text-center !text-[10px] !font-semibold !leading-3 !shadow-none !transition sm:!h-[38px] sm:!gap-2 sm:!px-4 sm:!text-[14px] ${
                                activeTab === "catalog"
                                    ? "!bg-[#265F9C] !text-white"
                                    : "!bg-white !text-slate-600 hover:!bg-slate-100"
                            }`}
                        >
                            <BookOpen className="h-3.5 w-3.5 sm:h-[17px] sm:w-[17px]" />
                            <span>Booking Buku</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab("history")}
                            className={`!inline-flex !h-9 !min-h-0 !items-center !justify-center !gap-1 !rounded-[7px] !border-0 !px-2 !py-0 !text-center !text-[10px] !font-semibold !leading-3 !shadow-none !transition sm:!h-[38px] sm:!gap-2 sm:!px-4 sm:!text-[14px] ${
                                activeTab === "history"
                                    ? "!bg-[#265F9C] !text-white"
                                    : "!bg-white !text-slate-600 hover:!bg-slate-100"
                            }`}
                        >
                            <BookmarkCheck className="h-3.5 w-3.5 sm:h-[17px] sm:w-[17px]" />
                            <span>Lihat Booking Saya</span>
                        </button>
                    </div>
                </div>

                {activeTab === "catalog" ? (
                    <div className="space-y-4 p-3 sm:p-4">
                        {catalogError && (
                            <div className="rounded border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-700">
                                {catalogError}
                            </div>
                        )}

                        <PemustakaBookingFilter
                            filters={catalogFilters}
                            searchInput={searchInput}
                            onSearchInputChange={setSearchInput}
                            onSearch={(value) => setCatalogFilters((current) => ({
                                ...current,
                                search: value,
                                page: 1,
                            }))}
                            onFilterChange={setCatalogFilters}
                        />

                        <PemustakaCatalogGrid
                            items={catalogRows}
                            isLoading={isCatalogLoading}
                            meta={catalogMeta}
                            onPageChange={(page) => setCatalogFilters((current) => ({
                                ...current,
                                page,
                            }))}
                            onDetail={setSelectedItem}
                            onBooking={handleBooking}
                            onViewReport={handleViewReport}
                        />
                    </div>
                ) : (
                    <div>
                        {bookingError && (
                            <div className="m-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-700">
                                {bookingError}
                            </div>
                        )}

                        <PemustakaBookingTable
                            data={bookingRows}
                            isLoading={isBookingLoading}
                            meta={bookingMeta}
                            sort={bookingSort}
                            onPageChange={(page) => setBookingFilters((current) => ({
                                ...current,
                                page,
                            }))}
                            onSort={(key, direction) => setBookingFilters((current) => ({
                                ...current,
                                sort_by: key,
                                sort_direction: direction,
                                page: 1,
                            }))}
                            onDetail={setSelectedBooking}
                            onCancel={handleCancelBooking}
                            cancelingId={cancelingBookingId}
                            searchActions={(
                                <div className="w-full sm:w-64">
                                    <SearchInput
                                        value={bookingSearchInput}
                                        onChange={(event) => {
                                            const value = event.target.value;
                                            setBookingSearchInput(value);

                                            if (value === "") {
                                                setBookingFilters((current) => ({
                                                    ...current,
                                                    search: "",
                                                    page: 1,
                                                }));
                                            }
                                        }}
                                        onSearch={() => setBookingFilters((current) => ({
                                            ...current,
                                            search: bookingSearchInput.trim(),
                                            page: 1,
                                        }))}
                                        placeholder="Cari judul / status / ID booking..."
                                    />
                                </div>
                            )}
                        />
                    </div>
                )}
            </section>

            <PemustakaCatalogDetailModal
                isOpen={Boolean(selectedItem)}
                item={selectedItem}
                onClose={() => setSelectedItem(null)}
                onBooking={handleBooking}
                onViewReport={handleViewReport}
                isSubmitting={isBookingSubmitting}
            />
            <PemustakaBookingGuideModal
                isOpen={Boolean(selectedBooking)}
                booking={selectedBooking}
                onClose={() => setSelectedBooking(null)}
            />
        </main>
    );
}

export default BookingBukuSiswa;
