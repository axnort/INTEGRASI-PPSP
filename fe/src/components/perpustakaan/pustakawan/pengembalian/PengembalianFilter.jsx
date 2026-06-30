import { Plus } from "lucide-react";
import { useState } from "react";

import ActionButton from "../../ui/ActionButton.jsx";
import FormSelect from "../../../ui/FormSelect.jsx";
import PengembalianScannerModal from "./PengembalianScannerModal.jsx";

const filterControlClass = "h-9 w-full rounded border border-slate-300 bg-slate-50 px-3 font-roboto text-[13px] text-slate-900 outline-none transition focus:border-[#265F9C] focus:bg-white focus:ring-2 focus:ring-[#265F9C]/20 lg:w-[170px]";
const selectStyle = {
    backgroundPosition: "right 0.75rem center",
    backgroundSize: "16px 12px",
    cursor: "pointer",
};

export default function PengembalianFilter({
    filters,
    onFilterChange,
    onSuccess,
}) {
    const [isScannerOpen, setIsScannerOpen] = useState(false);

    const updateFilter = (field, value) => {
        onFilterChange((currentFilters) => ({
            ...currentFilters,
            [field]: value,
            page: 1,
        }));
    };

    return (
        <>
            <div className="flex w-full flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="grid w-full gap-2 sm:grid-cols-2 lg:flex lg:w-auto lg:flex-wrap lg:items-center">
                    <ActionButton
                        text="Tambah Pengembalian"
                        icon={Plus}
                        color="blue"
                        onClick={() => setIsScannerOpen(true)}
                        className="!h-9 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!text-[13px] lg:!w-auto lg:min-w-[180px]"
                    />
                </div>

                <div className="grid w-full gap-2 md:grid-cols-3 lg:flex lg:w-auto lg:flex-nowrap lg:items-center lg:justify-end lg:gap-3">
                    <input
                        type="date"
                        value={filters.tanggal}
                        onChange={(event) => updateFilter("tanggal", event.target.value)}
                        className={filterControlClass}
                    />

                    <FormSelect
                        placeholder="Semua Peminjam"
                        value={filters.tipePeminjam}
                        onChange={(event) => updateFilter("tipePeminjam", event.target.value)}
                        options={[
                            { value: "Siswa", label: "Siswa" },
                            { value: "Guru", label: "Guru" },
                        ]}
                        wrapperClassName="min-w-0"
                        className={`${filterControlClass} !pr-10`}
                        style={selectStyle}
                    />

                    <FormSelect
                        placeholder="Semua Status"
                        value={filters.status}
                        onChange={(event) => updateFilter("status", event.target.value)}
                        options={[
                            { value: "Dikembalikan", label: "Dikembalikan" },
                            { value: "Terlambat", label: "Terlambat" },
                        ]}
                        wrapperClassName="min-w-0"
                        className={`${filterControlClass} !pr-10`}
                        style={selectStyle}
                    />
                </div>
            </div>

            <PengembalianScannerModal
                isOpen={isScannerOpen}
                onClose={() => setIsScannerOpen(false)}
                onSuccess={onSuccess}
            />
        </>
    );
}
