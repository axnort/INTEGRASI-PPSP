import FormSelect from "../../../ui/FormSelect.jsx";
import { statusBookingOptions } from "../../../../utils/perpustakaan/booking/booking.js";

const filterControlClass = "h-9 w-full rounded border border-slate-300 bg-slate-50 px-3 font-roboto text-[13px] text-slate-900 outline-none transition focus:border-[#265F9C] focus:bg-white focus:ring-2 focus:ring-[#265F9C]/20 sm:w-[170px]";
const selectStyle = {
    backgroundPosition: "right 0.75rem center",
    backgroundSize: "16px 12px",
    cursor: "pointer",
};

export default function BookingFilter({ filters, onFilterChange }) {
    const updateFilter = (field, value) => {
        onFilterChange((currentFilters) => ({
            ...currentFilters,
            [field]: value,
            page: 1,
        }));
    };

    return (
        <div className="grid w-full grid-cols-1 gap-2 md:grid-cols-2 lg:flex lg:flex-nowrap lg:items-center lg:justify-end lg:gap-3">
            <input
                type="date"
                value={filters.tanggal}
                onChange={(event) => updateFilter("tanggal", event.target.value)}
                className={filterControlClass}
            />

            <FormSelect
                placeholder="Semua Status"
                value={filters.status_booking}
                onChange={(event) => updateFilter("status_booking", event.target.value)}
                options={statusBookingOptions}
                wrapperClassName="min-w-0"
                className={`${filterControlClass} !pr-10`}
                style={selectStyle}
            />
        </div>
    );
}
