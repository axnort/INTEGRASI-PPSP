import React from 'react';

/**
 * TabNav - Navigasi tab
 *
 * @param {Array} tabs - Array of { key, label, visible? }
 * @param {string} activeTab - Tab key yang aktif
 * @param {function} onTabChange - Callback saat tab berubah
 */
const TabNav = ({ tabs, activeTab, onTabChange }) => {
    return (
        <ul className="nav nav-tabs mb-3">
            {tabs.filter(t => t.visible !== false).map((tab) => (
                <li className="nav-item" key={tab.key}>
                    <button
                        className={`nav-link ${activeTab === tab.key ? 'active' : ''}`}
                        onClick={() => onTabChange(tab.key)}
                    >
                        {tab.label}
                    </button>
                </li>
            ))}
        </ul>
    );
};

export default TabNav;
