import { formatDate } from "../ActorModuleUi.jsx";

const ReviewFields = ({ items, isEmptyValue }) => {
    const visibleItems = items.filter((item) => !isEmptyValue(item.value));

    if (!visibleItems.length) {
        return <div className="text-muted">Belum ada data yang diisi.</div>;
    }

    return (
        <div className="calon-siswa-review-fields">
            {visibleItems.map((item) => (
                <div className={item.fullWidth ? "calon-siswa-review-field is-wide" : "calon-siswa-review-field"} key={item.label}>
                    <div className="small text-muted fw-semibold text-uppercase">{item.label}</div>
                    <div className="fw-semibold mt-1">{item.value}</div>
                </div>
            ))}
        </div>
    );
};

const ReviewSubmitStep = ({
    form,
    dokumens,
    prestasis,
    jalurOptions,
    locked,
    agree,
    setAgree,
    setStep,
    previewDokumen,
    isEmptyValue,
    hasPrestasiValue,
    hasDocumentValue,
}) => {
    const selectedJalur = jalurOptions.find((item) => String(item.value) === String(form.JALUR_PENDAF))?.label;
    const filledPrestasis = prestasis.filter(hasPrestasiValue);
    const uploadedDokumens = dokumens.filter(hasDocumentValue);
    const dataDiriItems = [
        { label: "Nama Lengkap", value: form.NAMA_CALON },
        { label: "NISN", value: form.NISN_CALON },
        { label: "NIK", value: form.NIK_CALON },
        { label: "Email", value: form.EMAIL_CALON_SISWA },
        { label: "Tempat, Tanggal Lahir", value: `${form.TEMPAT_LAHIR_CALON || "-"}, ${formatDate(form.TGL_LAHIR_CALON)}` },
        { label: "Jenis Kelamin", value: form.GENDER_CALON },
        { label: "Agama", value: form.AGAMA_CALON },
        { label: "Golongan Darah", value: form.GOLDAR_CALON },
        { label: "Nomor HP", value: form.NO_HP_CALON },
        { label: "Alamat Jalan", value: form.ALAMAT_JALAN_CALON, fullWidth: true },
        { label: "RT", value: form.RT_CALON },
        { label: "RW", value: form.RW_CALON },
        { label: "Kelurahan", value: form.KELURAHAN_CALON },
        { label: "Kecamatan", value: form.KECAMATAN_CALON },
        { label: "Kota/Kabupaten", value: form.KOTA_KAB_CALON },
        { label: "Provinsi", value: form.PROVINSI_CALON },
        { label: "Kode Pos", value: form.KODE_POS_CALON },
        { label: "Status Tinggal", value: form.STATUS_TINGGAL },
        { label: "Jarak Rumah", value: form.JARAK_RUMAH },
        { label: "Jenis Transportasi", value: form.JENIS_TRANSPORTASI },
    ];
    const dataAkademikItems = [
        { label: "Jalur Pendaftaran", value: selectedJalur },
        { label: "Asal Sekolah", value: form.ASAL_SEKOLAH },
        { label: "Alamat Asal Sekolah", value: form.ALAMAT_ASAL_SEKOLAH, fullWidth: true },
        { label: "Akreditasi Sekolah Asal", value: form.STATUS_ASAL_SEKOLAH },
        { label: "Pilihan Prodi", value: form.PILIHAN_PRODI },
        { label: "Ukuran Baju", value: form.UKURAN_BAJU },
        { label: "Alasan Memilih Prodi", value: form.ALASAN_PRODI, fullWidth: true },
        { label: "Hobi", value: form.HOBI },
        { label: "Cita-cita", value: form.CITA_CITA },
        { label: "Organisasi Diikuti", value: form.ORGANISASI_DIIKUTI },
        { label: "Sumber Info", value: form.SUMBER_INFO },
        { label: "Alasan Daftar", value: form.ALASAN_DAFTAR, fullWidth: true },
        { label: "Orang yang Dihormati", value: form.ORANG_DIHORMATI },
    ];
    const dataOrangTuaItems = [
        { label: "Nama Ayah", value: form.NAMA_AYAH },
        { label: "Pekerjaan Ayah", value: form.PEKERJAAN_AYAH },
        { label: "Penghasilan Ayah", value: form.PENGHASILAN_AYAH },
        { label: "Nama Ibu", value: form.NAMA_IBU },
        { label: "Pekerjaan Ibu", value: form.PEKERJAAN_IBU },
        { label: "Penghasilan Ibu", value: form.PENGHASILAN_IBU },
        { label: "Nama Wali", value: form.NAMA_WALI },
        { label: "Pekerjaan Wali", value: form.PEKERJAAN_WALI },
        { label: "Jumlah Penghasilan Orang Tua", value: form.JUMLAH_PENGHASILAN_ORTU },
        { label: "Bayar SPS", value: form.BAYAR_SPS },
        { label: "Alamat Wali", value: form.ALAMAT_WALI, fullWidth: true },
    ];

    const reviewSection = (title, editStep, children) => (
        <section className="calon-siswa-review-section">
            <div className="d-flex align-items-center justify-content-between gap-3 mb-3">
                <h6 className="fw-bold mb-0">{title}</h6>
                {!locked && (
                    <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setStep(editStep)}>
                        <i className="bi bi-pencil-square me-1" />
                        Edit
                    </button>
                )}
            </div>
            <div className="calon-siswa-review-section-body">{children}</div>
        </section>
    );

    return (
        <div className="d-flex flex-column gap-3">
            <style>
                {`
                    .calon-siswa-review-layout {
                        display: grid;
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                        gap: 1rem;
                        align-items: start;
                    }

                    .calon-siswa-review-section {
                        min-width: 0;
                        max-height: 34rem;
                        display: flex;
                        flex-direction: column;
                        border: 1px solid #dee2e6;
                        border-radius: 8px;
                        background: #fff;
                        padding: 1.25rem;
                    }

                    .calon-siswa-review-section-body {
                        min-height: 0;
                        overflow-y: auto;
                        overflow-x: hidden;
                        padding-right: .25rem;
                    }

                    .calon-siswa-review-fields {
                        display: grid;
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                        gap: 1.25rem;
                    }

                    .calon-siswa-review-field.is-wide {
                        grid-column: 1 / -1;
                    }

                    .calon-siswa-review-list-item {
                        border: 1px solid #dee2e6;
                        border-radius: 6px;
                        background: #f8f9fa;
                        padding: .75rem 1rem;
                    }

                    .calon-siswa-review-score-table {
                        width: 100%;
                        min-width: 0;
                        table-layout: fixed;
                    }

                    .calon-siswa-review-score-table th:first-child,
                    .calon-siswa-review-score-table td:first-child {
                        width: 72%;
                    }

                    .calon-siswa-review-score-table th:last-child,
                    .calon-siswa-review-score-table td:last-child {
                        width: 28%;
                    }

                    @media (max-width: 991.98px) {
                        .calon-siswa-review-layout {
                            grid-template-columns: 1fr;
                        }

                        .calon-siswa-review-section {
                            max-height: none;
                        }
                    }

                    @media (max-width: 575.98px) {
                        .calon-siswa-review-fields {
                            grid-template-columns: 1fr;
                        }

                        .calon-siswa-review-field.is-wide {
                            grid-column: auto;
                        }
                    }
                `}
            </style>

            <div className="calon-siswa-review-layout">
                {reviewSection("Data Diri", 0, <ReviewFields items={dataDiriItems} isEmptyValue={isEmptyValue} />)}

                {reviewSection("Data Akademik", 2, (
                    <div className="d-flex flex-column gap-4">
                        <ReviewFields items={dataAkademikItems} isEmptyValue={isEmptyValue} />

                        <div>
                            <div className="fw-bold mb-2">Prestasi</div>
                            {filledPrestasis.length ? (
                                <div className="d-flex flex-column gap-2">
                                    {filledPrestasis.map((prestasi, index) => (
                                        <div className="calon-siswa-review-list-item" key={`${prestasi.JENIS_PRESTASI}-${prestasi.NAMA_PRESTASI}-${index}`}>
                                            <div className="fw-semibold">{prestasi.NAMA_PRESTASI}</div>
                                            <div className="small text-muted mt-1">{prestasi.JENIS_PRESTASI}</div>
                                        </div>
                                    ))}
                                </div>
                            ) : <div className="text-muted">Belum ada prestasi yang ditambahkan.</div>}
                        </div>

                        <div>
                            <div className="fw-bold mb-2">Nilai Mata Pelajaran</div>
                            <div className="border rounded overflow-hidden">
                                <table className="table table-sm mb-0 calon-siswa-review-score-table">
                                    <thead className="table-light">
                                        <tr>
                                            <th>Mata Pelajaran</th>
                                            <th className="text-end">Nilai</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {[
                                            ["Bahasa Indonesia", form.NILAI_BHS_INDO],
                                            ["Bahasa Inggris", form.NILAI_BHS_ING],
                                            ["Matematika", form.NILAI_MTK],
                                            ["IPA", form.NILAI_IPA],
                                        ].map(([label, value]) => (
                                            <tr key={label}>
                                                <td>{label}</td>
                                                <td className="text-end fw-semibold">{value || "-"}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                ))}

                {reviewSection("Data Orang Tua", 1, <ReviewFields items={dataOrangTuaItems} isEmptyValue={isEmptyValue} />)}

                {reviewSection("Dokumen Pendaftaran", 3, (
                    uploadedDokumens.length ? (
                        <div className="d-flex flex-column gap-2">
                            {uploadedDokumens.map((dokumen, index) => (
                                <div className="calon-siswa-review-list-item d-flex align-items-center justify-content-between gap-3" key={`${dokumen.NAMA_DOKUMEN}-${index}`}>
                                    <div className="min-w-0">
                                        <div className="fw-semibold">{dokumen.NAMA_DOKUMEN || `Dokumen ${index + 1}`}</div>
                                        <div className="small text-muted mt-1">{dokumen.JENIS_DOKUMEN || "-"}</div>
                                    </div>
                                    {(dokumen.id_dokumen || dokumen.FILE_DOKUMEN) && (
                                        <button type="button" className="btn btn-sm btn-outline-primary flex-shrink-0" onClick={() => previewDokumen(dokumen)}>
                                            <i className="bi bi-eye me-1" />
                                            Lihat
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : <div className="text-muted">Belum ada dokumen yang ditambahkan.</div>
                ))}
            </div>

            {!locked && (
                <>
                    <label className="border rounded bg-light p-3 d-flex align-items-start gap-3">
                        <input className="form-check-input mt-1 flex-shrink-0" type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                        <span>
                            Saya menyatakan bahwa seluruh data yang saya isikan dalam formulir ini adalah benar dan dapat dipertanggungjawabkan.
                            Apabila di kemudian hari ditemukan ketidaksesuaian data, saya bersedia menerima konsekuensi sesuai ketentuan yang berlaku.
                        </span>
                    </label>
                    <div className="alert alert-primary mb-0">
                        Pastikan data sudah benar sebelum dikirim. Formulir hanya bisa dikirim setelah bukti pembayaran diverifikasi oleh Tim PPDB.
                    </div>
                </>
            )}
        </div>
    );
};

export default ReviewSubmitStep;
