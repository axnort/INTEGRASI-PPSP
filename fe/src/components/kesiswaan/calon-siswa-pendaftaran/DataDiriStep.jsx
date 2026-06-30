import FormInput from "../../ui/FormInput.jsx";
import FormSelect from "../../ui/FormSelect.jsx";
import FormTextarea from "../../ui/FormTextarea.jsx";
import FieldGrid, { FieldCol } from "./FieldLayout.jsx";

const digitsOnly = (value, maxLength) => String(value ?? "").replace(/\D/g, "").slice(0, maxLength);

const DataDiriStep = ({
    form,
    errors,
    getError,
    updateForm,
    locked,
    loading,
    optionList,
    selectOptions,
    wilayahIds,
    provinsi,
    kota,
    kecamatan,
    kelurahan,
    selectProvinsi,
    selectKota,
    selectKecamatan,
    selectKelurahan,
}) => (
    <FieldGrid>
        <FieldCol><FormInput label="Nama Calon" required placeholder="Masukkan nama lengkap calon siswa" value={form.NAMA_CALON} error={getError(errors, "NAMA_CALON")} onChange={(e) => updateForm("NAMA_CALON", e.target.value)} disabled={locked} /></FieldCol>
        <FieldCol><FormInput label="NISN" required placeholder="Masukkan 10 digit NISN" value={form.NISN_CALON} error={getError(errors, "NISN_CALON")} onChange={(e) => updateForm("NISN_CALON", digitsOnly(e.target.value, 10))} disabled={locked} inputMode="numeric" maxLength={10} /></FieldCol>
        <FieldCol><FormInput label="NIK" required placeholder="Masukkan 16 digit NIK" value={form.NIK_CALON} error={getError(errors, "NIK_CALON")} onChange={(e) => updateForm("NIK_CALON", digitsOnly(e.target.value, 16))} disabled={locked} inputMode="numeric" maxLength={16} /></FieldCol>
        <FieldCol><FormInput label="Email" required type="email" placeholder="Contoh: nama@email.com" value={form.EMAIL_CALON_SISWA} error={getError(errors, "EMAIL_CALON_SISWA")} onChange={(e) => updateForm("EMAIL_CALON_SISWA", e.target.value)} disabled /></FieldCol>
        <FieldCol><FormInput label="Tempat Lahir" required placeholder="Contoh: Yogyakarta" value={form.TEMPAT_LAHIR_CALON} error={getError(errors, "TEMPAT_LAHIR_CALON")} onChange={(e) => updateForm("TEMPAT_LAHIR_CALON", e.target.value)} disabled={locked} /></FieldCol>
        <FieldCol><FormInput label="Tanggal Lahir" required type="date" value={form.TGL_LAHIR_CALON} error={getError(errors, "TGL_LAHIR_CALON")} onChange={(e) => updateForm("TGL_LAHIR_CALON", e.target.value)} disabled={locked} /></FieldCol>
        <FieldCol><FormSelect label="Jenis Kelamin" required placeholder="Pilih jenis kelamin" value={form.GENDER_CALON} options={optionList(selectOptions.GENDER_CALON)} error={getError(errors, "GENDER_CALON")} onChange={(e) => updateForm("GENDER_CALON", e.target.value)} disabled={locked} /></FieldCol>
        <FieldCol><FormSelect label="Agama" required placeholder="Pilih agama" value={form.AGAMA_CALON} options={optionList(selectOptions.AGAMA_CALON)} error={getError(errors, "AGAMA_CALON")} onChange={(e) => updateForm("AGAMA_CALON", e.target.value)} disabled={locked} /></FieldCol>
        <FieldCol><FormSelect label="Golongan Darah" placeholder="Pilih golongan darah" value={form.GOLDAR_CALON} options={optionList(selectOptions.GOLDAR_CALON)} error={getError(errors, "GOLDAR_CALON")} onChange={(e) => updateForm("GOLDAR_CALON", e.target.value)} disabled={locked} /></FieldCol>
        <FieldCol><FormInput label="Nomor HP" required placeholder="Contoh: 081234567890" value={form.NO_HP_CALON} error={getError(errors, "NO_HP_CALON")} onChange={(e) => updateForm("NO_HP_CALON", digitsOnly(e.target.value, 15))} disabled={locked} inputMode="numeric" maxLength={15} /></FieldCol>
        <FieldCol size="col-12"><FormTextarea label="Alamat Jalan" required placeholder="Masukkan nama jalan dan nomor rumah" value={form.ALAMAT_JALAN_CALON} error={getError(errors, "ALAMAT_JALAN_CALON")} onChange={(e) => updateForm("ALAMAT_JALAN_CALON", e.target.value)} disabled={locked} /></FieldCol>
        <FieldCol><FormInput label="RT" required placeholder="Contoh: 001" value={form.RT_CALON} error={getError(errors, "RT_CALON")} onChange={(e) => updateForm("RT_CALON", digitsOnly(e.target.value, 3))} disabled={locked} inputMode="numeric" maxLength={3} /></FieldCol>
        <FieldCol><FormInput label="RW" required placeholder="Contoh: 002" value={form.RW_CALON} error={getError(errors, "RW_CALON")} onChange={(e) => updateForm("RW_CALON", digitsOnly(e.target.value, 3))} disabled={locked} inputMode="numeric" maxLength={3} /></FieldCol>
        <FieldCol><FormSelect label="Provinsi" required value={wilayahIds.provinsi} options={provinsi.map((item) => ({ value: item.id_provinsi, label: item.nama_prov }))} error={getError(errors, "PROVINSI_CALON")} onChange={selectProvinsi} disabled={locked || loading} placeholder="Pilih provinsi" /></FieldCol>
        <FieldCol><FormSelect label="Kota/Kabupaten" required value={wilayahIds.kota} options={kota.map((item) => ({ value: item.id_kota_kab, label: item.nama_kota_kab }))} error={getError(errors, "KOTA_KAB_CALON")} onChange={selectKota} disabled={locked || !wilayahIds.provinsi} placeholder="Pilih kota/kabupaten" /></FieldCol>
        <FieldCol><FormSelect label="Kecamatan" required value={wilayahIds.kecamatan} options={kecamatan.map((item) => ({ value: item.id_kecamatan, label: item.nama_kec }))} error={getError(errors, "KECAMATAN_CALON")} onChange={selectKecamatan} disabled={locked || !wilayahIds.kota} placeholder="Pilih kecamatan" /></FieldCol>
        <FieldCol><FormSelect label="Kelurahan" required value={wilayahIds.kelurahan} options={kelurahan.map((item) => ({ value: item.id_kelurahan, label: item.nama_kel }))} error={getError(errors, "KELURAHAN_CALON")} onChange={selectKelurahan} disabled={locked || !wilayahIds.kecamatan} placeholder="Pilih kelurahan" /></FieldCol>
        <FieldCol><FormInput label="Kode Pos" required placeholder="Masukkan 5 digit kode pos" value={form.KODE_POS_CALON} error={getError(errors, "KODE_POS_CALON")} onChange={(e) => updateForm("KODE_POS_CALON", digitsOnly(e.target.value, 5))} disabled={locked} inputMode="numeric" maxLength={5} /></FieldCol>
        <FieldCol><FormInput label="Status Tinggal" required placeholder="Contoh: Bersama orang tua" value={form.STATUS_TINGGAL} error={getError(errors, "STATUS_TINGGAL")} onChange={(e) => updateForm("STATUS_TINGGAL", e.target.value)} disabled={locked} /></FieldCol>
        <FieldCol><FormInput label="Jarak Rumah" required placeholder="Contoh: 5 km" value={form.JARAK_RUMAH} error={getError(errors, "JARAK_RUMAH")} onChange={(e) => updateForm("JARAK_RUMAH", e.target.value)} disabled={locked} /></FieldCol>
        <FieldCol><FormInput label="Jenis Transportasi" placeholder="Contoh: Sepeda motor" value={form.JENIS_TRANSPORTASI} error={getError(errors, "JENIS_TRANSPORTASI")} onChange={(e) => updateForm("JENIS_TRANSPORTASI", e.target.value)} disabled={locked} /></FieldCol>
    </FieldGrid>
);

export default DataDiriStep;
