import React from 'react';

/**
 * FpdDetailTable - Tabel detail item FPD
 *
 * @param {Array} detail - Array item detail
 * @param {Array} filteredRkaList - Daftar RKA yang difilter
 * @param {Object} errors - Object error validasi
 * @param {boolean} disabled - Apakah form disabled (belum pilih program kerja)
 * @param {function} onAdd - Callback tambah baris
 * @param {function} onRemove - Callback hapus baris
 * @param {function} onChange - Callback ubah field detail
 * @param {function} getDetailTotal - Fungsi hitung subtotal per item
 * @param {function} getGrandTotal - Fungsi hitung grand total
 * @param {function} formatRupiah - Fungsi format angka ke Rupiah
 */
const FpdDetailTable = ({
    detail,
    filteredRkaList,
    errors,
    disabled,
    onAdd,
    onRemove,
    onChange,
    getDetailTotal,
    getGrandTotal,
    formatRupiah,
}) => {
    return (
        <div className="mb-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
                <label className="form-label mb-0 fw-bold">Detail Item FPD <span className="text-danger">*</span></label>
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={onAdd} disabled={disabled}>
                    <i className="bi bi-plus-lg me-1"></i>Tambah Item
                </button>
            </div>
            {errors.detail && <div className="text-danger small mb-2">{errors.detail[0]}</div>}
            {errors.NOMINAL_FPD && <div className="alert alert-danger py-1 small">{errors.NOMINAL_FPD[0]}</div>}

            {disabled ? (
                <div className="alert alert-info py-2 mb-0">
                    <i className="bi bi-info-circle me-1"></i>Pilih Program Kerja terlebih dahulu untuk menambahkan item detail.
                </div>
            ) : (
                <div className="table-responsive">
                    <table className="table table-bordered table-sm mb-0">
                        <thead className="table-light">
                            <tr>
                                <th style={{ width: '25%' }}>Item RKA</th>
                                <th style={{ width: '8%' }}>QTY</th>
                                <th style={{ width: '8%' }}>Volume</th>
                                <th style={{ width: '13%' }}>Harga Satuan</th>
                                <th style={{ width: '8%' }}>Satuan</th>
                                <th style={{ width: '15%' }}>Link Bukti/Nota</th>
                                <th style={{ width: '13%' }} className="text-end">Subtotal</th>
                                <th style={{ width: '10%' }} className="text-center">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {detail.map((item, idx) => (
                                <tr key={idx}>
                                    <td>
                                        <select
                                            className={`form-select form-select-sm ${errors[`detail.${idx}.ID_DT_PROGKER`] ? 'is-invalid' : ''}`}
                                            value={item.ID_DT_PROGKER}
                                            onChange={(e) => onChange(idx, 'ID_DT_PROGKER', e.target.value)}
                                        >
                                            <option value="">-- Pilih RKA --</option>
                                            {filteredRkaList.map((rka) => (
                                                <option key={rka.ID_DT_PROGKER} value={rka.ID_DT_PROGKER}>
                                                    {rka.NAMA_KEGIATAN}
                                                </option>
                                            ))}
                                        </select>
                                        {errors[`detail.${idx}.ID_DT_PROGKER`] && (
                                            <div className="invalid-feedback">{errors[`detail.${idx}.ID_DT_PROGKER`][0]}</div>
                                        )}
                                    </td>
                                    <td>
                                        <input type="number" className={`form-control form-control-sm ${errors[`detail.${idx}.QTY`] ? 'is-invalid' : ''}`}
                                            value={item.QTY} onChange={(e) => onChange(idx, 'QTY', e.target.value)} min={1} placeholder="1" />
                                    </td>
                                    <td>
                                        <input type="number" className={`form-control form-control-sm ${errors[`detail.${idx}.VOLUME`] ? 'is-invalid' : ''}`}
                                            value={item.VOLUME} onChange={(e) => onChange(idx, 'VOLUME', e.target.value)} min={1} placeholder="1" />
                                    </td>
                                    <td>
                                        <input type="number" className={`form-control form-control-sm ${errors[`detail.${idx}.HARGA_SATUAN`] ? 'is-invalid' : ''}`}
                                            value={item.HARGA_SATUAN} onChange={(e) => onChange(idx, 'HARGA_SATUAN', e.target.value)} min={0} placeholder="0" />
                                    </td>
                                    <td>
                                        <input type="text" className="form-control form-control-sm"
                                            value={item.SATUAN} onChange={(e) => onChange(idx, 'SATUAN', e.target.value)} maxLength={10} placeholder="pcs" />
                                    </td>
                                    <td>
                                        <input type="url" className={`form-control form-control-sm ${errors[`detail.${idx}.LINK_BUKTI_NOTA_FPD`] ? 'is-invalid' : ''}`}
                                            value={item.LINK_BUKTI_NOTA_FPD} onChange={(e) => onChange(idx, 'LINK_BUKTI_NOTA_FPD', e.target.value)} placeholder="https://..." />
                                        {errors[`detail.${idx}.LINK_BUKTI_NOTA_FPD`] && (
                                            <div className="invalid-feedback">{errors[`detail.${idx}.LINK_BUKTI_NOTA_FPD`][0]}</div>
                                        )}
                                    </td>
                                    <td className="text-end align-middle fw-semibold">
                                        {formatRupiah(getDetailTotal(item))}
                                    </td>
                                    <td className="text-center">
                                        <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => onRemove(idx)}
                                            disabled={detail.length === 1}>
                                            <i className="bi bi-trash"></i>
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            <tr className="table-light">
                                <td colSpan={6} className="text-end fw-bold">Grand Total</td>
                                <td className="text-end fw-bold">{formatRupiah(getGrandTotal())}</td>
                                <td></td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            )}
        </div>
    );
};

export default FpdDetailTable;
