import React from 'react';

/**
 * MenuCheckboxGrid - Grid checkbox untuk pemilihan menu
 *
 * @param {Array} menus - Daftar menu yang ditampilkan
 * @param {Array} selectedIds - Array of selected menu ID strings
 * @param {function} onCheckboxChange - (menuId, checked) => void
 * @param {number} totalMenus - Total semua menu
 * @param {string} searchValue - Nilai pencarian
 * @param {function} onSearchChange - Callback perubahan pencarian
 * @param {boolean} isAllSelected - Apakah semua terseleksi
 * @param {function} onSelectAll - (checked) => void
 */
const MenuCheckboxGrid = ({
    menus,
    selectedIds,
    onCheckboxChange,
    totalMenus,
    searchValue,
    onSearchChange,
    isAllSelected,
    onSelectAll,
}) => {
    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
                <h6 className="mb-0 fw-bold">Daftar Menu Tersedia</h6>
                <div className="form-check form-switch">
                    <input
                        className="form-check-input"
                        type="checkbox"
                        id="selectAll"
                        checked={isAllSelected}
                        onChange={(e) => onSelectAll(e.target.checked)}
                        disabled={menus.length === 0}
                    />
                    <label className="form-check-label" htmlFor="selectAll">Pilih Semua</label>
                </div>
            </div>

            <div className="mb-3">
                <div className="input-group input-group-sm">
                    <span className="input-group-text bg-white">
                        <i className="bi bi-search text-muted"></i>
                    </span>
                    <input
                        type="text"
                        className="form-control border-start-0 ps-0"
                        placeholder="Cari menu atau sistem..."
                        value={searchValue}
                        onChange={(e) => onSearchChange(e.target.value)}
                    />
                </div>
                <div className="form-text">
                    Menampilkan {menus.length} dari {totalMenus} menu.
                </div>
            </div>

            <div className="row g-3" style={{ maxHeight: '400px', overflowY: 'auto', overflowX: 'hidden' }}>
                {totalMenus === 0 ? (
                    <div className="col-12 text-center text-muted py-3">
                        Belum ada menu yang tersedia.
                    </div>
                ) : menus.length === 0 ? (
                    <div className="col-12 text-center text-muted py-3">
                        Tidak ada menu yang cocok dengan pencarian.
                    </div>
                ) : (
                    menus.map(menu => {
                        const menuIdStr = String(menu.id_si_role_menu);
                        const isChecked = selectedIds.includes(menuIdStr);
                        return (
                            <div key={menu.id_si_role_menu} className="col-md-6">
                                <div className={`card border ${isChecked ? 'border-primary bg-primary bg-opacity-10' : 'border-light'} shadow-none h-100`}>
                                    <div className="card-body p-3">
                                        <div className="form-check">
                                            <input
                                                className="form-check-input"
                                                type="checkbox"
                                                id={`menu-${menu.id_si_role_menu}`}
                                                checked={isChecked}
                                                onChange={(e) => onCheckboxChange(menu.id_si_role_menu, e.target.checked)}
                                                style={{ transform: 'scale(1.2)' }}
                                            />
                                            <label className="form-check-label ms-2 d-block" htmlFor={`menu-${menu.id_si_role_menu}`}>
                                                <span className="fw-semibold text-dark">{menu.nama_menu}</span>
                                                {menu.nama_si && (
                                                    <span className="d-block text-muted small mt-1">
                                                        Sistem: {menu.nama_si}
                                                    </span>
                                                )}
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </>
    );
};

export default MenuCheckboxGrid;
