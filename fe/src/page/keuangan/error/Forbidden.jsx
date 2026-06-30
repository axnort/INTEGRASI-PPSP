import React from 'react';
import { Link } from 'react-router-dom';

const Forbidden = () => {
    return (
        <div className="d-flex align-items-center justify-content-center" style={{ minHeight: '70vh' }}>
            <div className="text-center">
                <h1 className="display-1 fw-bold text-danger">403</h1>
                <h3 className="mb-3">Akses Ditolak</h3>
                <p className="text-muted mb-4">
                    Maaf, Anda tidak memiliki hak akses untuk mengakses halaman ini.<br />
                    Silakan hubungi administrator untuk mendapatkan akses.
                </p>
                <Link to="/" className="btn btn-primary">
                    <i className="bi bi-house-door me-2"></i>Kembali ke Beranda
                </Link>
            </div>
        </div>
    );
};

export default Forbidden;
