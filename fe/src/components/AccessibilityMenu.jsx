import { useState, useEffect, useRef } from "react";
import { useAccessibility } from "../context/AccessibilityContext";

export default function AccessibilityMenu() {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef(null);
    const { preferences, togglePreference, resetPreferences } = useAccessibility();

    // Draggable state
    const [position, setPosition] = useState({ x: 24, y: 24 }); // x: right, y: bottom
    const [isDragging, setIsDragging] = useState(false);
    const dragStartRef = useRef({ x: 0, y: 0 });
    const initialPosRef = useRef({ x: 24, y: 24 });
    const hasDraggedRef = useRef(false);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setIsOpen(false);
            }
        };
        if (isOpen) {
            document.addEventListener("mousedown", handleClickOutside);
            document.addEventListener("touchstart", handleClickOutside);
        }
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("touchstart", handleClickOutside);
        };
    }, [isOpen]);

    const handleStart = (clientX, clientY) => {
        hasDraggedRef.current = false;
        dragStartRef.current = { x: clientX, y: clientY };
        initialPosRef.current = { ...position };
        setIsDragging(true);
    };

    const handleMove = (clientX, clientY) => {
        if (!isDragging) return;

        const dx = dragStartRef.current.x - clientX;
        const dy = dragStartRef.current.y - clientY;

        if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
            hasDraggedRef.current = true;
        }

        const newX = initialPosRef.current.x + dx;
        const newY = initialPosRef.current.y + dy;

        // Boundary constraints
        const maxX = window.innerWidth - 80;
        const maxY = window.innerHeight - 80;

        setPosition({
            x: Math.min(Math.max(newX, 0), maxX),
            y: Math.min(Math.max(newY, 0), maxY)
        });
    };

    const handleEnd = () => {
        setIsDragging(false);
    };

    useEffect(() => {
        if (isDragging) {
            const onMouseMove = (e) => handleMove(e.clientX, e.clientY);
            const onTouchMove = (e) => handleMove(e.touches[0].clientX, e.touches[0].clientY);
            const onMouseUp = () => handleEnd();
            const onTouchEnd = () => handleEnd();

            window.addEventListener("mousemove", onMouseMove);
            window.addEventListener("mouseup", onMouseUp);
            window.addEventListener("touchmove", onTouchMove);
            window.addEventListener("touchend", onTouchEnd);

            return () => {
                window.removeEventListener("mousemove", onMouseMove);
                window.removeEventListener("mouseup", onMouseUp);
                window.removeEventListener("touchmove", onTouchMove);
                window.removeEventListener("touchend", onTouchEnd);
            };
        }
    }, [isDragging]);

    return (
        <div 
            ref={menuRef} 
            style={{ 
                position: "fixed", 
                bottom: `${position.y}px`, 
                right: `${position.x}px`, 
                zIndex: 9999,
                touchAction: "none" // Prevent scrolling while dragging
            }}
        >
            {/* FAB Button */}
            <button
                onMouseDown={(e) => handleStart(e.clientX, e.clientY)}
                onTouchStart={(e) => handleStart(e.touches[0].clientX, e.touches[0].clientY)}
                onClick={() => {
                    if (!hasDraggedRef.current) {
                        setIsOpen(!isOpen);
                    }
                }}
                aria-label="Menu Aksesibilitas"
                aria-expanded={isOpen}
                aria-haspopup="true"
                style={{
                    width: "72px",
                    height: "72px",
                    borderRadius: "50%",
                    backgroundColor: "var(--brand-primary-500)",
                    color: "white",
                    border: "none",
                    boxShadow: "0 6px 16px rgba(0,0,0,0.25)",
                    cursor: isDragging ? "grabbing" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transition: isDragging ? "none" : "transform 0.2s, bottom 0.2s, right 0.2s",
                }}
                onMouseEnter={e => !isDragging && (e.currentTarget.style.transform = "scale(1.1)")}
                onMouseLeave={e => !isDragging && (e.currentTarget.style.transform = "scale(1)")}
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-person-standing">
                    <circle cx="12" cy="5" r="1"/>
                    <path d="m9 20 3-6 3 6"/>
                    <path d="m6 8 6 2 6-2"/>
                    <path d="M12 10v4"/>
                </svg>
            </button>

            {/* Menu Dropdown */}
            {isOpen && (
                <div style={{
                    position: "absolute",
                    bottom: "80px",
                    right: 0,
                    width: "320px",
                    backgroundColor: "white",
                    borderRadius: "16px",
                    boxShadow: "0 8px 24px rgba(0,0,0,0.15)",
                    padding: "20px",
                    border: "1px solid #E2E8F0",
                    animation: "fadeIn 0.2s ease-out",
                    maxHeight: "80vh",
                    overflowY: "auto"
                }}>
                    <h3 style={{ margin: "0 0 16px 0", fontSize: "16px", fontWeight: 700, color: "var(--brand-primary-500)", lineHeight: "1.2" }}>Aksesibilitas</h3>
                    
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                        {/* High Contrast */}
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 18a6 6 0 0 0 0-12v12z"/></svg>
                                <label htmlFor="toggle-hc" style={{ fontSize: "14px", fontWeight: 500 }}>Kontras Tinggi</label>
                            </div>
                            <button 
                                id="toggle-hc"
                                onClick={() => togglePreference("highContrast")}
                                style={{
                                    width: "44px",
                                    height: "24px",
                                    borderRadius: "12px",
                                    backgroundColor: preferences.highContrast ? "var(--brand-primary-500)" : "#E2E8F0",
                                    position: "relative",
                                    padding: 0,
                                    border: "none",
                                    transition: "background-color 0.2s"
                                }}
                            >
                                <div style={{
                                    width: "18px",
                                    height: "18px",
                                    borderRadius: "50%",
                                    backgroundColor: "white",
                                    position: "absolute",
                                    top: "3px",
                                    left: preferences.highContrast ? "23px" : "3px",
                                    transition: "left 0.2s"
                                }} />
                            </button>
                        </div>

                        {/* Large Text */}
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-alarge-small"><path d="m15 16 2.536-7.328a1.02 1.02 1 0 1 1.928 0L22 16"/><path d="M15.697 14h5.606"/><path d="m2 16 4.039-9.69a.5.5 0 0 1 .923 0L11 16"/><path d="M3.304 13h6.392"/></svg>
                                <label htmlFor="toggle-lt" style={{ fontSize: "14px", fontWeight: 500 }}>Teks Besar</label>
                            </div>
                            <button 
                                id="toggle-lt"
                                onClick={() => togglePreference("largeText")}
                                style={{
                                    width: "44px",
                                    height: "24px",
                                    borderRadius: "12px",
                                    backgroundColor: preferences.largeText ? "var(--brand-primary-500)" : "#E2E8F0",
                                    position: "relative",
                                    padding: 0,
                                    border: "none",
                                    transition: "background-color 0.2s"
                                }}
                            >
                                <div style={{
                                    width: "18px",
                                    height: "18px",
                                    borderRadius: "50%",
                                    backgroundColor: "white",
                                    position: "absolute",
                                    top: "3px",
                                    left: preferences.largeText ? "23px" : "3px",
                                    transition: "left 0.2s"
                                }} />
                            </button>
                        </div>

                        {/* Dyslexia Font */}
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-ligature"><path d="M14 12h2v8"/><path d="M14 20h4"/><path d="M6 12h4"/><path d="M6 20h4"/><path d="M8 20V8a4 4 0 0 1 7.464-2"/></svg>
                                <label htmlFor="toggle-df" style={{ fontSize: "14px", fontWeight: 500 }}>Font Disleksia</label>
                            </div>
                            <button 
                                id="toggle-df"
                                onClick={() => togglePreference("dyslexiaFont")}
                                style={{
                                    width: "44px",
                                    height: "24px",
                                    borderRadius: "12px",
                                    backgroundColor: preferences.dyslexiaFont ? "var(--brand-primary-500)" : "#E2E8F0",
                                    position: "relative",
                                    padding: 0,
                                    border: "none",
                                    transition: "background-color 0.2s"
                                }}
                            >
                                <div style={{
                                    width: "18px",
                                    height: "18px",
                                    borderRadius: "50%",
                                    backgroundColor: "white",
                                    position: "absolute",
                                    top: "3px",
                                    left: preferences.dyslexiaFont ? "23px" : "3px",
                                    transition: "left 0.2s"
                                }} />
                            </button>
                        </div>

                        {/* Reduce Motion */}
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-square-dashed"><path d="M5 3a2 2 0 0 0-2 2"/><path d="M19 3a2 2 0 0 1 2 2"/><path d="M21 19a2 2 0 0 1-2 2"/><path d="M5 21a2 2 0 0 1-2-2"/><path d="M9 3h1"/><path d="M9 21h1"/><path d="M14 3h1"/><path d="M14 21h1"/><path d="M3 9v1"/><path d="M21 9v1"/><path d="M3 14v1"/><path d="M21 14v1"/></svg>
                                <label htmlFor="toggle-rm" style={{ fontSize: "14px", fontWeight: 500 }}>Kurangi Animasi</label>
                            </div>
                            <button 
                                id="toggle-rm"
                                onClick={() => togglePreference("reduceMotion")}
                                style={{
                                    width: "44px",
                                    height: "24px",
                                    borderRadius: "12px",
                                    backgroundColor: preferences.reduceMotion ? "var(--brand-primary-500)" : "#E2E8F0",
                                    position: "relative",
                                    padding: 0,
                                    border: "none",
                                    transition: "background-color 0.2s"
                                }}
                            >
                                <div style={{
                                    width: "18px",
                                    height: "18px",
                                    borderRadius: "50%",
                                    backgroundColor: "white",
                                    position: "absolute",
                                    top: "3px",
                                    left: preferences.reduceMotion ? "23px" : "3px",
                                    transition: "left 0.2s"
                                }} />
                            </button>
                        </div>
                    </div>

                    <button 
                        onClick={resetPreferences}
                        style={{
                            marginTop: "20px",
                            width: "100%",
                            padding: "8px",
                            backgroundColor: "transparent",
                            border: "1px solid #E2E8F0",
                            borderRadius: "8px",
                            fontSize: "13px",
                            color: "#64748B",
                            cursor: "pointer"
                        }}
                    >
                        Reset ke Default
                    </button>
                </div>
            )}
        </div>
    );
}
