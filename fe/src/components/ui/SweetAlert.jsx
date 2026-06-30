import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Button from './Button.jsx';

/**
 * Reusable SweetAlert component for beautiful, modern modal alerts.
 * 
 * @param {boolean} isOpen - Controls visibility
 * @param {string} type - 'success' | 'error' | 'warning' | 'info' | 'confirm'
 * @param {string} title - The heading of the alert
 * @param {string} message - Description message
 * @param {function} onConfirm - Confirm button callback
 * @param {function} onCancel - Cancel button callback (for confirm type)
 * @param {string} confirmText - Label for confirm button
 * @param {string} cancelText - Label for cancel button
 * @param {number} autoClose - Automatically calls onConfirm after ms
 * @param {string} confirmClassName - Additional class for confirm button
 */
export default function SweetAlert({
    isOpen,
    type = 'info',
    title,
    message,
    onConfirm,
    onCancel,
    confirmText = 'OK',
    cancelText = 'Batal',
    autoClose = 0,
    confirmClassName = ''
}) {
    useEffect(() => {
        if (isOpen && autoClose > 0 && onConfirm) {
            const timer = setTimeout(() => {
                onConfirm();
            }, autoClose);
            return () => clearTimeout(timer);
        }
    }, [isOpen, autoClose, onConfirm]);

    // Define icons with animated drawing paths
    const renderIcon = () => {
        const iconContainerVariants = {
            hidden: { scale: 0, opacity: 0 },
            visible: {
                scale: 1,
                opacity: 1,
                transition: {
                    type: "spring",
                    stiffness: 260,
                    damping: 20,
                    delay: 0.1
                }
            }
        };

        const checkVariants = {
            hidden: { pathLength: 0, opacity: 0 },
            visible: {
                pathLength: 1,
                opacity: 1,
                transition: {
                    pathLength: { type: "spring", duration: 0.6, bounce: 0, delay: 0.25 },
                    opacity: { duration: 0.01, delay: 0.25 }
                }
            }
        };

        const crossVariants = {
            hidden: { pathLength: 0, opacity: 0 },
            visible: {
                pathLength: 1,
                opacity: 1,
                transition: {
                    pathLength: { type: "spring", duration: 0.4, bounce: 0, delay: 0.25 },
                    opacity: { duration: 0.01, delay: 0.25 }
                }
            }
        };

        switch (type) {
            case 'success':
                return (
                    <motion.div
                        variants={iconContainerVariants}
                        initial="hidden"
                        animate="visible"
                        style={{
                            width: "80px",
                            height: "80px",
                            border: "4px solid #A5DC86",
                            borderRadius: "50%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#A5DC86",
                            margin: "0 auto 20px"
                        }}
                    >
                        <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                            <motion.path
                                variants={checkVariants}
                                d="M5 13l4 4L19 7"
                            />
                        </svg>
                    </motion.div>
                );
            case 'error':
                return (
                    <motion.div
                        variants={iconContainerVariants}
                        initial="hidden"
                        animate="visible"
                        style={{
                            width: "80px",
                            height: "80px",
                            border: "4px solid #F27474",
                            borderRadius: "50%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#F27474",
                            margin: "0 auto 20px"
                        }}
                    >
                        <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3} strokeLinecap="round">
                            <motion.path variants={crossVariants} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </motion.div>
                );
            case 'warning':
                return (
                    <motion.div
                        variants={iconContainerVariants}
                        initial="hidden"
                        animate="visible"
                        style={{
                            width: "80px",
                            height: "80px",
                            border: "4px solid #F8BB86",
                            borderRadius: "50%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#F8BB86",
                            margin: "0 auto 20px"
                        }}
                    >
                        <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3} strokeLinecap="round">
                            <motion.path variants={crossVariants} d="M12 9v4m0 4h.01" />
                        </svg>
                    </motion.div>
                );
            case 'info':
            default:
                return (
                    <motion.div
                        variants={iconContainerVariants}
                        initial="hidden"
                        animate="visible"
                        style={{
                            width: "80px",
                            height: "80px",
                            border: "4px solid #3FC3EE",
                            borderRadius: "50%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#3FC3EE",
                            margin: "0 auto 20px"
                        }}
                    >
                        <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3} strokeLinecap="round">
                            <motion.path variants={crossVariants} d="M12 11v4m0-8h.01" />
                        </svg>
                    </motion.div>
                );
        }
    };

    const getConfirmButtonVariant = () => {
        if (type === 'error' || type === 'confirm') return 'danger';
        if (type === 'warning') return 'primary';
        return 'primary';
    };

    const defaultTitle = () => {
        switch (type) {
            case 'success': return 'Berhasil';
            case 'error': return 'Gagal';
            case 'warning': return 'Peringatan';
            case 'confirm': return 'Konfirmasi';
            case 'info':
            default: return 'Informasi';
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        style={{
                            position: "fixed",
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            backgroundColor: "rgba(15, 23, 42, 0.45)",
                            backdropFilter: "blur(4px)",
                            zIndex: 2200
                        }}
                        onClick={type === 'confirm' ? undefined : onConfirm}
                    />

                    {/* Dialog Wrapper */}
                    <div
                        style={{
                            position: "fixed",
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            zIndex: 2201,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: "16px",
                            pointerEvents: "none"
                        }}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 15 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 15 }}
                            transition={{ type: "spring", stiffness: 320, damping: 24 }}
                            className="bg-white"
                            style={{
                                pointerEvents: "auto",
                                width: "100%",
                                maxWidth: "400px",
                                borderRadius: "20px",
                                padding: "32px 24px",
                                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                textAlign: "center"
                            }}
                        >
                            {/* SVG Icon */}
                            {renderIcon()}

                            {/* Title */}
                            <h3
                                style={{
                                    margin: "0 0 10px 0",
                                    fontSize: "20px",
                                    fontWeight: 700,
                                    color: "#1E293B",
                                    lineHeight: 1.3
                                }}
                            >
                                {title || defaultTitle()}
                            </h3>

                            {/* Message */}
                            {message && (
                                <div
                                    style={{
                                        margin: "0 0 24px 0",
                                        fontSize: "14px",
                                        color: "#64748B",
                                        lineHeight: 1.5,
                                        wordBreak: "break-word"
                                    }}
                                >
                                    {message}
                                </div>
                            )}

                            {/* Action Buttons */}
                            <div style={{ display: "flex", gap: "12px", width: "100%", justifyContent: "center" }}>
                                {(type === 'confirm' || onCancel) && (
                                    <Button
                                        variant="secondary"
                                        onClick={onCancel}
                                        style={{ minWidth: "100px", padding: "8px 18px", borderRadius: "10px", fontWeight: 600 }}
                                    >
                                        {cancelText}
                                    </Button>
                                )}
                                <Button
                                    variant={getConfirmButtonVariant()}
                                    onClick={onConfirm}
                                    className={confirmClassName}
                                    style={{ minWidth: "100px", padding: "8px 18px", borderRadius: "10px", fontWeight: 600 }}
                                >
                                    {confirmText}
                                </Button>
                            </div>
                        </motion.div>
                    </div>
                </>
            )}
        </AnimatePresence>
    );
}
