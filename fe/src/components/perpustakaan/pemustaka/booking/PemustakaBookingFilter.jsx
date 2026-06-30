import FormSelect from "../../../ui/FormSelect.jsx";
import SearchInput from "../../ui/SearchInput.jsx";
import {
    catalogStatusOptions,
    catalogTypeOptions,
} from "../../../../utils/perpustakaan/pemustaka/booking.js";

export default function PemustakaBookingFilter({
    filters,
    searchInput,
    onSearchInputChange,
    onSearch,
    onFilterChange,
}) {
    const updateFilter = (field, value) => {
        onFilterChange((current) => ({
            ...current,
            [field]: value,
            page: 1,
            ...(field === "jenis" ? { kategori: "", sort_by: "judul" } : {}),
        }));
    };

    const selectClassName = "form-select-sm w-full !pr-10 sm:!w-[170px]";
    const selectStyle = {
        backgroundPosition: "right 0.75rem center",
        backgroundSize: "16px 12px",
        cursor: "pointer",
    };

    return (
        <div className="overflow-hidden rounded border border-slate-200 bg-white">
            <div className="flex flex-col gap-3 border-b border-slate-200 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
                <h2
                    className="!mb-0 !font-roboto !font-bold !tracking-normal !text-slate-900"
                    style={{ fontSize: "16px", lineHeight: "22px" }}
                >
                    Daftar Koleksi Perpustakaan
                </h2>

                <SearchInput
                    value={searchInput}
                    onChange={(event) => {
                        const value = event.target.value;
                        onSearchInputChange(value);

                        if (value === "") {
                            onSearch("");
                        }
                    }}
                    onSearch={() => onSearch(searchInput.trim())}
                    placeholder="Cari koleksi..."
                    className="sm:!w-64"
                />
            </div>

            <div className="grid grid-cols-2 gap-2 px-3 py-3 sm:flex sm:flex-wrap sm:items-center sm:gap-3 sm:px-4">
                <FormSelect
                    value={filters.jenis}
                    onChange={(event) => updateFilter("jenis", event.target.value)}
                    options={catalogTypeOptions}
                    wrapperClassName="min-w-0"
                    className={selectClassName}
                    style={selectStyle}
                    placeholder={null}
                />
                <FormSelect
                    value={filters.status}
                    onChange={(event) => updateFilter("status", event.target.value)}
                    options={catalogStatusOptions}
                    wrapperClassName="min-w-0"
                    className={selectClassName}
                    style={selectStyle}
                    placeholder={null}
                />
            </div>
        </div>
    );
}
