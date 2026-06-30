import React from 'react';
import { Link } from 'react-router';

/**
 * PageHeader - Komponen header halaman bergaya AdminLTE
 * @param {string} title - Judul halaman
 * @param {Array} breadcrumbs - Array of { label, path?, link? }
 */
const PageHeader = ({ title, breadcrumbs = [], action }) => {
    return (
        <div className="app-content-header">
            <div className="container-fluid">
                <div className="row">
                    <div className="col-sm-6 d-flex align-items-center gap-3">
                        <h3 className="mb-0">{title}</h3>
                        {action && <div>{action}</div>}
                    </div>
                    {breadcrumbs.length > 0 && (
                        <div className="col-sm-6">
                            <ol className="breadcrumb float-sm-end">
                                {breadcrumbs.map((crumb, index) => {
                                    const href = crumb.path ?? crumb.link;
                                    const isLast = index === breadcrumbs.length - 1;

                                    return (
                                        <li
                                            key={index}
                                            className={`breadcrumb-item ${isLast ? 'active' : ''}`}
                                            aria-current={isLast ? 'page' : undefined}
                                        >
                                            {href && !isLast ? (
                                                <Link to={href}>{crumb.label}</Link>
                                            ) : (
                                                crumb.label
                                            )}
                                        </li>
                                    );
                                })}
                            </ol>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PageHeader;
