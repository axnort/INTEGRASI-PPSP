import React from 'react';

const LoadingOverlay = ({ text = "Memproses...", isVisible = false }) => {
    if (!isVisible) return null;

    return (
        <div style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(255, 255, 255, 0.7)",
            backdropFilter: "blur(4px)",
            WebkitBackdropFilter: "blur(4px)",
            zIndex: 9999,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            animation: "fadeInOverlay 0.3s ease-out"
        }}>
            <div style={{
                backgroundColor: "#FFFFFF",
                padding: "24px 32px",
                borderRadius: "var(--radius-large, 16px)",
                boxShadow: "0 10px 25px rgba(0, 0, 0, 0.1)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "16px",
                border: "1px solid rgba(229, 231, 235, 0.5)",
                transform: "translateY(-20px)",
                animation: "slideUpCard 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards"
            }}>
                <div style={{
                    width: "48px",
                    height: "48px",
                    border: "3px solid #E5E7EB",
                    borderTopColor: "var(--brand-primary-500, #3B82F6)",
                    borderRightColor: "var(--brand-primary-300, #93C5FD)",
                    borderRadius: "50%",
                    animation: "spinOverlay 1s linear infinite"
                }} />
                {text && (
                    <span style={{
                        color: "var(--text-high-emphasis, #1F2937)",
                        fontWeight: 700,
                        fontSize: "15px",
                        fontFamily: "var(--font-family, Inter, sans-serif)",
                        letterSpacing: "0.3px"
                    }}>
                        {text}
                    </span>
                )}
            </div>
            
            <style>{`
                @keyframes fadeInOverlay {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                @keyframes slideUpCard {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes spinOverlay {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
};

export default LoadingOverlay;
