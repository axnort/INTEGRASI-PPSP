import { Download, LogIn, LogOut } from "lucide-react";
import { useState } from "react";
import ActionButton from "../../ui/ActionButton.jsx";
import Button from "../../ui/Button.jsx";
import FormSelect from "../../../../components/ui/FormSelect.jsx";
import PresensiScannerModal from "./PresensiScannerModal.jsx";

const getKelasId = (kelas) => kelas.ID_KELAS ?? kelas.id_kelas ?? "";
const getKelasLabel = (kelas) => kelas.KODE_KELAS ?? kelas.kode_kelas ?? "-";

const filterControlClass = "h-9 w-full rounded border border-slate-300 bg-slate-50 px-3 font-roboto text-[13px] text-slate-900 outline-none transition focus:border-[#265F9C] focus:bg-white focus:ring-2 focus:ring-[#265F9C]/20 lg:w-[170px]";
const selectStyle = {
    backgroundPosition: "right 0.75rem center",
    backgroundSize: "16px 12px",
    cursor: "pointer",
};

export default function PresensiFilter({
    filters,
    onFilterChange,
    onSuccess,
    kelasList = [],
    onOpenDownload,
}) {
    const [modalType, setModalType] = useState(null);

    const updateFilter = (field, value) => {
        onFilterChange((current) => ({ ...current, [field]: value, page: 1 }));
    };

    return (
        <>
            <div className="flex w-full flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:flex-wrap lg:items-center">
                    <ActionButton
                        text="Presensi Masuk"
                        icon={LogIn}
                        color="blue"
                        onClick={() => setModalType("masuk")}
                        className="!h-9 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!text-[13px] lg:!w-auto lg:min-w-[160px]"
                    />
                    <ActionButton
                        text="Presensi Keluar"
                        icon={LogOut}
                        color="blue"
                        onClick={() => setModalType("keluar")}
                        className="!h-9 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!text-[13px] lg:!w-auto lg:min-w-[168px]"
                    />
                    <Button
                        onClick={onOpenDownload}
                        variant="outline"
                        icon={Download}
                        className="!h-9 !min-h-0 !w-full !px-3 !py-0 !text-[12px] !font-semibold sm:!text-[13px] lg:!w-auto lg:min-w-[160px]"
                    >
                        Unduh Laporan
                    </Button>
                </div>

                <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:flex lg:flex-nowrap lg:items-center lg:justify-end lg:gap-3">
                    <input
                        type="date"
                        value={filters.tanggal}
                        onChange={(event) => updateFilter("tanggal", event.target.value)}
                        className={filterControlClass}
                    />
                    <FormSelect
                        placeholder="Semua Kelas"
                        value={filters.id_kelas}
                        onChange={(event) => updateFilter("id_kelas", event.target.value)}
                        options={kelasList.map((kelas) => ({
                            value: getKelasId(kelas),
                            label: getKelasLabel(kelas),
                        }))}
                        wrapperClassName="min-w-0"
                        className={`${filterControlClass} !pr-10`}
                        style={selectStyle}
                    />
                </div>
            </div>

            <PresensiScannerModal
                isOpen={modalType !== null}
                type={modalType}
                onClose={() => setModalType(null)}
                onSuccess={onSuccess}
            />
        </>
    );
}
