import { useMemo } from "react";
import { Eye, XCircle } from "lucide-react";

import Button from "../../ui/Button.jsx";
import DataTable from "../../ui/DataTable.jsx";
import { formatDate } from "../../../../utils/perpustakaan/pemustaka/booking.js";

function BookingStatusBadge({ status }) {
    const normalized = String(status || "").toLowerCase();
    const colorClass = normalized.includes("batal")
        ? "bg-[#DC2626] text-white"
        : normalized.includes("kadaluwarsa")
            ? "bg-[#D97706] text-white"
            : normalized.includes("ambil")
                ? "bg-[#2F855A] text-white"
                : "bg-[#356AA8] text-white";

    return (
        <span className={`inline-flex min-h-[28px] min-w-[112px] items-center justify-center rounded-[6px] px-3 py-1 text-[12px] font-semibold leading-none ${colorClass}`}>
            {status || "-"}
        </span>
    );
}

const canCancelBooking = (status) => {
    const normalized = String(status || "").trim().toLowerCase();

    return ["menunggu", "booked", "booking", "siap diambil"].includes(normalized);
};

export default function PemustakaBookingTable({
    data = [],
    isLoading = false,
    meta,
    sort,
    onPageChange,
    onSort,
    onDetail,
    onCancel,
    cancelingId,
    searchActions,
}) {
    const columns = useMemo(() => [
        {
            key: "no",
            label: "#",
            sortable: false,
            align: "center",
            render: (_value, _row, rowIndex) => {
                const page = Number(meta?.current_page ?? 1);
                const perPage = Number(meta?.per_page ?? 10);

                return (page - 1) * perPage + rowIndex + 1;
            },
        },
        {
            key: "title",
            label: "Koleksi",
            render: (value, row) => (
                <div className="min-w-[220px]">
                    <div className="font-semibold text-slate-800">{value || "-"}</div>
                    <div className="text-[12px] text-slate-500">{row.author || row.category || "-"}</div>
                </div>
            ),
        },
        {
            key: "type",
            label: "Jenis",
            align: "center",
            render: (value) => (value === "laporan" ? "Laporan" : "Buku"),
        },
        {
            key: "tglBooking",
            label: "Tanggal Booking",
            render: (value) => formatDate(value),
        },
        {
            key: "statusBooking",
            label: "Status",
            align: "center",
            render: (value) => <BookingStatusBadge status={value} />,
        },
        {
            key: "actions",
            label: "Aksi",
            align: "center",
            sortable: false,
            render: (_, row) => {
                const enabled = canCancelBooking(row.statusBooking);

                return (
                    <div className="inline-flex items-center justify-center gap-2 rounded border border-slate-200 bg-white p-1 shadow-sm">
                        <Button
                            variant="outline"
                            icon={Eye}
                            onClick={() => onDetail?.(row)}
                            className="h-8 min-h-0 px-2.5 text-[12px] shadow-none"
                        >
                            Detail
                        </Button>
                        <Button
                            variant="danger"
                            icon={XCircle}
                            onClick={() => onCancel?.(row)}
                            disabled={!enabled || cancelingId === row.id}
                            className="h-8 min-h-0 px-2.5 text-[12px] shadow-none"
                        >
                            {cancelingId === row.id ? "Batal..." : "Cancel"}
                        </Button>
                    </div>
                );
            },
        },
    ], [cancelingId, meta?.current_page, meta?.per_page, onCancel, onDetail]);

    return (
        <DataTable
            columns={columns}
            data={data}
            loading={isLoading}
            emptyText="Belum ada data booking."
            title="Booking Saya"
            searchActions={searchActions}
            meta={meta}
            onPageChange={onPageChange}
            onSort={(key, direction) => {
                const apiKey = key === "tglBooking"
                    ? "tanggal"
                    : key === "statusBooking"
                        ? "status"
                        : "judul";

                onSort?.(apiKey, direction);
            }}
            sort={sort}
            skeletonRows={10}
        />
    );
}
