import React from 'react';

const Footer = () => {
    return (
        <footer className="app-footer" style={{ backgroundColor: 'transparent', borderTop: 'none', padding: '1rem' }}>
            <div className="text-center text-xs text-slate-400 font-medium tracking-wide">
                &copy; {new Date().getFullYear()} SMK BOPKRI 2 Yogyakarta - Universitas Atma Jaya Yogyakarta
            </div>
        </footer>
    );
};

export default Footer;
