import { useState } from "react";
import { Download, Plus } from "lucide-react";

import ActionButton from "../../ui/ActionButton.jsx";
import FormSelect from "../../../ui/FormSelect.jsx";
import PeminjamanScannerModal from "./PeminjamanScannerModal";

const filterControlClass = "h-9 w-full rounded border border-slate-300 bg-slate-50 px-3 font-roboto text-[13px] text-slate-900 outline-none transition focus:border-[#265F9C] focus:bg-white focus:ring-2 focus:ring-[#265F9C]/20 lg:w-[170px]";
const selectStyle = {
  backgroundPosition: "right 0.75rem center",
  backgroundSize: "16px 12px",
  cursor: "pointer",
};

export default function PeminjamanFilter({
  filters,
  onFilterChange,
  onSuccess,
  onDownloadPdf,
  isDownloadingPdf = false,
}) {

  const [isModalOpen, setIsModalOpen] = useState(false);
  const updateFilter = (field,value) => {
    onFilterChange((currentFilters) => ({
        ...currentFilters,
        [field]: value,
        page: 1,
      })
    );

  };

  return (
    <>
      <div className="flex w-full flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
          <ActionButton
            text="Tambah Peminjaman"
            icon={Plus}
            color="blue"
            onClick={() => setIsModalOpen(true)}
            className="!h-9 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!text-[13px] lg:!w-auto lg:min-w-[180px]"
          />
          <ActionButton
            text={isDownloadingPdf ? "Mengunduh..." : "Unduh Laporan"}
            icon={Download}
            color="gray"
            onClick={onDownloadPdf}
            disabled={isDownloadingPdf}
            className="!h-9 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!text-[13px] lg:!w-auto lg:min-w-[170px]"
          />
        </div>

        <div className="grid grid-cols-1 gap-2 md:grid-cols-3 lg:flex lg:flex-nowrap lg:items-center lg:justify-end lg:gap-3">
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
              { value: "Dipinjam", label: "Dipinjam" },
              { value: "Terlambat", label: "Terlambat" },
            ]}
            wrapperClassName="min-w-0"
            className={`${filterControlClass} !pr-10`}
            style={selectStyle}
          />
        </div>
      </div>

      <PeminjamanScannerModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          setIsModalOpen(false);
          onSuccess?.();
        }}
      />
    </>
  );
}
