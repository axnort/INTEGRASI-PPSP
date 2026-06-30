
import React from "react";
import FormSelect from "../../ui/FormSelect.jsx";
import FormInput from "../../ui/FormInput.jsx";
import Button from "../../ui/Button.jsx";

export default function PlotGuruForm({
  isEdit = false,
  guruName = "",
  nip = "",
  selectedNIP = "",
  onNipChange = () => {},
  karyawanList = [],
  selectedStudents = [],
  onRemoveStudent = () => {},
  onSave = () => {},
  onCancel = () => {},
  submitLoading = false,
  loading = false,
  noSkJabatan = "",
  onNoSkChange = () => {},
  tglSelesaiJabatan = "",
  onTglSelesaiChange = () => {},
  errors = {},
  children,
}) {
  return (
    <div className="space-y-4">
      {/* Action Bar */}
      <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end mb-3">
        <Button
          onClick={onSave}
          disabled={submitLoading || loading}
          variant="primary"
        >
          {submitLoading ? "Menyimpan..." : "Simpan"}
        </Button>
        <Button onClick={onCancel} variant="danger">
          Batal
        </Button>
      </div>

      {/* Two Columns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Left - Identitas Guru */}
        <div className="md:col-span-7">
          <div className="card shadow-sm border border-slate-200 h-full">
            <div className="card-header bg-light">
              <h5 className="card-title mb-0">Identitas Guru</h5>
            </div>
            <div className="card-body">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-start">
                {isEdit ? (
                  <>
                    <div>
                      <FormInput
                        label="Nama Guru"
                        value={guruName || (loading ? "Memuat..." : "-")}
                        disabled={true}
                        readOnly={true}
                      />
                    </div>
                    <div>
                      <FormInput
                        label="NIP"
                        value={nip}
                        disabled={true}
                        readOnly={true}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <FormSelect
                        label="Nama Guru"
                        required={true}
                        value={selectedNIP}
                        onChange={(e) => onNipChange(e.target.value)}
                        placeholder="Pilih Salah Satu"
                        options={karyawanList.map((k) => ({
                          value: k.NIP_KARYAWAN || k.nip_karyawan,
                          label: k.NAMA_KARYAWAN || k.nama_karyawan,
                        }))}
                      />
                    </div>
                    <div>
                      <FormInput
                        label="NIP"
                        required={true}
                        value={selectedNIP}
                        disabled={true}
                        readOnly={true}
                        placeholder="NIP akan terisi otomatis"
                      />
                    </div>
                  </>
                )}
                {!isEdit && (
                  <>
                    <div>
                      <FormInput
                        label="No SK Guru Pembimbing"
                        required={true}
                        value={noSkJabatan}
                        onChange={(e) => onNoSkChange(e.target.value)}
                        error={errors.NO_SK_JABATAN}
                        placeholder="Contoh: 421/SEK/2026"
                        maxLength={100}
                      />
                    </div>
                    <div>
                      <FormInput
                        label="Tanggal Selesai Jabatan"
                        required={true}
                        type="date"
                        value={tglSelesaiJabatan}
                        onChange={(e) => onTglSelesaiChange(e.target.value)}
                        error={errors.TGL_SELESAI_JABATAN}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right - Selected Students Panel */}
        <div className="md:col-span-5">
          <div className="card shadow-sm border border-slate-200 h-full" style={{ minHeight: "200px" }}>
            <div className="card-header bg-light">
              <h5 className="card-title mb-0">List Siswa Terdaftar</h5>
            </div>
            <div className="card-body p-0 overflow-y-auto overflow-x-hidden" style={{ maxHeight: "280px" }}>
              <table className="table table-striped table-sm mb-0" style={{ tableLayout: "fixed", width: "100%" }}>
                <thead className="table-light sticky-top">
                  <tr>
                    <th className="px-1 py-1 text-center" style={{ width: "40px" }}>No</th>
                    <th className="px-2 py-1 text-start" style={{ width: "auto" }}>Nama</th>
                    <th className="px-2 py-1 text-start" style={{ width: "100px" }}>NISN</th>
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
                    selectedStudents.map((student, idx) => (
                      <tr key={student.ID_PKL_SISWA}>
                        <td className="px-1 py-1.5 text-center align-middle">{idx + 1}</td>
                        <td className="px-2 py-1.5 align-middle text-start">
                          <div className="truncate block" title={student.siswa?.NAMA_SISWA_TETAP || "-"}>
                            {student.siswa?.NAMA_SISWA_TETAP || "-"}
                          </div>
                        </td>
                        <td className="px-2 py-1.5 align-middle text-start text-muted">
                          <div className="truncate block" title={student.siswa?.NISN_SISWA || "-"}>
                            {student.siswa?.NISN_SISWA || "-"}
                          </div>
                        </td>
                        <td className="px-1 py-1.5 text-center align-middle">
                          <button
                            type="button"
                            onClick={() => onRemoveStudent(student.ID_PKL_SISWA)}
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
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Main Bottom Section (e.g. Unassigned Students DataTable) */}
      <div className="mt-4">
        {children}
      </div>
    </div>
  );
}
