import JurnalPdfViewer from "./JurnalPdfViewer.jsx";
import Modal from "../../../../components/ui/Modal.jsx";
import Badge from "../../../../components/ui/Badge.jsx";
import Button from "../../../../components/ui/Button.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function JurnalKaryawanDetailModal({ data, onClose, actions = [] }) {
    if (!data) return null;

    const formatDate = (d) => {
        if (!d) return "-";
        return new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    };

    const formatTime = (t) => {
        if (!t) return "-";
        return t;
    };

    const getStatusVariant = (status) => {
        switch (status) {
            case "Menunggu": return "warning";
            case "Sudah Divalidasi": return "success";
            case "Sudah Ditandatangani": return "info";
            case "Ditolak": return "danger";
            default: return "secondary";
        }
    };

    const status = data.status_j_karyawan || "Menunggu";
    const details = data.detail_jurnal || [];

    return (
        <Modal
            isOpen={!!data}
            onClose={onClose}
            title="Detail Jurnal Karyawan"
            subtitle={`Karyawan: ${data.karyawan?.nama_karyawan || data.nip_karyawan || "-"} • Minggu Ke: ${data.minggu_karyawan || "-"}`}
            maxWidth="850px"
            footer={
                <div className="d-flex justify-content-end w-100 gap-2 flex-wrap">
                    <Button variant="outline" onClick={onClose}>
                        Tutup
                    </Button>
                    {/* {actions.map((action) => (
                        <Button 
                            key={action.label} 
                            type="button" 
                            onClick={action.onClick}
                            variant={action.className?.includes("btn-primary") ? "primary" : action.className?.includes("btn-danger") ? "danger" : "secondary"} 
                        >
                            {action.label}
                        </Button>
                    ))} */}
                </div>
            }
        >
            {/* Summary Info */}
            <div className="card bg-light p-3 border-0 rounded-3 mb-4">
                <table className="table table-sm table-borderless mb-0" style={{ fontSize: "14px" }}>
                    <tbody>
                        <tr>
                            <td className="text-secondary" style={{ width: "180px" }}>Karyawan</td>
                            <td className="fw-bold">{data.karyawan?.nama_karyawan || data.nip_karyawan || "-"}</td>
                        </tr>
                        <tr>
                            <td className="text-secondary">Ketugasan</td>
                            <td className="fw-bold">{data.ketugasan_karyawan || "-"}</td>
                        </tr>
                        <tr>
                            <td className="text-secondary">Minggu Ke</td>
                            <td className="fw-bold">{data.minggu_karyawan || "-"}</td>
                        </tr>
                        <tr>
                            <td className="text-secondary">Tgl Penyerahan</td>
                            <td className="fw-bold">{formatDate(data.tgl_penyerahan_karyawan)}</td>
                        </tr>
                        <tr>
                            <td className="text-secondary">Status</td>
                            <td>
                                <Badge variant={getStatusVariant(status)}>
                                    {status}
                                </Badge>
                            </td>
                        </tr>
                        {data.validator && (
                            <tr>
                                <td className="text-secondary">Divalidasi oleh</td>
                                <td className="fw-bold">{data.validator.nama_karyawan || data.nip_validator_karyawan}</td>
                            </tr>
                        )}
                        {data.catatan_validasi && (
                            <tr>
                                <td className={status === "Ditolak" ? "text-danger" : "text-secondary"}>
                                    {status === "Ditolak" ? "Alasan Penolakan" : "Catatan Validasi"}
                                </td>
                                <td className={`fw-bold fst-italic ${status === "Ditolak" ? "text-danger" : "text-muted"}`}>{data.catatan_validasi}</td>
                            </tr>
                        )}
                        {data.penandaTangan && (
                            <tr>
                                <td className="text-secondary">Ditandatangani oleh</td>
                                <td className="fw-bold">{data.penandaTangan.nama_karyawan || data.nip_penanda_tangan}</td>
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
                                <th style={{ width: "110px" }}>WAKTU</th>
                                <th>KEGIATAN</th>
                                <th>STATUS</th>
                                <th>SARAN</th>
                                <th>SOLUSI</th>
                            </tr>
                        </thead>
                        <tbody>
                            {details.map((d, i) => (
                                <tr key={d.ID_DT_JURNAL_KARYAWAN || d.id_dt_jurnal_karyawan || i}>
                                    <td className="text-center">{i + 1}</td>
                                    <td className="text-nowrap">{formatDate(d.TGL_DT_KARYAWAN || d.tgl_dt_karyawan)}</td>
                                    <td className="text-nowrap">{formatTime(d.WAKTU_MULAI_KARYAWAN || d.waktu_mulai_karyawan)} — {formatTime(d.WAKTU_SELESAI_KARYAWAN || d.waktu_selesai_karyawan)}</td>
                                    <td>{d.KEGIATAN_KARYAWAN || d.kegiatan_karyawan || "-"}</td>
                                    <td>{d.STATUS_KEGIATAN_KARYAWAN || d.status_kegiatan_karyawan || "-"}</td>
                                    <td>{d.SARAN_KEGIATAN_KARYAWAN || d.saran_kegiatan_karyawan || "-"}</td>
                                    <td>{d.SOLUSI_KEGIATAN_KARYAWAN || d.solusi_kegiatan_karyawan || "-"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <JurnalPdfViewer
                endpoint={`${API_URL}/jurnal-karyawan/export/${data.id_tr_jurnal_karyawan}`}
                filename={`Jurnal_Karyawan_${data.id_tr_jurnal_karyawan}.pdf`}
                title="File PDF Jurnal Karyawan"
            />
        </Modal>
    );
}

export default JurnalKaryawanDetailModal;
