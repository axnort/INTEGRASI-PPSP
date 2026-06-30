import React from 'react';
import { useAuth } from '../../../context/AuthContext';

const Dashboard = () => {
    const { user, role } = useAuth();

    return (
        <>
            
            <div className="app-content">
                <div className="container-fluid">
                    <div className="row">
                        <div className="col-12">
                            <div className="card shadow-sm border-0">
                                <div className="card-body text-center py-5">
                                    <div className="mb-4">
                                        <i className="bi bi-speedometer text-primary" style={{ fontSize: '4rem', opacity: 0.8 }}></i>
                                    </div>
                                    <h2 className="fw-bold mb-3">Selamat Datang di</h2>
                                    <h3 className="fw-bold mb-3">Sistem Informasi Manajemen Keuangan</h3>
                                    <h4 className="text-muted mb-4">SMK BOPKRI 2 Yogyakarta</h4>

                                    <div className="alert alert-info d-inline-block text-start shadow-sm mx-auto" style={{ maxWidth: '600px' }}>
                                        <div className="d-flex align-items-center">
                                            <i className="bi bi-person-circle fs-2 me-3"></i>
                                            <div>
                                                <h5 className="mb-1">Halo, <strong>{user?.name || 'Pengguna'}</strong>!</h5>
                                                <p className="mb-0">Anda login sebagai <strong>{role || 'User'}</strong>.</p>
                                            </div>
                                        </div>
                                    </div>

                                    <p className="text-muted mt-4">
                                        Gunakan menu di sidebar kiri untuk menavigasi aplikasi.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default Dashboard;
