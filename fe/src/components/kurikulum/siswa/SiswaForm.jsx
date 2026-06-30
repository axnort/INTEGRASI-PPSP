import FormInput from "../../../components/ui/FormInput.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";

export default function SiswaForm({
    values,
    onChange,
    errors = {},
    tahunAjaranOptions = [],
    programKeahlianOptions = [],
    provinsiOptions = [],
    kotaOptions = [],
    kecamatanOptions = [],
    kelurahanOptions = [],
    wilayahIds = {
        provinsi: "",
        kota: "",
        kecamatan: "",
        kelurahan: "",
    },
    selectProvinsi,
    selectKota,
    selectKecamatan,
    selectKelurahan,
    activeTahunAjaran = null,
    isEdit = false,
}) {
    return (
        <div className="row g-3">
            <div className="col-12">
                <div className="border rounded-3 p-3">
                    <div className="fw-semibold mb-3">Identitas Utama</div>
                    <div className="row g-3">
                        <div className="col-md-4">
                            <FormInput label="NISN" required value={values.NISN_SISWA} onChange={(e) => onChange("NISN_SISWA", e.target.value)} error={errors.NISN_SISWA} />
                        </div>
                        <div className="col-md-8">
                            <FormInput label="Nama Siswa" required value={values.NAMA_SISWA_TETAP} onChange={(e) => onChange("NAMA_SISWA_TETAP", e.target.value)} error={errors.NAMA_SISWA_TETAP} />
                        </div>
                        <div className="col-md-4">
                            <FormSelect label="Tahun Ajaran" value={values.KODE_TA} onChange={(e) => onChange("KODE_TA", e.target.value)} options={[{ value: "", label: "Pilih tahun ajaran" }, ...tahunAjaranOptions]} />
                        </div>
                        <div className="col-md-4">
                            <FormSelect label="Program Keahlian" value={values.ID_PROG_KEAHLIAN} onChange={(e) => onChange("ID_PROG_KEAHLIAN", e.target.value)} options={[{ value: "", label: "Pilih program keahlian" }, ...programKeahlianOptions]} />
                        </div>
                        <div className="col-md-4">
                            <FormInput label="Kode Calon Siswa" value={values.KODE_CALON_SISWA} onChange={(e) => onChange("KODE_CALON_SISWA", e.target.value)} />
                        </div>
                        <div className="col-md-4">
                            <FormInput label="ID Pendaftaran" type="number" value={values.ID_PENDAFTARAN} onChange={(e) => onChange("ID_PENDAFTARAN", e.target.value)} />
                        </div>
                        <div className="col-md-4">
                            <FormInput label="Tanggal Lahir" type="date" value={values.TGL_LAHIR_SISWA} onChange={(e) => onChange("TGL_LAHIR_SISWA", e.target.value)} />
                        </div>
                        <div className="col-md-4">
                            <FormInput label="Tempat Lahir" value={values.TEMPAT_LAHIR_SISWA} onChange={(e) => onChange("TEMPAT_LAHIR_SISWA", e.target.value)} />
                        </div>
                        <div className="col-md-4">
                            <FormSelect label="Gender" value={values.GENDER_SISWA} onChange={(e) => onChange("GENDER_SISWA", e.target.value)} options={[{ value: "", label: "Pilih gender" }, { value: "L", label: "Laki-laki" }, { value: "P", label: "Perempuan" }]} />
                        </div>
                        <div className="col-md-4">
                            <FormInput label="Golongan Darah" value={values.GOLDAR_SISWA} onChange={(e) => onChange("GOLDAR_SISWA", e.target.value)} />
                        </div>
                        <div className="col-md-4">
                            <FormInput label="No HP" value={values.NO_HP_SISWA} onChange={(e) => onChange("NO_HP_SISWA", e.target.value)} />
                        </div>
                        <div className="col-md-4">
                            <FormInput label="Email" type="email" value={values.EMAIL_SISWA} onChange={(e) => onChange("EMAIL_SISWA", e.target.value)} />
                        </div>
                        <div className="col-md-4">
                            <FormInput label="NIK" value={values.NIK_SISWA} onChange={(e) => onChange("NIK_SISWA", e.target.value)} />
                        </div>
                        <div className="col-md-4">
                            <FormInput label="Tahun Lulus" value={values.TAHUN_LULUS} onChange={(e) => onChange("TAHUN_LULUS", e.target.value)} />
                        </div>
                        <div className="col-md-4">
                            <FormInput label="Password" type="password" required={!isEdit} value={values.PASSWORD_SISWA} onChange={(e) => onChange("PASSWORD_SISWA", e.target.value)} error={errors.PASSWORD_SISWA} helperText={isEdit ? "Kosongkan jika password tidak diubah." : undefined} />
                        </div>
                    </div>
                </div>
            </div>

            <div className="col-12">
                <div className="border rounded-3 p-3">
                    <div className="fw-semibold mb-3">Alamat</div>
                    <div className="row g-3">
                        <div className="col-md-8">
                            <FormInput
                                label="Alamat Jalan"
                                value={values.ALAMAT_JALAN_SISWA}
                                onChange={(e) => onChange("ALAMAT_JALAN_SISWA", e.target.value)}
                                placeholder="Masukkan nama jalan dan nomor rumah"
                                required
                            />
                        </div>
                        <div className="col-md-2">
                            <FormInput
                                label="RT"
                                value={values.RT_SISWA}
                                onChange={(e) => onChange("RT_SISWA", e.target.value)}
                                placeholder="Contoh: 001"
                                required
                                maxLength={3}
                                inputMode="numeric"
                            />
                        </div>
                        <div className="col-md-2">
                            <FormInput
                                label="RW"
                                value={values.RW_SISWA}
                                onChange={(e) => onChange("RW_SISWA", e.target.value)}
                                placeholder="Contoh: 002"
                                required
                                maxLength={3}
                                inputMode="numeric"
                            />
                        </div>
                        <div className="col-md-4">
                            <FormSelect
                                label="Provinsi"
                                value={wilayahIds.provinsi}
                                onChange={selectProvinsi}
                                options={provinsiOptions}
                                placeholder="Pilih provinsi"
                                required
                            />
                        </div>
                        <div className="col-md-4">
                            <FormSelect
                                label="Kota/Kabupaten"
                                value={wilayahIds.kota}
                                onChange={selectKota}
                                options={kotaOptions}
                                placeholder="Pilih kota/kabupaten"
                                required
                                disabled={!wilayahIds.provinsi}
                            />
                        </div>
                        <div className="col-md-4">
                            <FormSelect
                                label="Kecamatan"
                                value={wilayahIds.kecamatan}
                                onChange={selectKecamatan}
                                options={kecamatanOptions}
                                placeholder="Pilih kecamatan"
                                required
                                disabled={!wilayahIds.kota}
                            />
                        </div>
                        <div className="col-md-4">
                            <FormSelect
                                label="Kelurahan"
                                value={wilayahIds.kelurahan}
                                onChange={selectKelurahan}
                                options={kelurahanOptions}
                                placeholder="Pilih kelurahan"
                                required
                                disabled={!wilayahIds.kecamatan}
                            />
                        </div>
                        <div className="col-md-4">
                            <FormInput
                                label="Kode Pos"
                                value={values.KODE_POS_SISWA}
                                onChange={(e) => onChange("KODE_POS_SISWA", e.target.value)}
                                placeholder="Masukkan 5 digit kode pos"
                                required
                                maxLength={5}
                                inputMode="numeric"
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className="col-12">
                <div className="border rounded-3 p-3">
                    <div className="fw-semibold mb-3">Data Orang Tua / Wali</div>
                    <div className="row g-3">
                        <div className="col-md-4"><FormInput label="Nama Ayah" value={values.NAMA_AYAH_SISWA} onChange={(e) => onChange("NAMA_AYAH_SISWA", e.target.value)} /></div>
                        <div className="col-md-4"><FormInput label="Pekerjaan Ayah" value={values.PEKERJAAN_AYAH_SISWA} onChange={(e) => onChange("PEKERJAAN_AYAH_SISWA", e.target.value)} /></div>
                        <div className="col-md-4"><FormInput label="Nama Ibu" value={values.NAMA_IBU_SISWA} onChange={(e) => onChange("NAMA_IBU_SISWA", e.target.value)} /></div>
                        <div className="col-md-4"><FormInput label="Pekerjaan Ibu" value={values.PEKERJAAN_IBU_SISWA} onChange={(e) => onChange("PEKERJAAN_IBU_SISWA", e.target.value)} /></div>
                        <div className="col-md-4"><FormInput label="Nama Wali" value={values.NAMA_WALI_SISWA} onChange={(e) => onChange("NAMA_WALI_SISWA", e.target.value)} /></div>
                        <div className="col-md-4"><FormInput label="Pekerjaan Wali" value={values.PEKERJAAN_WALI_SISWA} onChange={(e) => onChange("PEKERJAAN_WALI_SISWA", e.target.value)} /></div>
                    </div>
                </div>
            </div>

            {!isEdit && activeTahunAjaran ? (
                <div className="col-12">
                    <div className="alert alert-info mb-0">
                        Tahun ajaran aktif: {activeTahunAjaran.TA || "-"} {activeTahunAjaran.SEMESTER ? `- ${activeTahunAjaran.SEMESTER}` : ""}
                    </div>
                </div>
            ) : null}
        </div>
    );
}
