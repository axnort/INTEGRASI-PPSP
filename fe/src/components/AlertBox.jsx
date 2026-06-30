import React from "react";
import SweetAlert from "./ui/SweetAlert.jsx";

/**
 * Reusable AlertBox component acting as a bridge to SweetAlert modal.
 * 
 * @param {string} type - 'error' | 'success' | 'warning' | 'info'
 * @param {string} message - The message to display
 * @param {function} onDismiss - Callback to clear the alert
 * @param {number} autoDismiss - Optional duration in ms before auto-calling onDismiss
 */
export default function AlertBox({ 
  type = "info", 
  message, 
  onDismiss, 
  autoDismiss = 0,
  title,
  confirmText,
  cancelText
}) {
  return (
    <SweetAlert
      isOpen={!!message}
      type={type}
      title={title}
      message={message}
      onConfirm={onDismiss}
      autoClose={autoDismiss}
      confirmText={confirmText}
      cancelText={cancelText}
    />
  );
}

