import React from 'react';

/**
 * Hybrid Modal - Komponen modal reusable bergaya AdminLTE/Bootstrap
 * Mendukung parameter lama sim_sdm_fe (isOpen, subtitle, maxWidth)
 * dan parameter baru frontend-keuangan (show, size)
 */
export default function Modal({
    show,
    isOpen,
    onClose,
    title,
    subtitle,
    children,
    footer,
    size = 'md',
    maxWidth
}) {
    // Tampilkan jika salah satu dari show atau isOpen bernilai true
    const isVisible = show !== undefined ? show : isOpen;
    if (!isVisible) return null;

    const sizeClass = {
        sm: 'modal-sm',
        md: '',
        lg: 'modal-lg',
        xl: 'modal-xl',
    }[size] || '';

    // Gunakan custom inline style jika maxWidth dikirimkan, jika tidak gunakan class size Bootstrap
    const customStyle = {
        width: 'calc(100vw - 1rem)',
        ...(maxWidth ? { maxWidth: maxWidth } : {})
    };

    return (
        <>
            {/* Backdrop */}
            <div
                className="modal-backdrop fade show"
                style={{ zIndex: 1040 }}
                onClick={onClose}
            ></div>

            {/* Modal Container */}
            <div
                className="modal fade show d-block"
                tabIndex="-1"
                role="dialog"
                aria-modal="true"
                style={{ zIndex: 1050, overflowY: 'auto' }}
            >
                <div
                    className={`modal-dialog ${sizeClass} ${dialogClassName}`.trim()}
                    role="document"
                    style={customStyle}
                >
                    <div className="modal-content">
                        {/* Header */}
                        <div className="modal-header bg-primary text-white d-flex align-items-center justify-content-between p-3">
                            <div className="text-start">
                                <h5 className="modal-title text-white mb-0">{title}</h5>
                                {subtitle && (
                                    <small className="text-white-50 d-block mt-1" style={{ fontSize: '0.8rem' }}>
                                        {subtitle}
                                    </small>
                                )}
                            </div>
                            <button
                                type="button"
                                className={`no-outline ${closeButtonClassName}`.trim()}
                                style={{
                                    border: 'none',
                                    background: 'transparent',
                                    fontSize: '1.5rem',
                                    fontWeight: 'bold',
                                    color: '#ffffff',
                                    opacity: 1,
                                    cursor: 'pointer',
                                    lineHeight: 1,
                                    padding: 0
                                }}
                                onClick={onClose}
                                aria-label="Close"
                            >
                                &times;
                            </button>
                        </div>

                        {/* Body */}
                        <div className="modal-body text-start">
                            {children}
                        </div>

                        {/* Footer */}
                        {footer && (
                            <div className="modal-footer d-flex justify-content-end gap-2 p-3">
                                {footer}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
