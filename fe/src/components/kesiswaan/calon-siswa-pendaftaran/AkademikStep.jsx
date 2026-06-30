import FormInput from "../../ui/FormInput.jsx";
import FormSelect from "../../ui/FormSelect.jsx";
import FormTextarea from "../../ui/FormTextarea.jsx";
import FieldGrid, { FieldCol } from "./FieldLayout.jsx";

const AkademikStep = ({
    form,
    errors,
    getError,
    updateForm,
    locked,
    optionList,
    selectOptions,
    jalurOptions,
    programOptions,
    prestasis,
    updatePrestasi,
    removePrestasi,
    addPrestasi,
}) => (
    <div className="d-flex flex-column gap-3">
        <FieldGrid>
            <FieldCol><FormSelect label="Jalur Pendaftaran" required placeholder="Pilih jalur pendaftaran" value={form.JALUR_PENDAF} options={jalurOptions} error={getError(errors, "JALUR_PENDAF")} onChange={(e) => updateForm("JALUR_PENDAF", e.target.value)} disabled={locked} /></FieldCol>
            <FieldCol><FormInput label="Asal Sekolah" required placeholder="Masukkan nama sekolah asal" value={form.ASAL_SEKOLAH} error={getError(errors, "ASAL_SEKOLAH")} onChange={(e) => updateForm("ASAL_SEKOLAH", e.target.value)} disabled={locked} /></FieldCol>
            <FieldCol size="col-12"><FormTextarea label="Alamat Asal Sekolah" required placeholder="Masukkan alamat lengkap sekolah asal" value={form.ALAMAT_ASAL_SEKOLAH} error={getError(errors, "ALAMAT_ASAL_SEKOLAH")} onChange={(e) => updateForm("ALAMAT_ASAL_SEKOLAH", e.target.value)} disabled={locked} /></FieldCol>
            <FieldCol><FormSelect label="Akreditasi Sekolah Asal" required placeholder="Pilih akreditasi sekolah" value={form.STATUS_ASAL_SEKOLAH} options={optionList(selectOptions.STATUS_ASAL_SEKOLAH)} error={getError(errors, "STATUS_ASAL_SEKOLAH")} onChange={(e) => updateForm("STATUS_ASAL_SEKOLAH", e.target.value)} disabled={locked} /></FieldCol>
            <FieldCol><FormInput label="Nilai Bahasa Indonesia" required type="number" placeholder="Contoh: 85" value={form.NILAI_BHS_INDO} error={getError(errors, "NILAI_BHS_INDO")} onChange={(e) => updateForm("NILAI_BHS_INDO", e.target.value)} disabled={locked} /></FieldCol>
            <FieldCol><FormInput label="Nilai Bahasa Inggris" required type="number" placeholder="Contoh: 85" value={form.NILAI_BHS_ING} error={getError(errors, "NILAI_BHS_ING")} onChange={(e) => updateForm("NILAI_BHS_ING", e.target.value)} disabled={locked} /></FieldCol>
            <FieldCol><FormInput label="Nilai Matematika" required type="number" placeholder="Contoh: 85" value={form.NILAI_MTK} error={getError(errors, "NILAI_MTK")} onChange={(e) => updateForm("NILAI_MTK", e.target.value)} disabled={locked} /></FieldCol>
            <FieldCol><FormInput label="Nilai IPA" required type="number" placeholder="Contoh: 85" value={form.NILAI_IPA} error={getError(errors, "NILAI_IPA")} onChange={(e) => updateForm("NILAI_IPA", e.target.value)} disabled={locked} /></FieldCol>
            <FieldCol><FormSelect label="Program Keahlian" required placeholder="Pilih program keahlian" value={form.PILIHAN_PRODI} options={programOptions} error={getError(errors, "PILIHAN_PRODI")} onChange={(e) => updateForm("PILIHAN_PRODI", e.target.value)} disabled={locked} /></FieldCol>
            <FieldCol><FormSelect label="Ukuran Baju" required placeholder="Pilih ukuran baju" value={form.UKURAN_BAJU} options={optionList(selectOptions.UKURAN_BAJU)} error={getError(errors, "UKURAN_BAJU")} onChange={(e) => updateForm("UKURAN_BAJU", e.target.value)} disabled={locked} /></FieldCol>
            <FieldCol size="col-12"><FormTextarea label="Alasan Memilih Prodi" required placeholder="Jelaskan alasan memilih program keahlian tersebut" value={form.ALASAN_PRODI} error={getError(errors, "ALASAN_PRODI")} onChange={(e) => updateForm("ALASAN_PRODI", e.target.value)} disabled={locked} /></FieldCol>
            <FieldCol><FormInput label="Hobi" required placeholder="Contoh: Membaca dan olahraga" value={form.HOBI} error={getError(errors, "HOBI")} onChange={(e) => updateForm("HOBI", e.target.value)} disabled={locked} /></FieldCol>
            <FieldCol><FormInput label="Cita-cita" required placeholder="Contoh: Pengusaha" value={form.CITA_CITA} error={getError(errors, "CITA_CITA")} onChange={(e) => updateForm("CITA_CITA", e.target.value)} disabled={locked} /></FieldCol>
            <FieldCol><FormInput label="Organisasi Diikuti" placeholder="Contoh: OSIS, Pramuka" value={form.ORGANISASI_DIIKUTI} error={getError(errors, "ORGANISASI_DIIKUTI")} onChange={(e) => updateForm("ORGANISASI_DIIKUTI", e.target.value)} disabled={locked} /></FieldCol>
            <FieldCol><FormInput label="Sumber Info" required placeholder="Contoh: Media sosial sekolah" value={form.SUMBER_INFO} error={getError(errors, "SUMBER_INFO")} onChange={(e) => updateForm("SUMBER_INFO", e.target.value)} disabled={locked} /></FieldCol>
            <FieldCol size="col-12"><FormTextarea label="Alasan Daftar" required placeholder="Jelaskan alasan mendaftar di sekolah ini" value={form.ALASAN_DAFTAR} error={getError(errors, "ALASAN_DAFTAR")} onChange={(e) => updateForm("ALASAN_DAFTAR", e.target.value)} disabled={locked} /></FieldCol>
            <FieldCol><FormInput label="Orang yang Dihormati" placeholder="Contoh: Orang tua" value={form.ORANG_DIHORMATI} error={getError(errors, "ORANG_DIHORMATI")} onChange={(e) => updateForm("ORANG_DIHORMATI", e.target.value)} disabled={locked} /></FieldCol>
        </FieldGrid>

        <div>
            <div className="mb-3">
                <h6 className="fw-bold mb-1">Prestasi</h6>
                <p className="text-muted mb-0">Isi jika calon siswa memiliki lebih dari satu prestasi.</p>
            </div>
            <div className="d-flex flex-column gap-3">
                {prestasis.map((prestasi, index) => (
                    <div className="border rounded bg-light p-3" key={index}>
                        <div className="d-flex justify-content-between align-items-center gap-3 mb-3">
                            <h6 className="fw-bold mb-0">Prestasi {index + 1}</h6>
                            {!locked && (
                                <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removePrestasi(index)}>
                                    <i className="bi bi-trash me-1" />
                                    Hapus
                                </button>
                            )}
                        </div>
                        <div className="calon-siswa-prestasi-grid">
                            <div>
                                <FormSelect label="Jenis Prestasi" placeholder="Pilih jenis prestasi" value={prestasi.JENIS_PRESTASI} options={optionList(selectOptions.JENIS_PRESTASI)} error={getError(errors, `prestasi.${index}.JENIS_PRESTASI`)} onChange={(e) => updatePrestasi(index, "JENIS_PRESTASI", e.target.value)} disabled={locked} />
                            </div>
                            <div>
                                <FormInput label="Nama Prestasi" placeholder="Contoh: Juara 1 Lomba Matematika" value={prestasi.NAMA_PRESTASI} error={getError(errors, `prestasi.${index}.NAMA_PRESTASI`)} onChange={(e) => updatePrestasi(index, "NAMA_PRESTASI", e.target.value)} disabled={locked} />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
            {!locked && (
                <button type="button" className="btn btn-primary mt-3" onClick={addPrestasi}>
                    <i className="bi bi-plus-lg me-1" />
                    Tambah Prestasi
                </button>
            )}
        </div>
    </div>
);

export default AkademikStep;
