import { useState, useEffect } from "react";
import Modal from "./ui/Modal";
import FormTextarea from "./ui/FormTextarea";
import Button from "./ui/Button";
import Badge from "./ui/Badge";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function DetailPkg({ isOpen, onClose, idTrPkg, namaKaryawan = "", nipKaryawan = "" }) {
    const [loading, setLoading] = useState(false);
    const [pkgDetail, setPkgDetail] = useState(null);

    useEffect(() => {
        if (isOpen && idTrPkg) {
            fetchDetail();
        } else {
            setPkgDetail(null);
        }
    }, [isOpen, idTrPkg]);

    const fetchDetail = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem("token");
            const response = await fetch(`${API_URL}/pkg/${idTrPkg}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json"
                }
            });
            const data = await response.json();
            if (response.ok && data.status) {
                setPkgDetail(data.data);
            }

            console.log("Detail PKG:", data);
        } catch (error) {
            console.error("Gagal memuat detail PKG", error);
        } finally {
            setLoading(false);
        }
    };

    const getSkalaLabel = (value) => {
        const val = Number(value);
        if (val === 100) return "Baik Sekali (BS)";
        if (val === 75) return "Baik (B)";
        if (val === 50) return "Cukup (C)";
        if (val === 25) return "Kurang (K)";
        return "-";
    };

    return (
        <Modal
            title={`Detail Evaluasi PKG: ${pkgDetail?.guru?.nama_karyawan || namaKaryawan || ""}`}
            show={isOpen}
            onClose={onClose}
            size="lg"
            footer={
                <Button variant="outline" onClick={onClose}>
                    Tutup
                </Button>
            }
        >
            {loading ? (
                <div className="py-5 text-center text-muted">Memuat data rincian PKG...</div>
            ) : (
                <div>
                    <div className="flex flex-wrap gap-2 justify-evenly">
                        <div className="flex-1 mb-3">
                            <div className="col-md-6 mb-2">
                                <span className="text-muted d-block small">Nama Guru:</span>
                                <strong>{pkgDetail?.guru?.nama_karyawan || namaKaryawan}</strong>
                            </div>
                            <div className="col-md-6 mb-2">
                                <span className="text-muted d-block small">NIP Guru:</span>
                                <strong>{pkgDetail?.nip_karyawan || nipKaryawan}</strong>
                            </div>
                        </div>
                        <div className="flex-1">
                            <div className="col-md-6 mb-2">
                                <span className="text-muted d-block small">Tanggal Penilaian:</span>
                                <strong>{pkgDetail?.tgl_tr_pkg ? new Date(pkgDetail.tgl_tr_pkg).toLocaleDateString("id-ID") : "-"}</strong>
                            </div>
                            <div className="col-md-6 mb-2">
                                <span className="text-muted d-block small">Nilai Akhir PKG:</span>
                                <Badge>
                                    {pkgDetail?.nilai_akhir_pkg_label || (pkgDetail?.nilai_akhir_pkg != null ? Number(pkgDetail.nilai_akhir_pkg).toFixed(1) : "-")}
                                </Badge>
                            </div>
                        </div>
                    </div>

                    {pkgDetail?.status_tr_pkg === "Ditolak" && pkgDetail?.alasan_penolakan && (
                        <div className="alert alert-danger py-2 px-3 mb-3 small">
                            <strong>Alasan Penolakan:</strong> {pkgDetail.alasan_penolakan}
                        </div>
                    )}

                    <div className="shadow-sm border-0 mb-3" style={{ borderRadius: "6px", overflow: "hidden" }}>
                        <div className="card-header bg-light py-2">
                            <h6 className="mb-0 fw-bold">Detail Kompetensi</h6>
                        </div>
                        <div style={{ maxHeight: "250px", overflowY: "auto" }}>
                            <table className="table table-striped table-sm mb-0 align-middle">
                                <thead>
                                    <tr className="table-light">
                                        <th className="px-3 py-2 text-center" style={{ width: "50px" }}>No</th>
                                        <th className="px-3 py-2">Kompetensi</th>
                                        <th className="px-3 py-2 text-center" style={{ width: "150px" }}>Nilai</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {Array.isArray(pkgDetail?.detail) && pkgDetail.detail.length > 0 ? (
                                        pkgDetail.detail.map((d, index) => (
                                            <tr key={d.id_dt_tr_pkg || index}>
                                                <td className="text-center px-3 py-2 text-muted">{index + 1}</td>
                                                <td className="px-3 py-2">
                                                    <div className="fw-semibold small">{d.nama_kompetensi || d.kompetensi?.nama_kompetensi_pkg || `-`}</div>
                                                    <div className="text-muted" style={{ fontSize: "10px" }}>{d.jenis_kompetensi || d.kompetensi?.jenis_kompetensi_pkg || `-`}</div>
                                                </td>
                                                <td className="text-center px-3 py-2">
                                                    <span className="badge bg-secondary px-2 py-1 small">
                                                        {d.nilai_kompetensi_pkg_label || getSkalaLabel(d.nilai_kompetensi_pkg)}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="3" className="text-center py-3 text-muted small">Rincian nilai tidak tersedia.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <FormTextarea
                        label="Catatan Evaluator"
                        value={pkgDetail?.catatan_evaluator || ""}
                        disabled
                        rows={3}
                    />
                </div>
            )}
        </Modal>
    );
}

export default DetailPkg;
