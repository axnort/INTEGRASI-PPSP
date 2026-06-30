/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useState } from "react";
import DataTable from "../../components/ui/DataTable.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import ActionMenu from "../../components/ActionMenu.jsx";
import JadwalWawancaraFormModal from "../../components/kesiswaan/JadwalWawancaraFormModal.jsx";
import {
    DetailModal,
    actorMenuNames,
    formatDate,
} from "../../components/kesiswaan/ActorModuleUi.jsx";
import {
    deleteJadwalWawancara,
    getDetailJadwalWawancara,
    getJadwalWawancara,
} from "../../api/kesiswaan/wawancara-api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";

const formatLocalDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const formatMonthYear = (date) => new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
}).format(date);

const getCalendarDays = (currentMonth) => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const mondayOffset = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;
    const days = [];

    for (let index = mondayOffset; index > 0; index -= 1) {
        days.push({
            date: new Date(year, month, 1 - index),
            currentMonth: false,
        });
    }

    for (let day = 1; day <= lastDay.getDate(); day += 1) {
        days.push({
            date: new Date(year, month, day),
            currentMonth: true,
        });
    }

    let nextDay = 1;
    while (days.length % 7 !== 0) {
        days.push({
            date: new Date(year, month + 1, nextDay),
            currentMonth: false,
        });
        nextDay += 1;
    }

    return days;
};

const getScheduleStatus = (item) => {
    if (item.hasil_wawancara) {
        return { label: "Selesai", className: "text-bg-success" };
    }

    const time = String(item.waktu_wawancara || "00:00").slice(0, 5);
    const schedule = new Date(`${item.tgl_wawancara}T${time}:00`);

    if (!Number.isNaN(schedule.getTime()) && schedule.getTime() < Date.now()) {
        return { label: "Lewat", className: "text-bg-danger" };
    }

    return { label: "Terjadwal", className: "text-bg-warning" };
};

