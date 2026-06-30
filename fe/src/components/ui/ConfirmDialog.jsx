import React from 'react';
import Modal from './Modal';

/**
 * ConfirmDialog - Dialog konfirmasi reusable (untuk hapus data, dll)
 * 
 * @param {boolean} show
 * @param {function} onClose
 * @param {function} onConfirm
 * @param {string} title
 * @param {string|React.ReactNode} message
 * @param {string} confirmText - Teks tombol konfirmasi (default: "Hapus")
 * @param {string} cancelText - Teks tombol batal (default: "Batal")
 * @param {string} variant - Warna tombol: 'danger', 'warning', 'primary' (default: 'danger')
 */
const ConfirmDialog = ({
    show,
    onClose,
    onConfirm,
    title = 'Konfirmasi',
    message = 'Apakah Anda yakin?',
    confirmText = 'Hapus',
    cancelText = 'Batal',
    variant = 'danger',
}) => {
    return (
        <Modal
            show={show}
            onClose={onClose}
            title={title}
            size="sm"
            footer={
                <>
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={onClose}
                    >
                        {cancelText}
                    </button>
                    <button
                        type="button"
                        className={`btn btn-${variant}`}
                        onClick={onConfirm}
                    >
                        {confirmText}
                    </button>
                </>
            }
        >
            <p className="mb-0">{message}</p>
        </Modal>
    );
};

export default ConfirmDialog;
