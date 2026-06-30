import React from 'react';
import Modal from './Modal';

/**
 * ImagePreviewModal - Modal preview gambar
 *
 * @param {boolean} show - Apakah modal ditampilkan
 * @param {function} onClose - Callback saat modal ditutup
 * @param {string} url - URL gambar
 * @param {string} title - Judul modal (default: "Pratinjau Bukti Pembayaran")
 */
const ImagePreviewModal = ({ show, onClose, url, title = "Pratinjau Bukti Pembayaran" }) => {
    return (
        <Modal
            show={show}
            onClose={onClose}
            title={title}
            footer={
                <button type="button" className="btn btn-secondary" onClick={onClose}>
                    Tutup
                </button>
            }
        >
            <div className="text-center">
                {url ? (
                    <img 
                        src={url} 
                        alt="Bukti Pembayaran" 
                        className="img-fluid rounded shadow-sm"
                        style={{ maxHeight: '70vh', objectFit: 'contain' }}
                    />
                ) : (
                    <div className="text-muted">Gambar tidak tersedia.</div>
                )}
            </div>
        </Modal>
    );
};

export default ImagePreviewModal;
