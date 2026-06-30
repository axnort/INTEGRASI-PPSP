import { useCallback, useEffect, useMemo, useState } from "react";
import { getSiswaJadwalPelajaran } from "../../api/kesiswaan/siswa-jadwal-api.js";
import DataTable from "../../components/ui/DataTable.jsx";
import { useAlert } from "../../hooks/useAlert.js";

const DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

const formatTimeRange = (item) => {
    const values = [item.jam_mulai, item.jam_selesai].filter(Boolean);
    return values.length > 0 ? values.join(" - ") : "-";
};

const formatAcademicYear = (value) => {
    if (!value) return "-";
    return [value.tahun_ajaran, value.semester].filter(Boolean).join(" - ") || value.kode_ta || "-";
};

const ScheduleCell = ({ item }) => {
    if (!item) {
        return <span className="text-muted opacity-50">-</span>;
    }

    return (
        <div className="d-flex flex-column gap-1 py-1" style={{ minWidth: "145px" }}>
            <span className="fw-bold text-primary lh-sm">
                {item.mata_pelajaran || item.kode_mapel || "-"}
            </span>
            <span className="small text-muted lh-sm">{item.guru || "-"}</span>
            <span className="badge bg-light text-secondary border fw-normal align-self-start">
                {item.ruangan || "-"}
            </span>
        </div>
    );
};

const SiswaJadwalPelajaranPage = () => {
    const alert = useAlert();
    const [items, setItems] = useState([]);
    const [kelas, setKelas] = useState(null);
    const [tahunAjaran, setTahunAjaran] = useState(null);
    const [loading, setLoading] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);

        try {
            const response = await getSiswaJadwalPelajaran();
            setItems(response.data.items);
            setKelas(response.data.kelas);
            setTahunAjaran(response.data.tahun_ajaran);
        } catch (error) {
            alert.error(error.message);
        } finally {
            setLoading(false);
        }
    }, [alert]);

    useEffect(() => {
        load();
    }, [load]);

    const rows = useMemo(() => {
        const timeSlots = [...new Set(items.map(formatTimeRange))].sort();

        return timeSlots.map((time) => {
            const row = { id: time, waktu: time };

            DAYS.forEach((day) => {
                row[day.toLowerCase()] = items.find(
                    (item) => item.hari === day && formatTimeRange(item) === time,
                ) || null;
            });

            return row;
        });
    }, [items]);

    const columns = [
        {
            key: "waktu",
            label: "Waktu",
            sortable: false,
            className: "fw-bold bg-light",
            render: (value) => <span className="text-nowrap">{value}</span>,
        },
        ...DAYS.map((day) => ({
            key: day.toLowerCase(),
            label: day,
            sortable: false,
            render: (value) => <ScheduleCell item={value} />,
        })),
    ];

    return (
        <DataTable
            title="Jadwal Pelajaran"
            data={rows}
            loading={loading}
            columns={columns}
            emptyText="Jadwal pelajaran tidak ditemukan."
            searchActions={(
                <div className="d-flex flex-wrap justify-content-end gap-2">
                    <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-3 py-2">
                        Kelas: {kelas?.kode_kelas || "-"}
                    </span>
                    <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-2">
                        Tahun Ajaran: {formatAcademicYear(tahunAjaran)}
                    </span>
                </div>
            )}
        />
    );
};

export default SiswaJadwalPelajaranPage;
