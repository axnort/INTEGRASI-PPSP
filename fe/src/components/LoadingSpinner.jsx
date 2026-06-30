import React from 'react';

const LoadingSpinner = ({ text = "Memuat data...", size = "40px", color = "var(--brand-primary-500, #3B82F6)", fullHeight = true }) => {
    return (
        <div style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            height: fullHeight ? "100%" : "auto",
            minHeight: fullHeight ? "200px" : "auto",
            gap: "16px",
            padding: "24px",
            width: "100%"
        }}>
            <div className="modern-spinner" style={{
                width: size,
                height: size,
                border: `3px solid #E5E7EB`,
                borderTopColor: color,
                borderRadius: "50%",
                animation: "spin 1s cubic-bezier(0.55, 0.15, 0.45, 0.85) infinite"
            }} />
            {text && (
                <p style={{
                    color: "var(--text-low-emphasis, #6B7280)",
                    fontWeight: 600,
                    fontFamily: "var(--font-family, Inter, sans-serif)",
                    fontSize: "14px",
                    margin: 0,
                    animation: "pulseText 2s ease-in-out infinite"
                }}>
                    {text}
                </p>
            )}
            <style>{`
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
                @keyframes pulseText {
                    0%, 100% { opacity: 1; }
                    50% { opacity: 0.5; }
                }
            `}</style>
        </div>
    );
};

export default LoadingSpinner;
