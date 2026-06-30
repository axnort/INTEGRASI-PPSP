import FormInput from "../../ui/FormInput.jsx";

const DokumenStep = ({
    dokumens,
    errors,
    getError,
    locked,
    documentRejected,
    isDokumenDitolak,
    updateDokumen,
    removeDokumen,
    addDokumen,
    previewDokumen,
}) => {
    const canAddRapotSemester2 = !locked && !dokumens.some((dokumen) => (
        !dokumen.isRequiredPreset && dokumen.JENIS_DOKUMEN === "Rapot (2 semester akhir)"
    ));

    return (
    <div className="d-flex flex-column gap-3">
        {getError(errors, "dokumen") && (
            <div className="alert alert-danger py-2 mb-0">
                {getError(errors, "dokumen")}
            </div>
        )}
        {dokumens.map((dokumen, index) => {
            const dokumenDitolak = isDokumenDitolak?.(dokumen) || false;
            const isNewDokumen = !dokumen.id_dokumen && !dokumen.LINK_DOKUMEN_CALON_EXISTING;
            const itemLocked = locked || (documentRejected && !dokumenDitolak && !isNewDokumen);
            const canRemove = !itemLocked && !dokumen.isRequiredPreset;

            return (
            <div className="border rounded bg-light p-3" key={index}>
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <div className="fw-bold">Dokumen {index + 1}</div>
                    {canRemove && (
                        <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeDokumen(index)}>
                            <i className="bi bi-trash me-1" />
                            Hapus
                        </button>
                    )}
                </div>
                <div className="calon-siswa-dokumen-grid">
                    <div>
                        <FormInput label="Nama Dokumen" required placeholder="Contoh: Rapor Semester 1" value={dokumen.NAMA_DOKUMEN} error={getError(errors, `dokumen.${index}.NAMA_DOKUMEN`)} onChange={(e) => updateDokumen(index, "NAMA_DOKUMEN", e.target.value)} disabled={itemLocked} />
                    </div>
                    <div>
                        <FormInput label="Jenis Dokumen" required value={dokumen.JENIS_DOKUMEN} error={getError(errors, `dokumen.${index}.JENIS_DOKUMEN`)} onChange={(e) => updateDokumen(index, "JENIS_DOKUMEN", e.target.value)} disabled />
                    </div>
                    <div className="calon-siswa-field-col-full">
                        <label className="form-label">File Dokumen <span className="text-danger">*</span></label>
                        <input
                            type="file"
                            className={`form-control ${getError(errors, `dokumen.${index}.FILE_DOKUMEN`) ? "is-invalid" : ""}`}
                            accept={dokumen.JENIS_DOKUMEN === "Pas Foto" ? "image/jpeg,image/png,.jpg,.jpeg,.png" : "application/pdf,.pdf"}
                            disabled={itemLocked}
                            onChange={(event) => updateDokumen(index, "FILE_DOKUMEN", event.target.files?.[0] || null)}
                        />
                        {getError(errors, `dokumen.${index}.FILE_DOKUMEN`) && <div className="invalid-feedback">{getError(errors, `dokumen.${index}.FILE_DOKUMEN`)}</div>}
                        <div className="form-text">{dokumen.JENIS_DOKUMEN === "Pas Foto" ? "JPG/PNG maksimal 2 MB." : "PDF maksimal 2 MB."}</div>
                    </div>
                </div>
                {(dokumen.id_dokumen || dokumen.FILE_DOKUMEN) && (
                    <button type="button" className="btn btn-sm btn-outline-primary mt-2" onClick={() => previewDokumen(dokumen)}>
                        <i className="bi bi-eye me-1" />
                        Lihat Dokumen
                    </button>
                )}
            </div>
            );
        })}
        {canAddRapotSemester2 && (
            <button type="button" className="btn btn-primary align-self-start" onClick={addDokumen}>
                <i className="bi bi-plus-lg me-1" />
                Tambah Rapot Semester 2
            </button>
        )}
    </div>
    );
};

export default DokumenStep;
