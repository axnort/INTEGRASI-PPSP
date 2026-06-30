import FormInput from "../../ui/FormInput.jsx";
import FormTextarea from "../../ui/FormTextarea.jsx";
import FieldGrid, { FieldCol } from "./FieldLayout.jsx";

const OrangTuaStep = ({ form, errors, getError, updateForm, locked }) => (
    <FieldGrid>
        <FieldCol><FormInput label="Nama Ayah" required placeholder="Masukkan nama lengkap ayah" value={form.NAMA_AYAH} error={getError(errors, "NAMA_AYAH")} onChange={(e) => updateForm("NAMA_AYAH", e.target.value)} disabled={locked} /></FieldCol>
        <FieldCol><FormInput label="Pekerjaan Ayah" required placeholder="Contoh: Karyawan swasta" value={form.PEKERJAAN_AYAH} error={getError(errors, "PEKERJAAN_AYAH")} onChange={(e) => updateForm("PEKERJAAN_AYAH", e.target.value)} disabled={locked} /></FieldCol>
        <FieldCol><FormInput label="Penghasilan Ayah" required type="number" placeholder="Contoh: 5000000" value={form.PENGHASILAN_AYAH} error={getError(errors, "PENGHASILAN_AYAH")} onChange={(e) => updateForm("PENGHASILAN_AYAH", e.target.value)} disabled={locked} /></FieldCol>
        <FieldCol><FormInput label="Nama Ibu" required placeholder="Masukkan nama lengkap ibu" value={form.NAMA_IBU} error={getError(errors, "NAMA_IBU")} onChange={(e) => updateForm("NAMA_IBU", e.target.value)} disabled={locked} /></FieldCol>
        <FieldCol><FormInput label="Pekerjaan Ibu" required placeholder="Contoh: Wiraswasta" value={form.PEKERJAAN_IBU} error={getError(errors, "PEKERJAAN_IBU")} onChange={(e) => updateForm("PEKERJAAN_IBU", e.target.value)} disabled={locked} /></FieldCol>
        <FieldCol><FormInput label="Penghasilan Ibu" required type="number" placeholder="Contoh: 3000000" value={form.PENGHASILAN_IBU} error={getError(errors, "PENGHASILAN_IBU")} onChange={(e) => updateForm("PENGHASILAN_IBU", e.target.value)} disabled={locked} /></FieldCol>
        <FieldCol><FormInput label="Nama Wali" placeholder="Masukkan nama lengkap wali" value={form.NAMA_WALI} error={getError(errors, "NAMA_WALI")} onChange={(e) => updateForm("NAMA_WALI", e.target.value)} disabled={locked} /></FieldCol>
        <FieldCol><FormInput label="Pekerjaan Wali" placeholder="Contoh: Pegawai negeri sipil" value={form.PEKERJAAN_WALI} error={getError(errors, "PEKERJAAN_WALI")} onChange={(e) => updateForm("PEKERJAAN_WALI", e.target.value)} disabled={locked} /></FieldCol>
        <FieldCol size="col-12"><FormTextarea label="Alamat Wali" placeholder="Masukkan alamat lengkap wali" value={form.ALAMAT_WALI} error={getError(errors, "ALAMAT_WALI")} onChange={(e) => updateForm("ALAMAT_WALI", e.target.value)} disabled={locked} /></FieldCol>
        <FieldCol><FormInput label="Jumlah Penghasilan Orang Tua" required type="number" placeholder="Contoh: 8000000" value={form.JUMLAH_PENGHASILAN_ORTU} error={getError(errors, "JUMLAH_PENGHASILAN_ORTU")} onChange={(e) => updateForm("JUMLAH_PENGHASILAN_ORTU", e.target.value)} disabled={locked} /></FieldCol>
        <FieldCol><FormInput label="Bayar SPS" required type="number" placeholder="Masukkan nominal kesanggupan SPS" value={form.BAYAR_SPS} error={getError(errors, "BAYAR_SPS")} onChange={(e) => updateForm("BAYAR_SPS", e.target.value)} disabled={locked} /></FieldCol>
    </FieldGrid>
);

export default OrangTuaStep;
