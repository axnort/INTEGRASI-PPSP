import { useCallback, useMemo, useRef, useState } from "react";
import GlobalAlertHost from "../components/GlobalAlertHost.jsx";
import { AlertContext } from "./alert-context.js";

const DEFAULT_DURATION = 5000;

export function AlertProvider({ children }) {
  const [alerts, setAlerts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const timeoutsRef = useRef(new Map());
  const confirmResolverRef = useRef(null);

  const dismiss = useCallback((id) => {
    const timeoutId = timeoutsRef.current.get(id);
    if (timeoutId) {
      window.clearTimeout(timeoutId);
      timeoutsRef.current.delete(id);
    }

    setAlerts((current) => current.filter((item) => item.id !== id));
  }, []);

  const show = useCallback(
    ({ type = "info", title = "", message, duration = DEFAULT_DURATION }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setAlerts((current) => [...current, { id, type, title, message }]);

      if (duration > 0) {
        const timeoutId = window.setTimeout(() => dismiss(id), duration);
        timeoutsRef.current.set(id, timeoutId);
      }

      return id;
    },
    [dismiss]
  );

  const confirm = useCallback((options = {}) => {
    const config = {
      title: options.title || "Konfirmasi",
      message: options.message || "Apakah Anda yakin ingin melanjutkan?",
      confirmText: options.confirmText || "Ya, lanjutkan",
      cancelText: options.cancelText || "Batal",
      confirmClassName: options.confirmClassName || "btn-danger",
    };

    return new Promise((resolve) => {
      confirmResolverRef.current = resolve;
      setConfirmState(config);
    });
  }, []);

  const handleConfirmAction = useCallback((result) => {
    if (confirmResolverRef.current) {
      confirmResolverRef.current(result);
      confirmResolverRef.current = null;
    }
    setConfirmState(null);
  }, []);

  const value = useMemo(
    () => ({
      show,
      dismiss,
      success: (message, options = {}) => show({ ...options, type: "success", message }),
      error: (message, options = {}) => show({ ...options, type: "error", message }),
      info: (message, options = {}) => show({ ...options, type: "info", message }),
      warning: (message, options = {}) => show({ ...options, type: "warning", message }),
      confirm,
    }),
    [confirm, show, dismiss]
  );

  return (
    <AlertContext.Provider value={value}>
      {children}
      <GlobalAlertHost
        alerts={alerts}
        onDismiss={dismiss}
        confirmState={confirmState}
        onConfirmAction={handleConfirmAction}
      />
    </AlertContext.Provider>
  );
}
