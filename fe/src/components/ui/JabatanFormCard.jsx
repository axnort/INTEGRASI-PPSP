import React from 'react';
import FormInput from '../ui/FormInput';
import FormSelect from '../ui/FormSelect';
import { PageRow, PageCol } from '../ui/PageLayout';

/**
 * JabatanFormCard - Form inline untuk tambah/edit jabatan karyawan
 *
 * @param {boolean} editMode - Mode edit
 * @param {object} formData - Data form
 * @param {function} onChange - (field, value) => void
 * @param {object} errors - Error object
 * @param {Array} jabatanList - Daftar jabatan
 * @param {function} onSave - Callback simpan
 * @param {function} onCancel - Callback batal
 * @param {boolean} isSaving - Loading state
 */
const JabatanFormCard = ({ editMode, formData, onChange, errors, jabatanList, onSave, onCancel, isSaving }) => {
    return (
        <div className="card border-primary mb-4 shadow-sm">
            <div className="card-header bg-primary text-white py-2 d-flex justify-content-between align-items-center">
                <h6 className="mb-0 text-white">{editMode ? 'Ubah Detail Jabatan' : 'Tambah Jabatan Baru'}</h6>
                <button type="button" className="btn-close btn-close-white ms-auto" onClick={onCancel}></button>
            </div>
            <div className="card-body">
                <FormSelect
                    label="Pilih Jabatan"
                    required
                    value={formData.id_jabatan}
                    onChange={(e) => onChange('id_jabatan', e.target.value)}
                    placeholder="-- Pilih Jabatan --"
                    options={jabatanList.map(j => ({
                        value: j.id_jabatan,
                        label: j.deskripsi_jabatan,
                    }))}
                    error={errors.id_jabatan}
                />

                <PageRow>
                    <PageCol size={6}>
                        <FormInput
                            label="Tanggal Mulai"
                            type="date"
                            required
                            value={formData.tgl_mulai_jabatan}
                            onChange={(e) => onChange('tgl_mulai_jabatan', e.target.value)}
                            error={errors.tgl_mulai_jabatan}
                        />
                    </PageCol>
                    <PageCol size={6}>
                        <FormInput
                            label="Tanggal Selesai (Opsional)"
                            type="date"
                            value={formData.tgl_selesai_jabatan}
                            onChange={(e) => onChange('tgl_selesai_jabatan', e.target.value)}
                            error={errors.tgl_selesai_jabatan}
                        />
                    </PageCol>
                </PageRow>

                <FormInput
                    label="No. SK Jabatan (Opsional)"
                    value={formData.no_sk_jabatan}
                    onChange={(e) => onChange('no_sk_jabatan', e.target.value)}
                    placeholder="Contoh: SK-123/YYS/2024"
                    error={errors.no_sk_jabatan}
                />

                <div className="text-end mt-3">
                    <button type="button" className="btn btn-secondary me-2" onClick={onCancel}>Batal</button>
                    <button type="button" className="btn btn-primary" onClick={onSave} disabled={isSaving}>
                        <i className="bi bi-save me-1"></i> Simpan
                    </button>
                </div>
            </div>
        </div>
    );
};

export default JabatanFormCard;
