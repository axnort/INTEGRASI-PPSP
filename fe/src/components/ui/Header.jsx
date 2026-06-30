import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import Modal from '../ui/Modal';
import { menuConfig } from './Sidebar';

const Header = () => {
    const { user, role, abilities, logout, changeRole } = useAuth();
    const navigate = useNavigate();
    const [showRoleModal, setShowRoleModal] = useState(false);

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const toggleSidebar = (e) => {
        e.preventDefault();
        const body = document.body;
        if (body.classList.contains('sidebar-collapse')) {
            body.classList.remove('sidebar-collapse');
            body.classList.add('sidebar-open');
        } else {
            body.classList.add('sidebar-collapse');
            body.classList.remove('sidebar-open');
        }
    };

    const handleSelectRole = async (newRole) => {
        if (changeRole) {
            await changeRole(newRole);
            setShowRoleModal(false);
            window.location.reload(); // Refresh the page to reload menus and layout properly
        }
    };

    return (
        <>
            <nav className="app-header navbar navbar-expand bg-white border-bottom-0 shadow-sm">
                <div className="container-fluid">
                    {/* Start Navbar Links */}
                    <ul className="navbar-nav">
                        <li className="nav-item">
                            <a
                                className="nav-link text-dark"
                                data-lte-toggle="sidebar"
                                href="#"
                                role="button"
                                onClick={toggleSidebar}
                            >
                                <i className="bi bi-list fs-5"></i>
                            </a>
                        </li>
                        <li className="nav-item d-none d-md-block">
                            <span className="nav-link text-dark fw-medium">Sistem Informasi Manajemen Keuangan</span>
                        </li>
                    </ul>

                    {/* End Navbar Links */}
                    <ul className="navbar-nav ms-auto">
                        {/* User Info */}
                        <li className="nav-item dropdown user-menu">
                            <a href="#" className="nav-link dropdown-toggle text-dark d-flex align-items-center gap-2" data-bs-toggle="dropdown">
                                <div
                                    className="d-flex align-items-center justify-content-center rounded-circle bg-primary text-white fw-bold flex-shrink-0"
                                    style={{ width: 32, height: 32, fontSize: 13 }}
                                >
                                    {(user?.nama_lengkap || user?.name || 'US').slice(0, 2).toUpperCase()}
                                </div>
                                <span className="d-none d-md-inline fw-medium">{user?.nama_lengkap || user?.name || 'User'}</span>
                            </a>
                            <ul className="dropdown-menu dropdown-menu-lg dropdown-menu-end shadow-sm border-0">
                                <li className="user-header bg-light text-dark d-flex flex-column align-items-center justify-content-center py-4 border-bottom">
                                    <div
                                        className="d-flex align-items-center justify-content-center rounded-circle bg-primary text-white fw-bold mb-3"
                                        style={{ width: 72, height: 72, fontSize: 28 }}
                                    >
                                        {(user?.nama_lengkap || user?.name || 'US').slice(0, 2).toUpperCase()}
                                    </div>
                                    <p className="mb-0 fw-bold fs-5">
                                        {user?.nama_lengkap || user?.name || 'User'}
                                    </p>
                                    <small className="text-muted">{role || ''}</small>
                                </li>
                                <li className="user-footer p-3 bg-white d-flex justify-content-between">
                                    <button
                                        type="button"
                                        className="btn btn-outline-primary"
                                        onClick={() => setShowRoleModal(true)}
                                    >
                                        <i className="bi bi-person-badge me-2"></i>Ganti Role
                                    </button>
                                    <button
                                        onClick={handleLogout}
                                        className="btn btn-outline-danger"
                                    >
                                        <i className="bi bi-box-arrow-right me-2"></i>Logout
                                    </button>
                                </li>
                            </ul>
                        </li>
                    </ul>
                </div>
            </nav>

            <Modal
                show={showRoleModal}
                onClose={() => setShowRoleModal(false)}
                title="Pilih Role / Jabatan"
                size="sm"
            >
                <div className="list-group">
                    {user?.list_jabatan?.length > 0 ? (
                        user.list_jabatan.map((jabatanName, index) => (
                            <button
                                key={index}
                                type="button"
                                className={`list-group-item list-group-item-action d-flex justify-content-between align-items-center py-3 ${jabatanName === role ? 'active fw-bold' : ''}`}
                                onClick={() => handleSelectRole(jabatanName)}
                            >
                                <div>
                                    <i className="bi bi-person-fill me-2"></i>
                                    {jabatanName}
                                </div>
                                {jabatanName === role && (
                                    <i className="bi bi-check-circle-fill"></i>
                                )}
                            </button>
                        ))
                    ) : (
                        <div className="text-center py-3 text-muted">
                            Tidak ada role lain yang tersedia.
                        </div>
                    )}
                </div>
            </Modal>
        </>
    );
};

export default Header;
