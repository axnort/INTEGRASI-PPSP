import Modal from "../ui/Modal.jsx";
import Button from "../ui/Button.jsx";
import DataTable from "../ui/DataTable.jsx";

const PelanggaranSiswaDetailModal = ({ isOpen, onClose, data, loading, canDelete, onDeleteHistory }) => {
    const siswa = data || {};
    const riwayat = Array.isArray(siswa.riwayat_pelanggaran) ? siswa.riwayat_pelanggaran : [];

    const columns = [
        {
            key: "row_number",
            label: "#",
            align: "center",
            render: (_, __, index) => index + 1,
        },
        {
            key: "NAMA_PELANGGARAN_SISWA",
            label: "Pelanggaran",
            render: (value) => <span className="fw-semibold">{value}</span>,
        },
        {
            key: "kategori_pelanggaran",
            label: "Kategori",
            render: (value) => value?.JENIS_PELANGGARAN || "-",
        },
        {
            key: "POIN_PELANGGARAN",
            label: "Poin",
            align: "center",
            render: (value) => <span className="badge text-bg-danger">{value}</span>,
        },
        {
            key: "tahun_ajaran",
            label: "Tahun Ajaran",
            render: (value) => value ? `${value.TA || value.KODE_TA}${value.SEMESTER ? ` - ${value.SEMESTER}` : ""}` : "-",
        },
        {
            key: "actions",
            label: "Aksi",
            sortable: false,
            align: "center",
            render: (_, item) => canDelete ? (
                <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    onClick={() => onDeleteHistory(item)}
                >
                    <i className="bi bi-trash me-1"></i>Hapus
                </button>
            ) : "-",
        },
    ];

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Detail Pelanggaran Siswa"
            size="xl"
            footer={<Button variant="secondary" onClick={onClose}>Tutup</Button>}
        >
            {loading ? (
                <div className="py-4 text-center text-muted">Memuat detail pelanggaran siswa...</div>
            ) : (
                <>
                    <div className="mb-3">
                        <h6 className="fw-bold mb-2">Identitas Siswa</h6>
                        <div className="border rounded bg-light p-3">
                            <div className="kesiswaan-detail-grid">
                                <div>
                                    <div className="small text-muted">Nama Siswa</div>
                                    <div className="fw-semibold">{siswa.NAMA_SISWA_TETAP || "-"}</div>
                                </div>
                                <div>
                                    <div className="small text-muted">NISN</div>
                                    <div className="fw-semibold">{siswa.NISN_SISWA || "-"}</div>
                                </div>
                                <div>
                                    <div className="small text-muted">Kelas</div>
                                    <div className="fw-semibold">{siswa.kelas?.KODE_KELAS || "-"}</div>
                                </div>
                                <div>
                                    <div className="small text-muted">Program Keahlian</div>
                                    <div className="fw-semibold">{siswa.JURUSAN || "-"}</div>
                                </div>
                                <div>
                                    <div className="small text-muted">Jumlah Pelanggaran</div>
                                    <div className="fw-semibold">{siswa.total_data_pelanggaran || 0}</div>
                                </div>
                                <div>
                                    <div className="small text-muted">Sisa Poin Pelanggaran</div>
                                    <div className="fw-bold text-danger">{siswa.sisa_poin_pelanggaran || 0}</div>
                                    {siswa.rekomendasi_surat?.label && (
                                        <span className="badge text-bg-danger mt-1">{siswa.rekomendasi_surat.label}</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    <style>
                        {`
                            .kesiswaan-detail-grid {
                                display: grid;
                                grid-template-columns: repeat(3, minmax(0, 1fr));
                                gap: 1rem 2rem;
                            }

                            @media (max-width: 767.98px) {
                                .kesiswaan-detail-grid {
                                    grid-template-columns: 1fr;
                                    gap: 0.75rem;
                                }
                            }
                        `}
                    </style>

                    <h6 className="fw-bold mb-2">Riwayat Pelanggaran</h6>
                    <DataTable
                        columns={columns}
                        data={riwayat}
                        loading={false}
                        emptyText="Belum ada riwayat pelanggaran."
                    />
                </>
            )}
        </Modal>
    );
};

export default PelanggaranSiswaDetailModal;
