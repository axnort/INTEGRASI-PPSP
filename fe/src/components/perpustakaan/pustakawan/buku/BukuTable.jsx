import { BookCopy, Eye, MoreVertical, Pencil, Trash2 } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import DataTable from "../../../ui/DataTable.jsx";

const actionItems = [
    { key: "detail", label: "Detail", icon: Eye, className: "text-[#265F9C]" },
    { key: "edit", label: "Edit", icon: Pencil, className: "text-[#D97706]" },
    { key: "copy", label: "Kelola Copy", icon: BookCopy, className: "text-[#265F9C]" },
    { key: "delete", label: "Hapus", icon: Trash2, className: "text-red-600" },
];

function StatusBadge({ status }) {
    const colorClass = status === "Tidak Aktif"
        ? "bg-[#DC2626] text-white"
        : status === "Kosong"
            ? "bg-[#C2410C] text-white"
            : "bg-[#2F855A] text-white";

    return (
        <span className={`inline-flex min-h-[28px] min-w-[78px] items-center justify-center rounded-[6px] px-3 py-1 text-[12px] font-semibold leading-none ${colorClass}`}>
            {status || "-"}
        </span>
    );
}

function ActionMenu({ row, isOpen, openUpward, onToggle, onAction, menuRef }) {
    const triggerRef = useRef(null);
    const [menuPosition, setMenuPosition] = useState({ left: 0, top: 0, bottom: "auto" });

    useLayoutEffect(() => {
        if (!isOpen || !triggerRef.current) return undefined;

        const updatePosition = () => {
            const rect = triggerRef.current.getBoundingClientRect();
            const menuWidth = 180;
            const left = Math.min(window.innerWidth - menuWidth - 12, Math.max(12, rect.right - menuWidth));

            setMenuPosition(
                openUpward
                    ? { left, top: "auto", bottom: window.innerHeight - rect.top + 8 }
                    : { left, top: rect.bottom + 8, bottom: "auto" },
            );
        };

        updatePosition();
        window.addEventListener("resize", updatePosition);
        window.addEventListener("scroll", updatePosition, true);

        return () => {
            window.removeEventListener("resize", updatePosition);
            window.removeEventListener("scroll", updatePosition, true);
        };
    }, [isOpen, openUpward]);

    return (
        <div ref={menuRef} className="relative inline-flex justify-center">
            <button
                ref={triggerRef}
                type="button"
                onClick={() => onToggle(row.isbn)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white p-0 text-slate-500 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 sm:h-9 sm:w-9"
                aria-label={`Buka aksi untuk buku ${row.judulKoleksi || ""}`}
            >
                <MoreVertical size={17} strokeWidth={2.2} />
            </button>

            {isOpen ? (
                <div
                    className="fixed z-[90] w-[180px] overflow-hidden rounded-lg border border-slate-200 bg-white py-1.5 text-left shadow-[0_12px_30px_rgba(15,23,42,0.16)] sm:py-2"
                    style={menuPosition}
                >
                    {actionItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <button
                                key={item.key}
                                type="button"
                                onClick={() => onAction(item.key, row)}
                                className={`flex h-9 w-full items-center !justify-start gap-2 px-3 !text-left !text-[12px] font-semibold leading-4 transition hover:bg-slate-50 sm:h-10 sm:px-4 sm:!text-[13px] ${item.className}`}
                            >
                                <Icon className="shrink-0" size={16} strokeWidth={2} />
                                <span className="min-w-0 flex-1 whitespace-nowrap text-left">{item.label}</span>
                            </button>
                        );
                    })}
                </div>
            ) : null}
        </div>
    );
}

export default function BukuTable({
    data = [],
    isLoading = false,
    onAction,
    title,
    searchActions,
    headerActions,
}) {
    const [currentPage, setCurrentPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [sort, setSort] = useState({ key: null, dir: "asc" });
    const [openActionId, setOpenActionId] = useState(null);
    const actionMenuRef = useRef(null);
    const lastPage = Math.max(1, Math.ceil(data.length / perPage));
    const activePage = Math.min(currentPage, lastPage);
    const visibleRowCount = Math.min(perPage, Math.max(0, data.length - (activePage - 1) * perPage));

    useEffect(() => {
        function handleClickOutside(event) {
            if (actionMenuRef.current && !actionMenuRef.current.contains(event.target)) {
                setOpenActionId(null);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const columns = useMemo(() => [
        {
            key: "no",
            label: "#",
            sortable: false,
            align: "center",
            render: (_value, _row, rowIndex) => (activePage - 1) * perPage + rowIndex + 1,
        },
        {
            key: "coverUrl",
            label: "Cover",
            sortable: false,
            align: "center",
            render: (value, row) => (
                <div className="mx-auto flex h-12 w-9 items-center justify-center overflow-hidden rounded border border-slate-200 bg-slate-100 text-[10px] font-semibold text-slate-400">
                    {value ? (
                        <img src={value} alt={row.judulKoleksi || "Cover buku"} className="h-full w-full object-cover" />
                    ) : (
                        "No"
                    )}
                </div>
            ),
        },
        {
            key: "isbn",
            label: "ISBN",
            render: (value) => <span className="font-semibold text-slate-800">{value || "-"}</span>,
        },
        {
            key: "judulKoleksi",
            label: "Judul",
            render: (value, row) => (
                <div className="min-w-[180px]">
                    <div className="font-semibold text-slate-800">{value || "-"}</div>
                    <div className="text-[12px] text-slate-500">{row.pengarang || "Pengarang belum diisi"}</div>
                </div>
            ),
        },
        { key: "kategoriDeskripsiLabel", label: "Kategori", render: (value, row) => value || row.kategoriLabel || "-" },
        {
            key: "jumlahEksemplar",
            label: "Stok",
            align: "center",
            render: (_value, row) => `${row.availableCopy}/${row.jumlahEksemplar}`,
        },
        {
            key: "statusLabel",
            label: "Status",
            align: "center",
            render: (value) => <StatusBadge status={value} />,
        },
        {
            key: "actions",
            label: "Aksi",
            sortable: false,
            align: "center",
            render: (_value, row, rowIndex) => (
                <ActionMenu
                    row={row}
                    isOpen={openActionId === row.isbn}
                    openUpward={rowIndex >= Math.max(0, Math.floor(visibleRowCount / 2))}
                    onToggle={(id) => setOpenActionId((current) => (current === id ? null : id))}
                    onAction={(action, selectedRow) => {
                        setOpenActionId(null);
                        onAction?.(action, selectedRow);
                    }}
                    menuRef={openActionId === row.isbn ? actionMenuRef : null}
                />
            ),
        },
    ], [activePage, onAction, openActionId, perPage, visibleRowCount]);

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
            emptyText="Belum ada data buku."
            title={title}
            searchActions={searchActions}
            headerActions={headerActions}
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
