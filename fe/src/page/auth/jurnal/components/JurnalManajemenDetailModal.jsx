import JurnalPdfViewer from "./JurnalPdfViewer.jsx";
import Modal from "../../../../components/ui/Modal.jsx";
import Badge from "../../../../components/ui/Badge.jsx";
import Button from "../../../../components/ui/Button.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function JurnalManajemenDetailModal({ data, onClose, actions = [] }) {
    if (!data) return null;

    const formatDate = (d) => {
        if (!d) return "-";
        return new Date(d).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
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

    const status = data.STATUS_JURNAL_MANAJEMEN || data.status_jurnal_manajemen || "Menunggu";
    const details = data.detailJurnal || [];

    return (
        <Modal
            isOpen={!!data}
            onClose={onClose}
            title="Detail Jurnal Manajemen"
            subtitle={`Ketugasan: ${data.KETUGASAN_MANAJEMEN || data.ketugasan_manajemen || "-"} • Minggu Ke: ${data.MINGGU_MANAJEMEN || data.minggu_manajemen || "-"}`}
            maxWidth="850px"
            footer={
                <div className="d-flex justify-content-end w-100 gap-2 flex-wrap">
                    <Button variant="outline" onClick={onClose}>
                        Tutup
                    </Button>
                </div>
            }
        >
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                {/* Summary Info */}
                <div style={{ backgroundColor: "#F8FAFC", padding: "16px", borderRadius: "8px", border: "1px solid #E2E8F0" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px" }}>
                        <tbody>
                            <tr>
                                <td style={{ padding: "6px 0", color: "#64748B", width: "180px" }}>Ketugasan</td>
                                <td style={{ padding: "6px 0", fontWeight: 600, color: "#1E293B" }}>{data.KETUGASAN_MANAJEMEN || data.ketugasan_manajemen || "-"}</td>
                            </tr>
                            <tr>
                                <td style={{ padding: "6px 0", color: "#64748B" }}>Minggu</td>
                                <td style={{ padding: "6px 0", fontWeight: 600, color: "#1E293B" }}>{data.MINGGU_MANAJEMEN || data.minggu_manajemen || "-"}</td>
                            </tr>
                            <tr>
                                <td style={{ padding: "6px 0", color: "#64748B" }}>Tgl Penyerahan</td>
                                <td style={{ padding: "6px 0", fontWeight: 600, color: "#1E293B" }}>{formatDate(data.TGL_PENYERAHAN_MANAJEMEN || data.tgl_penyerahan_manajemen)}</td>
                            </tr>
                            <tr>
                                <td style={{ padding: "6px 0", color: "#64748B" }}>Status</td>
                                <td style={{ padding: "6px 0" }}>
                                    <Badge variant={getStatusVariant(status)}>
                                        {status}
                                    </Badge>
                                </td>
                            </tr>
                            {(data.CATATAN_VALIDASI || data.catatan_validasi) && (
                                <tr>
                                    <td style={{ padding: "6px 0", color: status === "Ditolak" ? "var(--error)" : "#64748B" }}>
                                        {status === "Ditolak" ? "Alasan Penolakan" : "Catatan Validasi"}
                                    </td>
                                    <td style={{ padding: "6px 0", fontWeight: 600, fontStyle: "italic", color: status === "Ditolak" ? "var(--error)" : "#1E293B" }}>{data.CATATAN_VALIDASI || data.catatan_validasi}</td>
                                </tr>
                            )}
                            {(data.TGL_DIVALIDASI || data.tgl_divalidasi) && (
                                <tr>
                                    <td style={{ padding: "6px 0", color: "#64748B" }}>Tgl Validasi</td>
                                    <td style={{ padding: "6px 0", fontWeight: 600, color: "#1E293B" }}>{formatDate(data.TGL_DIVALIDASI || data.tgl_divalidasi)}</td>
                                </tr>
                            )}
                            {(data.TGL_DITANDATANGANI || data.tgl_ditandatangani) && (
                                <tr>
                                    <td style={{ padding: "6px 0", color: "#64748B" }}>Tgl Tanda Tangan</td>
                                    <td style={{ padding: "6px 0", fontWeight: 600, color: "#1E293B" }}>{formatDate(data.TGL_DITANDATANGANI || data.tgl_ditandatangani)}</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Detail Rows */}
                <h5 className="text-dark fw-bold mb-0" style={{ fontSize: "15px" }}>Detail Kegiatan ({details.length})</h5>

                {details.length === 0 ? (
                    <p style={{ textAlign: "center", padding: "16px", color: "#64748B" }}>Tidak ada detail kegiatan.</p>
                ) : (
                    <div className="table-responsive" style={{ border: "1px solid #E2E8F0", borderRadius: "8px" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                            <thead>
                                <tr style={{ backgroundColor: "#F8FAFC", borderBottom: "2px solid #E2E8F0" }}>
                                    <th style={{ padding: "10px", color: "#64748B", fontWeight: 600 }}>NO.</th>
                                    <th style={{ padding: "10px", color: "#64748B", fontWeight: 600 }}>HARI/TANGGAL</th>
                                    <th style={{ padding: "10px", color: "#64748B", fontWeight: 600 }}>PROGRAM</th>
                                    <th style={{ padding: "10px", color: "#64748B", fontWeight: 600 }}>KEGIATAN</th>
                                    <th style={{ padding: "10px", color: "#64748B", fontWeight: 600 }}>KENDALA</th>
                                    <th style={{ padding: "10px", color: "#64748B", fontWeight: 600 }}>SOLUSI</th>
                                </tr>
                            </thead>
                            <tbody>
                                {details.map((d, i) => (
                                    <tr key={d.ID_DT_JURNAL_MANAJEMEN || d.id_dt_jurnal_manajemen || i} style={{ borderBottom: "1px solid #E2E8F0" }}>
                                        <td style={{ padding: "10px", textAlign: "center" }}>{i + 1}</td>
                                        <td style={{ padding: "10px", whiteSpace: "nowrap" }}>{formatDate(d.DT_TGL_JURNAL_MANAJEMEN || d.dt_tgl_jurnal_manajemen)}</td>
                                        <td style={{ padding: "10px" }}>{d.DT_PROGRAM_MANAJEMEN || d.dt_program_manajemen || "-"}</td>
                                        <td style={{ padding: "10px" }}>{d.DT_KEGIATAN_MANAJEMEN || d.dt_kegiatan_manajemen || "-"}</td>
                                        <td style={{ padding: "10px" }}>{d.DT_KENDALA_MANAJEMEN || d.dt_kendala_manajemen || "-"}</td>
                                        <td style={{ padding: "10px" }}>{d.DT_SOLUSI_MANAJEMEN || d.dt_solusi_manajemen || "-"}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <JurnalPdfViewer
                    endpoint={`${API_URL}/jurnal-manajemen/export/${data.id_jurnal_manajemen}`}
                    filename={`Jurnal_Manajemen_${data.id_jurnal_manajemen}.pdf`}
                    title="File PDF Jurnal Manajemen"
                />
            </div>
        </Modal>
    );
}

export default JurnalManajemenDetailModal;
