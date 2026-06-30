import { useCallback, useEffect, useMemo, useState } from "react";
import { getCalonSiswaJadwalWawancara } from "../../api/kesiswaan/calon-siswa-auth-api.js";
import { formatDate } from "../../components/kesiswaan/ActorModuleUi.jsx";
import { Card, CardBody } from "../../components/ui/Card.jsx";
import { useAlert } from "../../hooks/useAlert.js";

const getDateKey = (value) => String(value || "").slice(0, 10);

const getTodayKey = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const formatTime = (value) => {
    if (!value) return "-";
    const text = String(value);
    if (text.includes("-")) return text;

    const [hour = "", minute = ""] = text.split(":");
    if (!hour || !minute) return text;

    return `${hour.padStart(2, "0")}:${minute.padStart(2, "0")} - selesai`;
};

const fieldValue = (item, ...keys) => {
    for (const key of keys) {
        if (item?.[key] !== undefined && item?.[key] !== null && item?.[key] !== "") {
            return item[key];
        }
    }

    return "-";
};

const InfoCard = ({ label, value, icon }) => (
    <div className="calon-siswa-wawancara-info">
        <div className="d-flex align-items-center gap-2 text-muted small fw-semibold mb-2">
            <i className={`bi ${icon} text-primary`} />
            <span>{label}</span>
        </div>
        <div className="fw-bold text-dark calon-siswa-wawancara-value">{value || "-"}</div>
    </div>
);

const CalonSiswaJadwalWawancaraPage = () => {
    const alert = useAlert();
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);

        try {
            const response = await getCalonSiswaJadwalWawancara();
            setRows(response.data || []);
        } catch (error) {
            alert.error(error.message || "Jadwal wawancara gagal dimuat.");
        } finally {
            setLoading(false);
        }
    }, [alert]);

    useEffect(() => {
        load();
    }, [load]);

    const selectedSchedule = useMemo(() => {
        const todayKey = getTodayKey();
        return rows.find((item) => getDateKey(fieldValue(item, "tgl_wawancara", "TGL_WAWANCARA")) >= todayKey) || rows[0];
    }, [rows]);

    const schedules = selectedSchedule ? [selectedSchedule] : [];

    return (
        <div className="d-flex flex-column gap-3">
            <style>{`
                .calon-siswa-wawancara-grid {
                    display: grid;
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 1rem;
                }

                .calon-siswa-wawancara-info {
                    border: 1px solid #dee2e6;
                    border-radius: 8px;
                    background: #f8f9fa;
                    padding: 1rem;
                    min-width: 0;
                }

                .calon-siswa-wawancara-value {
                    font-size: 1rem;
                    line-height: 1.4;
                    word-break: break-word;
                }

                @media (max-width: 1199.98px) {
                    .calon-siswa-wawancara-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }
                }

                @media (max-width: 575.98px) {
                    .calon-siswa-wawancara-grid {
                        grid-template-columns: 1fr;
                    }
                }
            `}</style>

            <Card className="shadow-sm border-0" style={{ borderRadius: 8 }}>
                <CardBody className="p-4">
                    <div className="d-flex flex-column flex-lg-row justify-content-between gap-3 mb-4">
                        <div>
                            <h5 className="fw-bold mb-1">Perhatikan Jadwal Anda</h5>
                            <p className="text-muted mb-0">
                                Pastikan Anda hadir sesuai jadwal yang tertera dan datang 10-15 menit lebih awal untuk persiapan wawancara.
                            </p>
                        </div>
                    </div>

                    {loading ? (
                        <div className="text-muted">Memuat jadwal wawancara...</div>
                    ) : schedules.length ? (
                        schedules.map((item, index) => (
                            <div className="d-flex flex-column gap-3" key={fieldValue(item, "id_wawancara", "ID_WAWANCARA") || index}>
                                <div className="calon-siswa-wawancara-grid">
                                    <InfoCard label="Pewawancara" icon="bi-person-badge" value={fieldValue(item, "nama_karyawan", "NAMA_KARYAWAN", "nip_karyawan", "NIP_KARYAWAN")} />
                                    <InfoCard label="Tanggal Wawancara" icon="bi-calendar-event" value={formatDate(fieldValue(item, "tgl_wawancara", "TGL_WAWANCARA"))} />
                                    <InfoCard label="Waktu Wawancara" icon="bi-clock" value={formatTime(fieldValue(item, "waktu_wawancara", "WAKTU_WAWANCARA"))} />
                                    <InfoCard label="Tempat Wawancara" icon="bi-geo-alt" value={fieldValue(item, "tempat_wawancara", "TEMPAT_WAWANCARA")} />
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="border rounded bg-light p-4 text-muted">
                            Jadwal wawancara belum tersedia. Jadwal akan tampil setelah Tim PPDB menentukan pewawancara, tanggal, waktu, dan tempat wawancara.
                        </div>
                    )}
                </CardBody>
            </Card>
        </div>
    );
};

export default CalonSiswaJadwalWawancaraPage;
