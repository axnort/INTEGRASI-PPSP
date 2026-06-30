import { Eye } from "lucide-react";
import { useMemo, useState } from "react";

import DataTable from "../../../ui/DataTable.jsx";
import {
    formatBookingDate,
    getBookingStatusBadgeClass,
} from "../../../../utils/perpustakaan/booking/booking.js";

function StatusBadge({ status }) {
    return (
        <span className={`inline-flex min-h-[28px] min-w-[78px] items-center justify-center rounded-[6px] px-3 py-1 text-[12px] font-semibold leading-none ${getBookingStatusBadgeClass(status)}`}>
            {status || "-"}
        </span>
    );
}

export default function BookingTable({
    data = [],
    isLoading = false,
    onAction,
    title,
    searchActions,
    processingId,
}) {
    const [currentPage, setCurrentPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [sort, setSort] = useState({ key: null, dir: "asc" });
    const lastPage = Math.max(1, Math.ceil(data.length / perPage));
    const activePage = Math.min(currentPage, lastPage);

    const columns = useMemo(() => [
        {
            key: "no",
            label: "#",
            sortable: false,
            align: "center",
            render: (_value, _row, rowIndex) => (activePage - 1) * perPage + rowIndex + 1,
        },
        {
            key: "memberName",
            label: "Nama",
            sortable: true,
            render: (_value, row) => (
                <div className="py-1">
                    <div className="font-semibold text-slate-800">{row.memberName || "-"}</div>
                    <div className="mt-0.5 text-xs text-slate-500">NISN: {row.nisn || "-"}</div>
                </div>
            ),
        },
        {
            key: "judulKoleksi",
            label: "Koleksi",
            sortable: true,
            render: (_value, row) => (
                <div className="py-1">
                    <div className="font-semibold text-slate-800">{row.judulKoleksi || "-"}</div>
                    <div className="mt-0.5 text-xs text-slate-500">
                        {row.idCopy || "-"} - {row.collectionType === "laporan" ? "Laporan PKL" : "Buku"}
                    </div>
                </div>
            ),
        },
        {
            key: "bookingDate",
            label: "Tgl Booking",
            sortable: true,
            render: (value) => formatBookingDate(value),
        },
        {
            key: "pickupDate",
            label: "Waktu Ambil",
            sortable: true,
            render: (value) => formatBookingDate(value),
        },
        {
            key: "statusLabel",
            label: "Status",
            sortable: true,
            align: "center",
            render: (value) => <StatusBadge status={value} />,
        },
        {
            key: "actions",
            label: "Aksi",
            sortable: false,
            align: "center",
            render: (_value, row) => (
                <button
                    type="button"
                    onClick={() => onAction?.("detail", row)}
                    className="inline-flex h-8 min-h-0 items-center justify-center gap-1.5 rounded border border-transparent bg-[#265F9C] px-3 text-[12px] font-semibold text-white shadow-none outline-none transition hover:bg-[#1f4f83] focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 [&>svg]:text-white [&>svg]:stroke-white"
                    aria-label={`Lihat booking ${row.idBooking || ""}`}
                >
                    <Eye size={16} strokeWidth={2.1} />
                    Detail
                </button>
            ),
        },
    ], [activePage, onAction, perPage]);

    const sortedData = useMemo(() => {
        if (!sort.key) return data;

        return [...data].sort((firstRow, secondRow) => {
            const firstValue = firstRow[sort.key] ?? "";
            const secondValue = secondRow[sort.key] ?? "";
            const comparison = String(firstValue).localeCompare(String(secondValue), "id", {
                numeric: true,
                sensitivity: "base",
            });

            return sort.dir === "asc" ? comparison : -comparison;
        });
    }, [data, sort]);

    const paginatedData = useMemo(() => {
        const startIndex = (activePage - 1) * perPage;
        return sortedData.slice(startIndex, startIndex + perPage);
    }, [activePage, perPage, sortedData]);

    return (
        <DataTable
            columns={columns}
            data={paginatedData}
            loading={isLoading}
            emptyText="Belum ada data booking."
            title={title}
            searchActions={searchActions}
            meta={{
                current_page: activePage,
                per_page: perPage,
                total: data.length,
                last_page: lastPage,
            }}
            onPageChange={setCurrentPage}
            onPageSizeChange={(pageSize) => {
                setPerPage(pageSize);
                setCurrentPage(1);
            }}
            onSort={(key, direction) => {
                setSort({ key, dir: direction });
                setCurrentPage(1);
            }}
            sort={sort}
            skeletonRows={perPage}
        />
    );
}
