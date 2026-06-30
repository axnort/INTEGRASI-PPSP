function DetailPresensiKaryawanModal({ isOpen, onClose, data }) {
    if (!isOpen || !data) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Detail Presensi Karyawan</h2>
                    <button className="modal-close" onClick={onClose}>&times;</button>
                </div>

                <div className="modal-body">
                    <div className="detail-group">
                        <div className="detail-item">
                            <label>Nama Karyawan</label>
                            <p>{data.karyawan?.nama_karyawan || "-"}</p>
                        </div>
                        <div className="detail-item">
                            <label>NIP</label>
                            <p>{data.nip_karyawan || "-"}</p>
                        </div>
                    </div>

                    <div className="detail-group">
                        <div className="detail-item">
                            <label>Tanggal Masuk</label>
                            <p>{data.tgl_masuk || "-"}</p>
                        </div>
                        <div className="detail-item">
                            <label>Jam Masuk</label>
                            <p>{data.jam_masuk || "-"}</p>
                        </div>
                    </div>

                    <div className="detail-group">
                        <div className="detail-item">
                            <label>Jam Keluar</label>
                            <p>{data.jam_keluar || "-"}</p>
                        </div>
                        <div className="detail-item">
                            <label>Status Presensi</label>
                            <p className="badge">{data.status_presensi_karyawan || "-"}</p>
                        </div>
                    </div>

                    <div className="detail-group">
                        <div className="detail-item">
                            <label>Dibuat Pada</label>
                            <p>{new Date(data.created_at).toLocaleString("id-ID") || "-"}</p>
                        </div>
                        <div className="detail-item">
                            <label>Diubah Pada</label>
                            <p>{new Date(data.updated_at).toLocaleString("id-ID") || "-"}</p>
                        </div>
                    </div>
                </div>

                <div className="modal-actions">
                    <button type="button" className="btn btn-secondary" onClick={onClose}>
                        Tutup
                    </button>
                </div>
            </div>
        </div>
    );
}

export default DetailPresensiKaryawanModal;
