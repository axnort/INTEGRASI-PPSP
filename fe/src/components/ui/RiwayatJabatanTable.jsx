import React from 'react';
import Badge from '../ui/Badge';
import { ButtonEdit, ButtonDelete, ActionGroup } from '../ui/Buttons';

/**
 * RiwayatJabatanTable - Tabel riwayat jabatan karyawan
 *
 * @param {Array} data - Data riwayat jabatan
 * @param {boolean} loading - Loading state
 * @param {function} onEdit - Callback edit jabatan
 * @param {function} onRemove - Callback akhiri jabatan
 * @param {function} isActive - Fungsi cek apakah jabatan aktif
 * @param {function} formatDate - Fungsi format tanggal
 */
const RiwayatJabatanTable = ({ data, loading, onEdit, onRemove, isActive, formatDate }) => {
    if (loading) {
        return (
            <div className="text-center py-5">
                <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                </div>
            </div>
        );
    }

    return (
        <div className="table-responsive border rounded">
            <table className="table table-hover table-striped mb-0 text-sm">
                <thead className="table-light">
                    <tr>
                        <th>Jabatan</th>
                        <th>No SK</th>
                        <th>Periode</th>
                        <th className="text-center">Status</th>
                        <th className="text-center">Aksi</th>
                    </tr>
                </thead>
                <tbody>
                    {data.length === 0 ? (
                        <tr>
                            <td colSpan="5" className="text-center py-4 text-muted">Belum ada riwayat jabatan.</td>
                        </tr>
                    ) : (
                        data.map(j => {
                            const active = isActive(j.tgl_selesai_jabatan);
                            return (
                                <tr key={j.id_tr_jabatan}>
                                    <td className="fw-semibold">{j.deskripsi_jabatan}</td>
                                    <td>{j.no_sk_jabatan || '-'}</td>
                                    <td>
                                        {formatDate(j.tgl_mulai_jabatan)} s/d <br/>
                                        {j.tgl_selesai_jabatan ? formatDate(j.tgl_selesai_jabatan) : 'Sekarang'}
                                    </td>
                                    <td className="text-center align-middle">
                                        <Badge variant={active ? 'success' : 'secondary'}>
                                            {active ? 'Aktif' : 'Non-Aktif'}
                                        </Badge>
                                    </td>
                                    <td className="text-center align-middle">
                                        <ActionGroup>
                                            <ButtonEdit onClick={() => onEdit(j)} label="" />
                                            {active && (
                                                <ButtonDelete onClick={() => onRemove(j.id_tr_jabatan)} label="" />
                                            )}
                                        </ActionGroup>
                                    </td>
                                </tr>
                            );
                        })
                    )}
                </tbody>
            </table>
        </div>
    );
};

export default RiwayatJabatanTable;