const JadwalWawancaraPage = () => {
    const { user } = useAuth(); const alert = useAlert(); const menus = actorMenuNames(user);
    const [rows, setRows] = useState([]); const [meta, setMeta] = useState(null);
    const [calendarRows, setCalendarRows] = useState([]);
    const [page, setPage] = useState(1); const [perPage, setPerPage] = useState(10);
    const [input, setInput] = useState(""); const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false); const [formOpen, setFormOpen] = useState(false);
    const [selected, setSelected] = useState(null); const [detail, setDetail] = useState(null);
    const [selectedDate, setSelectedDate] = useState(() => formatLocalDate(new Date()));
    const [dateFilter, setDateFilter] = useState("");
    const [calendarMonth, setCalendarMonth] = useState(() => {
        const today = new Date();
        return new Date(today.getFullYear(), today.getMonth(), 1);
    });

    const load = useCallback(async () => {
        setLoading(true); try {
            const response = await getJadwalWawancara({
                page,
                per_page: perPage,
                search,
                date: dateFilter,
            });
            setRows(response.data);
            setMeta(response.meta);
        }
        catch (error) { alert.error(error.message); } finally { setLoading(false); }
    }, [alert, dateFilter, page, perPage, search]);

    const loadCalendar = useCallback(async () => {
        try {
            const response = await getJadwalWawancara();
            setCalendarRows(response.data);
        } catch (error) {
            alert.error(error.message);
        }
    }, [alert]);

    useEffect(() => { load(); }, [load]);
    useEffect(() => { loadCalendar(); }, [loadCalendar]);

    const calendarDays = useMemo(() => getCalendarDays(calendarMonth), [calendarMonth]);
    const countsByDate = useMemo(() => calendarRows.reduce((result, item) => {
        if (item.tgl_wawancara) {
            result[item.tgl_wawancara] = (result[item.tgl_wawancara] || 0) + 1;
        }
        return result;
    }, {}), [calendarRows]);
    const selectedDateRows = useMemo(() => calendarRows.filter(
        (item) => item.tgl_wawancara === selectedDate,
    ), [calendarRows, selectedDate]);

    const remove = async (item) => {
        if (!await alert.confirm({ title: "Hapus Jadwal", message: `Hapus jadwal wawancara ${item.nama_calon}?`, confirmText: "Ya, hapus", confirmClassName: "btn-danger" })) return;
        try {
            const response = await deleteJadwalWawancara(item.id_wawancara);
            alert.success(response.message);
            await Promise.all([load(), loadCalendar()]);
        } catch (error) { alert.error(error.message); }
    };

    const showDetail = async (item) => {
        setDetail(item);
        try {
            const response = await getDetailJadwalWawancara(item.id_wawancara);
            setDetail(response.data);
        } catch (error) {
            alert.error(error.message);
        }
    };

    const showSelectedDateInTable = () => {
        setDateFilter(selectedDate);
        setPage(1);
    };

    return <>
        <style>{`
            .interview-calendar-layout {
                display: grid;
                grid-template-columns: minmax(0, 1fr) 360px;
                gap: 1rem;
                align-items: stretch;
            }

            .interview-calendar-grid {
                display: grid;
                grid-template-columns: repeat(7, minmax(0, 1fr));
                gap: .45rem;
            }

            .interview-calendar-day {
                position: relative;
                min-height: 76px;
                border: 1px solid #dfe5ec;
                border-radius: 8px;
                background: #fff;
                padding: .55rem;
                text-align: left;
                overflow: hidden;
                transition: border-color .15s ease, background-color .15s ease;
            }

            .interview-calendar-day:hover {
                border-color: var(--brand-primary-500);
                background: #f8fbff;
            }

            .interview-calendar-day.is-selected {
                border-color: var(--brand-primary-500);
                background: #eef6ff;
                box-shadow: 0 0 0 1px rgba(38, 95, 156, .08);
            }

            .interview-calendar-day.is-outside {
                background: #f8f9fa;
                color: #9aa1aa;
            }

            .interview-calendar-number {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 26px;
                height: 26px;
                border-radius: 50%;
                font-weight: 600;
                font-size: .8rem;
            }

            .interview-calendar-number.is-today {
                background: var(--brand-primary-500);
                color: #fff;
            }

            .schedule-count-compact {
                display: none;
            }

            .interview-selected-list {
                max-height: 430px;
                overflow-y: auto;
            }

            .interview-schedule-card {
                display: block;
                width: 100%;
            }

            .interview-schedule-card-header {
                display: grid;
                grid-template-columns: minmax(0, 1fr) auto;
                align-items: start;
                gap: .75rem;
            }

            .interview-schedule-card-name {
                margin-top: .25rem;
                overflow-wrap: anywhere;
            }

            .interview-schedule-card-details {
                display: grid;
                gap: .25rem;
            }

            @media (max-width: 1199.98px) {
                .interview-calendar-layout {
                    grid-template-columns: 1fr;
                }
            }

            @media (max-width: 575.98px) {
                .interview-calendar-layout .card-body {
                    padding: .85rem;
                }

                .interview-calendar-grid {
                    gap: .18rem;
                }

                .interview-calendar-day {
                    min-width: 0;
                    min-height: 48px;
                    padding: .2rem;
                    border-radius: 6px;
                }

                .interview-calendar-number {
                    width: 22px;
                    height: 22px;
                    font-size: .72rem;
                }

                .schedule-count-label {
                    display: none !important;
                }

                .schedule-count-compact {
                    position: absolute;
                    right: 3px;
                    bottom: 3px;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    min-width: 16px;
                    height: 16px;
                    padding: 0 3px;
                    border-radius: 999px;
                    font-size: .6rem;
                    line-height: 1;
                }
            }
        `}</style>

        <div className="interview-calendar-layout mb-4">
            <section className="card shadow-sm border-0 mb-0" style={{ borderRadius: "8px" }}>
                <div className="card-body">
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
                        <div>
                            <h5 className="fw-bold mb-1">Kalender Wawancara</h5>
                            <div className="small text-muted">{calendarRows.length} jadwal belum selesai</div>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                            <button
                                type="button"
                                className="btn btn-sm btn-outline-primary"
                                aria-label="Bulan sebelumnya"
                                onClick={() => setCalendarMonth((value) => new Date(value.getFullYear(), value.getMonth() - 1, 1))}
                            >
                                <i className="bi bi-chevron-left" />
                            </button>
                            <div className="fw-bold text-center" style={{ minWidth: "145px" }}>
                                {formatMonthYear(calendarMonth)}
                            </div>
                            <button
                                type="button"
                                className="btn btn-sm btn-outline-primary"
                                aria-label="Bulan berikutnya"
                                onClick={() => setCalendarMonth((value) => new Date(value.getFullYear(), value.getMonth() + 1, 1))}
                            >
                                <i className="bi bi-chevron-right" />
                            </button>
                        </div>
                    </div>

                    <div className="interview-calendar-grid mb-2">
                        {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((day) => (
                            <div key={day} className="text-center small fw-bold text-muted py-1">{day}</div>
                        ))}
                    </div>
                    <div className="interview-calendar-grid">
                        {calendarDays.map(({ date, currentMonth }) => {
                            const dateKey = formatLocalDate(date);
                            const count = countsByDate[dateKey] || 0;
                            const isToday = dateKey === formatLocalDate(new Date());

                            return (
                                <button
                                    key={dateKey}
                                    type="button"
                                    className={`interview-calendar-day ${selectedDate === dateKey ? "is-selected" : ""} ${currentMonth ? "" : "is-outside"}`}
                                    onClick={() => {
                                        setSelectedDate(dateKey);
                                        if (!currentMonth) {
                                            setCalendarMonth(new Date(date.getFullYear(), date.getMonth(), 1));
                                        }
                                    }}
                                >
                                    <span className={`interview-calendar-number ${isToday ? "is-today" : ""}`}>
                                        {date.getDate()}
                                    </span>
                                    {count > 0 && (
                                        <>
                                            <div className="mt-2 schedule-count-label">
                                                <span className="badge text-bg-warning">{count} jadwal</span>
                                            </div>
                                            <span
                                                className="badge text-bg-warning schedule-count-compact"
                                                aria-label={`${count} jadwal`}
                                            >
                                                {count}
                                            </span>
                                        </>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </section>

            <section className="card shadow-sm border-0 mb-0" style={{ borderRadius: "8px" }}>
                <div className="card-body d-flex flex-column">
                    <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
                        <div>
                            <h5 className="fw-bold mb-1">Jadwal {formatDate(selectedDate)}</h5>
                            <div className="small text-muted">{formatDate(selectedDate)}</div>
                        </div>
                        <span className="badge text-bg-secondary">{selectedDateRows.length} jadwal</span>
                    </div>

                    <div className="interview-selected-list d-flex flex-column gap-2 flex-grow-1">
                        {selectedDateRows.length ? selectedDateRows.map((item) => {
                            const status = getScheduleStatus(item);
                            return (
                                <button
                                    type="button"
                                    key={item.id_wawancara}
                                    className="interview-schedule-card border rounded bg-white p-3 text-start shadow-sm"
                                    onClick={() => showDetail(item)}
                                >
                                    <div className="interview-schedule-card-header">
                                        <div>
                                            <div className="fw-bold text-primary">
                                                {String(item.waktu_wawancara || "-").slice(0, 5)}
                                            </div>
                                            <div className="interview-schedule-card-name fw-semibold">
                                                {item.nama_calon || "-"}
                                            </div>
                                        </div>
                                        <span className={`badge ${status.className}`}>{status.label}</span>
                                    </div>
                                    <div className="interview-schedule-card-details small text-muted border-top mt-3 pt-3">
                                        <div>Pewawancara: {item.nama_karyawan || "-"}</div>
                                        <div>Lokasi: {item.tempat_wawancara || "-"}</div>
                                    </div>
                                </button>
                            );
                        }) : (
                            <div className="bg-light rounded d-flex flex-column align-items-center justify-content-center text-center text-muted p-4 flex-grow-1" style={{ minHeight: "170px" }}>
                                <i className="bi bi-calendar-x fs-3 mb-2" />
                                <div className="small">Tidak ada jadwal wawancara pada tanggal ini.</div>
                            </div>
                        )}
                    </div>

                    <button type="button" className="btn btn-sm btn-outline-primary w-100 mt-3" onClick={showSelectedDateInTable}>
                        Tampilkan di tabel
                    </button>
                </div>
            </section>
        </div>

        <DataTable title="Jadwal Wawancara" data={rows} loading={loading} meta={meta}
            columns={[
                { key: "number", label: "#", align: "center", sortable: false, render: (_, __, i) => ((meta?.current_page || 1) - 1) * (meta?.per_page || 10) + i + 1 },
                { key: "no_pendaftaran", label: "No. Pendaftaran", render: (value) => value || "-" },
                { key: "nama_calon", label: "Calon Siswa", render: (value) => <div className="fw-semibold">{value || "-"}</div> },
                { key: "tgl_wawancara", label: "Tanggal", render: formatDate },
                { key: "waktu_wawancara", label: "Waktu", align: "center", render: (value) => String(value || "-").slice(0, 5) },
                { key: "nama_karyawan", label: "Pewawancara", render: (value) => value || "-" },
                { key: "tempat_wawancara", label: "Lokasi", render: (value) => value || "-" },
                { key: "status", label: "Status", align: "center", sortable: false, render: (_, item) => {
                    const status = getScheduleStatus(item);
                    return <span className={`badge ${status.className}`}>{status.label}</span>;
                } },
                { key: "actions", label: "Aksi", sortable: false, align: "center", render: (_, item) => <ActionMenu actions={[
                    { label: "Lihat Detail", onClick: () => showDetail(item), color: "var(--brand-primary-500)" },
                    ...(menus.includes("jadwal_wawancara_update") ? [{ label: "Ubah", onClick: () => { setSelected(item); setFormOpen(true); }, color: "var(--brand-secondary-500)" }] : []),
                    ...(menus.includes("jadwal_wawancara_delete") ? [{ label: "Hapus", color: "var(--error)", onClick: () => remove(item) }] : []),
                ]} /> },
            ]}
            searchActions={<SearchInput value={input} placeholder="Cari nomor pendaftaran, nama, tanggal, waktu, pewawancara, atau lokasi..." onChange={(value) => { setInput(value); if (!value) setSearch(""); }} onSearch={() => { setPage(1); setSearch(input); }} />}
            headerActions={dateFilter ? <>
                {dateFilter && (
                    <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => { setDateFilter(""); setPage(1); }}>
                        <i className="bi bi-x-lg me-1" />
                        Semua Jadwal
                    </button>
                )}
            </> : null}
            onPageChange={setPage} onPageSizeChange={(value) => { setPerPage(value); setPage(1); }} />

        <DetailModal
            show={Boolean(detail)}
            onClose={() => setDetail(null)}
            title="Detail Jadwal Wawancara"
            sections={[
                {
                    title: "Data Jadwal",
                    items: [
                        { label: "No. Pendaftaran", value: detail?.no_pendaftaran },
                        { label: "Calon Siswa", value: detail?.nama_calon },
                        { label: "Program Keahlian", value: detail?.pilihan_prodi },
                        { label: "Tanggal Wawancara", value: formatDate(detail?.tgl_wawancara) },
                        { label: "Waktu Wawancara", value: String(detail?.waktu_wawancara || "-").slice(0, 5) },
                        { label: "Lokasi / Link Meet", value: detail?.tempat_wawancara },
                    ],
                },
                {
                    title: "Pewawancara",
                    items: [
                        { label: "Nama Pewawancara", value: detail?.nama_karyawan },
                        { label: "NIP Pewawancara", value: detail?.nip_karyawan },
                    ],
                },
                {
                    title: "Status",
                    items: [
                        { label: "Status Wawancara", value: detail ? getScheduleStatus(detail).label : "-" },
                        { label: "Hasil Wawancara", value: detail?.hasil_wawancara || "-" },
                    ],
                },
            ]}
        />

        <JadwalWawancaraFormModal show={formOpen} initialData={selected} onClose={() => setFormOpen(false)}
            onSuccess={(message) => {
                setFormOpen(false);
                alert.success(message);
                load();
                loadCalendar();
            }} />
    </>;
};

export default JadwalWawancaraPage;
