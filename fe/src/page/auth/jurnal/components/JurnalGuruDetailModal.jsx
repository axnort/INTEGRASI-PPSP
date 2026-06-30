import JurnalPdfViewer from "./JurnalPdfViewer.jsx";
import Modal from "../../../../components/ui/Modal.jsx";
import Badge from "../../../../components/ui/Badge.jsx";
import Button from "../../../../components/ui/Button.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function JurnalGuruDetailModal({ data, onClose, actions = [] }) {
    if (!data) return null;

    const formatDate = (d) => {
        if (!d) return "-";
        return new Date(d).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    };

    const status = data.STATUS_JURNAL_MENGAJAR || data.status_jurnal_mengajar || "Menunggu";
    const details = data.detail_jurnal || [];

    const footerButtons = (
        <Button variant="outline" onClick={onClose}>
            Tutup
        </Button>
    );

    return (
        <Modal
            isOpen={true}
            onClose={onClose}
            title="Detail Jurnal Mengajar"
            size="lg"
            footer={footerButtons}
        >
            {/* Summary Info */}
            <div className="card bg-light p-3 border-0 rounded-3 mb-4">
                <table className="table table-sm table-borderless mb-0" style={{ fontSize: "14px" }}>
                    <tbody>
                        <tr>
                            <td className="text-secondary" style={{ width: "180px" }}>Ketugasan Guru</td>
                            <td className="fw-bold">{data.KETUGASAN_GURU || data.ketugasan_guru || "-"}</td>
                        </tr>
                        <tr>
                            <td className="text-secondary">Minggu Ke</td>
                            <td className="fw-bold">{data.MINGGU_KE || data.minggu_ke || "-"}</td>
                        </tr>
                        <tr>
                            <td className="text-secondary">Tgl Penyerahan</td>
                            <td className="fw-bold">{formatDate(data.TGL_PENYERAHAN || data.tgl_penyerahan)}</td>
                        </tr>
                        <tr>
                            <td className="text-secondary">Status</td>
                            <td>
                                <Badge variant={
                                    status === "Menunggu" ? "warning" :
                                    status === "Sudah Divalidasi" ? "success" :
                                    status === "Sudah Ditandatangani" ? "info" :
                                    status === "Ditolak" ? "danger" : "secondary"
                                }>
                                    {status}
                                </Badge>
                            </td>
                        </tr>
                        {data.validator && (
                            <tr>
                                <td className="text-secondary">Divalidasi oleh</td>
                                <td className="fw-bold">
                                    {data.validator.NAMA_KARYAWAN || data.validator.nama_karyawan || data.NIP_VALIDATOR_PENGAJARAN} — {formatDate(data.TGL_DIVALIDASI || data.tgl_divalidasi)}
                                </td>
                            </tr>
                        )}
                        {(data.CATATAN_VALIDASI || data.catatan_validasi) && (
                            <tr>
                                <td className="text-secondary">Catatan Validasi</td>
                                <td className="fw-bold text-muted fst-italic">{data.CATATAN_VALIDASI || data.catatan_validasi}</td>
                            </tr>
                        )}
                        {data.penanda_tangan && (
                            <tr>
                                <td className="text-secondary">Ditandatangani oleh</td>
                                <td className="fw-bold">
                                    {data.penanda_tangan.NAMA_KARYAWAN || data.penanda_tangan.nama_karyawan || data.NIP_PENANDA_TANGAN} — {formatDate(data.TGL_DITANDATANGANI || data.tgl_ditandatangani)}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Detail Rows */}
            <h5 className="text-primary mb-3">Entri Jurnal Harian ({details.length})</h5>

            {details.length === 0 ? (
                <p className="text-center text-muted py-3">Tidak ada detail jurnal.</p>
            ) : (
                <div className="table-responsive border rounded mb-4">
                    <table className="table table-striped table-hover align-middle mb-0" style={{ fontSize: "13px" }}>
                        <thead className="bg-light">
                            <tr>
                                <th className="text-center" style={{ width: "40px" }}>NO.</th>
                                <th style={{ width: "120px" }}>HARI/TANGGAL</th>
                                <th>MAPEL</th>
                                <th style={{ width: "110px" }}>WAKTU</th>
                                <th>KEGIATAN</th>
                                <th>KELAS</th>
                                <th>MATERI</th>
                                <th>INDIKATOR KEBERHASILAN</th>
                                <th>TARGET</th>
                                <th>KENDALA</th>
                                <th>SOLUSI</th>
                                <th>KETERANGAN</th>
                            </tr>
                        </thead>
                        <tbody>
                            {details.map((d, i) => (
                                <tr key={d.ID_DT_JURNAL_GURU || d.id_dt_jurnal_guru || i}>
                                    <td className="text-center">{i + 1}</td>
                                    <td className="text-nowrap">{formatDate(d.DT_TGL_JURNAL_GURU || d.dt_tgl_jurnal_guru)}</td>
                                    <td>{d.lesson_plan?.mapel?.NAMA_MAPEL || "-"}</td>
                                    <td className="text-nowrap">{d.DT_WAKTU_MULAI_GURU || d.dt_waktu_mulai_guru || "-"} — {d.DT_WAKTU_SELESAI_GURU || d.dt_waktu_selesai_guru || "-"}</td>
                                    <td>{d.DT_KEGIATAN_GURU || d.dt_kegiatan_guru || "-"}</td>
                                    <td>{d.lesson_plan?.kelas?.KODE_KELAS || "-"}</td>
                                    <td>{d.lesson_plan?.MATERI_PELAJARAN || d.lesson_plan?.materi_pelajaran || "-"}</td>
                                    <td>{d.DT_INDIKATOR_GURU || d.dt_indikator_guru || "-"}</td>
                                    <td>{d.DT_TARGET_GURU || d.dt_target_guru || "-"}</td>
                                    <td>{d.DT_KENDALA_GURU || d.dt_kendala_guru || "-"}</td>
                                    <td>{d.DT_SOLUSI_GURU || d.dt_solusi_guru || "-"}</td>
                                    <td>{d.DT_KET_GURU || d.dt_ket_guru || "-"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <JurnalPdfViewer
                endpoint={`${API_URL}/jurnal-guru/export/${data.ID_JURNAL_MENGAJAR || data.id_jurnal_mengajar}`}
                filename={`Jurnal_Guru_${data.ID_JURNAL_MENGAJAR || data.id_jurnal_mengajar}.pdf`}
                title="File PDF Jurnal Mengajar"
            />
        </Modal>
    );
}

export default JurnalGuruDetailModal;
