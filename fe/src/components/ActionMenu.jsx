import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";

/**
 * ActionMenu - Three-dot kebab dropdown menu for table row actions
 *
 * Usage:
 *   <ActionMenu actions={[
 *     { label: "Edit", onClick: () => handleEdit(item), color: "var(--brand-secondary-500)" },
 *     { label: "Hapus", onClick: () => handleDelete(item.id), color: "var(--error)" },
 *   ]} />
 */
function ActionMenu({ actions = [] }) {
    const [isOpen, setIsOpen] = useState(false);
    const [rect, setRect] = useState(null);
    const menuRef = useRef(null);
    const popupRef = useRef(null);

    // Close dropdown when clicking outside or scrolling
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (
                menuRef.current && !menuRef.current.contains(e.target) &&
                popupRef.current && !popupRef.current.contains(e.target)
            ) {
                setIsOpen(false);
            }
        };

        const handleScroll = (e) => {
            if (popupRef.current && popupRef.current.contains(e.target)) return;
            setIsOpen(false);
        };

        if (isOpen) {
            if (menuRef.current) {
                setRect(menuRef.current.getBoundingClientRect());
            }
            document.addEventListener("mousedown", handleClickOutside);
            window.addEventListener("scroll", handleScroll, true); // true for capture phase to detect any scroll
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            window.removeEventListener("scroll", handleScroll, true);
        };
    }, [isOpen]);

    if (actions.length === 0) {
        return <span style={{ color: "var(--text-disabled)", fontSize: "14px" }}>-</span>;
    }

    let top = 0;
    if (rect) {
        const popupHeight = actions.length * 40 + 20;
        if (rect.bottom + popupHeight > window.innerHeight) {
            top = rect.top - popupHeight - 4; // up
        } else {
            top = rect.bottom + 4; // down
        }
    }

    return (
        <div ref={menuRef} style={{ display: "inline-block" }}>
            <button
                onClick={(e) => { e.stopPropagation(); setIsOpen(!isOpen); }}
                aria-haspopup="true"
                aria-expanded={isOpen}
                aria-label="Aksi lainnya"
                style={{
                    border: "1px solid #D0D0D0",
                    borderRadius: "var(--radius-small)",
                    width: "36px",
                    height: "36px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "20px",
                    letterSpacing: "2px",
                    color: "var(--text-low-emphasis)",
                    padding: 0,
                    transition: "all 150ms ease-in-out",
                    backgroundColor: isOpen ? "var(--background-default)" : "transparent"
                }}
                onMouseEnter={(e) => {
                    if (!isOpen) {
                        e.currentTarget.style.backgroundColor = "#F8FAFC";
                    }
                    e.currentTarget.style.borderColor = "#AFC2DB";
                    e.currentTarget.style.color = "var(--brand-primary-500)";
                }}
                onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = isOpen ? "var(--background-default)" : "transparent";
                    e.currentTarget.style.borderColor = "#D0D0D0";
                    e.currentTarget.style.color = "var(--text-low-emphasis)";
                }}
                title="Aksi lainnya"
            >
                ⋮
            </button>

            {isOpen && rect && createPortal(
                <div
                    ref={popupRef}
                    style={{
                        position: "fixed",
                        top: `${top}px`,
                        right: `${window.innerWidth - rect.right}px`,
                        backgroundColor: "#FFFFFF",
                        borderRadius: "var(--radius-medium)",
                        boxShadow: "0 4px 16px rgba(0,0,0,0.15)",
                        border: "1px solid #E0E0E0",
                        minWidth: "160px",
                        zIndex: 999999, // extremely high to guarantee overlay
                        overflow: "hidden",
                        animation: "fadeIn 0.1s ease-in-out"
                    }}
                    role="menu"
                >
                    {actions.map((action, index) => (
                        <button
                            key={index}
                            role="menuitem"
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsOpen(false);
                                action.onClick();
                            }}
                            style={{
                                display: "block",
                                width: "100%",
                                padding: "10px 16px",
                                background: "transparent",
                                border: "none",
                                borderBottom: index < actions.length - 1 ? "1px solid #F0F0F0" : "none",
                                cursor: "pointer",
                                fontSize: "14px",
                                fontFamily: "inherit",
                                textAlign: "left",
                                color: action.color || "var(--text-high-emphasis)",
                                fontWeight: 400,
                                transition: "background-color 0.15s ease",
                                borderRadius: 0
                            }}
                            onMouseEnter={e => e.currentTarget.style.backgroundColor = "var(--background-default)"}
                            onMouseLeave={e => e.currentTarget.style.backgroundColor = "transparent"}
                        >
                            {action.label}
                        </button>
                    ))}
                </div>,
                document.body
            )}
        </div>
    );
}

export default ActionMenu;
