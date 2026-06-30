import React from "react";
import FormInput from "../../ui/FormInput.jsx";
import FormSelect from "../../ui/FormSelect.jsx";
import Button from "../../ui/Button.jsx";

export default function KelasForm({
  form = {},
  errors = {},
  tingkatOptions = [],
  programKeahlianOptions = [],
  waliKelasOptions = [],
  selectedStudents = [],
  tahunAjaranLabel = "-",
  selectedProgramLabel = "-",
  onFieldChange = () => {},
  onRemoveStudent = () => {},
  onSave = () => {},
  onCancel = () => {},
  submitLoading = false,
  loading = false,
  children,
}) {
  return (
    <div className="space-y-4">
      <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end mb-3">
        <Button onClick={onSave} disabled={submitLoading || loading} variant="primary">
          {submitLoading ? "Menyimpan..." : "Simpan"}
        </Button>
        <Button onClick={onCancel} variant="danger" disabled={submitLoading}>
          Batal
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-7">
          <div className="card shadow-sm border border-slate-200 h-full">
            <div className="card-header bg-light">
              <h5 className="card-title mb-0">Identitas Kelas</h5>
            </div>
            <div className="card-body">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-start">
                <FormSelect
                  label="Tingkat"
                  required
                  value={form.ID_TINGKAT || ""}
                  onChange={(event) => onFieldChange("ID_TINGKAT", event.target.value)}
                  options={tingkatOptions}
                  error={errors.ID_TINGKAT}
                  placeholder="Pilih tingkat"
                  wrapperClassName="mb-0"
                />
                <FormSelect
                  label="Program Keahlian"
                  required
                  value={form.ID_PROG_KEAHLIAN || ""}
                  onChange={(event) => onFieldChange("ID_PROG_KEAHLIAN", event.target.value)}
                  options={programKeahlianOptions}
                  error={errors.ID_PROG_KEAHLIAN}
                  placeholder="Pilih program keahlian"
                  wrapperClassName="mb-0"
                />
                <div className="md:col-span-2">
                  <div className="text-muted small mt-1">
                    Siswa akan difilter berdasarkan program keahlian: <span className="fw-semibold">{selectedProgramLabel || "-"}</span>
                  </div>
                </div>
                <FormInput
                  label="Kode Kelas"
                  required
                  value={form.KODE_KELAS || ""}
                  onChange={(event) => onFieldChange("KODE_KELAS", event.target.value.toUpperCase())}
                  error={errors.KODE_KELAS}
                  placeholder="Contoh: X1"
                  maxLength={3}
                  wrapperClassName="mb-0"
                />
                <FormInput
                  label="Kuota Kelas"
                  required
                  type="number"
                  min={1}
                  value={form.KUOTA_KELAS || ""}
                  onChange={(event) => onFieldChange("KUOTA_KELAS", event.target.value)}
                  error={errors.KUOTA_KELAS}
                  placeholder="Masukkan kuota kelas"
                  wrapperClassName="mb-0"
                />
                <FormSelect
                  label="Wali Kelas"
                  required
                  value={form.NIP_KARYAWAN || ""}
                  onChange={(event) => onFieldChange("NIP_KARYAWAN", event.target.value)}
                  options={waliKelasOptions}
                  error={errors.NIP_KARYAWAN}
                  placeholder="Pilih wali kelas"
                  wrapperClassName="mb-0"
                />
                <FormInput
                  label="No SK Wali Kelas"
                  required
                  value={form.NO_SK_JABATAN || ""}
                  onChange={(event) => onFieldChange("NO_SK_JABATAN", event.target.value)}
                  error={errors.NO_SK_JABATAN}
                  placeholder="Contoh: 421/SEK/2026"
                  maxLength={100}
                  wrapperClassName="mb-0"
                />
                <FormInput
                  label="Tanggal Selesai Jabatan"
                  required
                  type="date"
                  value={form.TGL_SELESAI_JABATAN || ""}
                  onChange={(event) => onFieldChange("TGL_SELESAI_JABATAN", event.target.value)}
                  error={errors.TGL_SELESAI_JABATAN}
                  wrapperClassName="mb-0"
                />
                <div className="md:col-span-2">
                  <FormInput
                    label="Tahun Ajaran Aktif"
                    value={tahunAjaranLabel}
                    disabled
                    readOnly
                    helperText="Siswa yang dipilih akan ditempatkan pada tahun ajaran aktif ini."
                    wrapperClassName="mb-0"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-5">
          <div className="card shadow-sm border border-slate-200 h-full" style={{ minHeight: "220px" }}>
            <div className="card-header bg-light">
              <h5 className="card-title mb-0">Daftar Siswa Terpilih</h5>
            </div>
            <div className="card-body p-0 overflow-y-auto overflow-x-hidden" style={{ maxHeight: "320px" }}>
              <table className="table table-striped table-sm mb-0" style={{ tableLayout: "fixed", width: "100%" }}>
                <thead className="table-light sticky-top">
                  <tr>
                    <th className="px-1 py-1 text-center" style={{ width: "40px" }}>No</th>
                    <th className="px-2 py-1 text-start">Nama</th>
                    <th className="px-2 py-1 text-start" style={{ width: "110px" }}>NISN</th>
                    <th className="px-1 py-1 text-center" style={{ width: "45px" }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedStudents.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="text-center py-3 text-muted">
                        Belum ada siswa terpilih
                      </td>
                    </tr>
                  ) : (
                    selectedStudents.map((student, index) => {
                      const studentId = student.ID_SISWA_TETAP || student.siswa?.ID_SISWA_TETAP || index;
                      return (
                        <tr key={studentId}>
                          <td className="px-1 py-1.5 text-center align-middle">{index + 1}</td>
                          <td className="px-2 py-1.5 align-middle text-start">
                            <div className="truncate block" title={student.NAMA_SISWA_TETAP || student.siswa?.NAMA_SISWA_TETAP || "-"}>
                              {student.NAMA_SISWA_TETAP || student.siswa?.NAMA_SISWA_TETAP || "-"}
                            </div>
                          </td>
                          <td className="px-2 py-1.5 align-middle text-start text-muted">
                            <div className="truncate block" title={student.NISN_SISWA || student.siswa?.NISN_SISWA || "-"}>
                              {student.NISN_SISWA || student.siswa?.NISN_SISWA || "-"}
                            </div>
                          </td>
                          <td className="px-1 py-1.5 text-center align-middle">
                            <button
                              type="button"
                              onClick={() => onRemoveStudent(studentId)}
                              className="btn btn-link text-danger p-0"
                              title="Hapus"
                            >
                            <svg
                              className="w-5 h-5 inline"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              style={{ width: "1.2rem", height: "1.2rem" }}
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4">{children}</div>
    </div>
  );
}
