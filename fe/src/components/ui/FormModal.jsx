import React from 'react';
import Modal from './Modal';

const FormModal = ({ show, onClose, onSubmit, title, children, submitLabel = "Simpan", loading = false, size }) => {
    const footer = (
        <>
            <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
                disabled={loading}
            >
                Batal
            </button>
            <button
                type="button"
                className="btn btn-primary"
                onClick={onSubmit}
                disabled={loading}
            >
                {submitLabel}
            </button>
        </>
    );

    return (
        <Modal show={show} onClose={onClose} title={title} footer={footer} size={size}>
            {children}
        </Modal>
    );
};

export default FormModal;
