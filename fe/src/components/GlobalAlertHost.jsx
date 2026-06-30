import { useEffect, useRef } from "react";
import Swal from "sweetalert2";

/**
 * GlobalAlertHost - Menampilkan alert/confirm via sweetalert2 (imperatif)
 * Tidak merender DOM sendiri, semua ditangani oleh Swal.fire()
 */
export default function GlobalAlertHost({ alerts, onDismiss, confirmState, onConfirmAction }) {
  const shownAlertRef = useRef(null);
  const shownConfirmRef = useRef(null);

  // ── Toast untuk success / error / info / warning ──────────────────────────
  useEffect(() => {
    if (!alerts || alerts.length === 0) return;

    const current = alerts[0];
    if (shownAlertRef.current === current.id) return;
    shownAlertRef.current = current.id;

    const iconMap = {
      success: "success",
      error: "error",
      warning: "warning",
      info: "info",
    };

    Swal.fire({
      icon: iconMap[current.type] || "info",
      title: current.title || undefined,
      text: current.message,
      timer: current.type === "success" ? 3000 : 0,
      timerProgressBar: current.type === "success",
      showConfirmButton: current.type !== "success",
      confirmButtonText: "OK",
      confirmButtonColor: "#265F9C",
      customClass: {
        confirmButton: "btn btn-primary",
        popup: "swal2-sdm-popup",
      },
      buttonsStyling: false,
    }).then(() => {
      shownAlertRef.current = null;
      onDismiss(current.id);
    });
  }, [alerts, onDismiss]);

  // ── Dialog konfirmasi ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!confirmState) return;
    if (shownConfirmRef.current) return;
    shownConfirmRef.current = true;

    const isDanger =
      confirmState.confirmClassName?.includes("danger") ||
      confirmState.confirmClassName?.includes("red");

    Swal.fire({
      icon: "warning",
      title: confirmState.title || "Konfirmasi",
      text: confirmState.message,
      showCancelButton: true,
      confirmButtonText: confirmState.confirmText || "Ya, lanjutkan",
      cancelButtonText: confirmState.cancelText || "Batal",
      confirmButtonColor: isDanger ? "#dc3545" : "#265F9C",
      cancelButtonColor: "#6c757d",
      customClass: {
        confirmButton: `btn ${confirmState.confirmClassName || "btn-primary"}`,
        cancelButton: "btn btn-secondary",
        popup: "swal2-sdm-popup",
      },
      buttonsStyling: false,
      reverseButtons: true,
    }).then((result) => {
      shownConfirmRef.current = null;
      onConfirmAction(result.isConfirmed);
    });
  }, [confirmState, onConfirmAction]);

  return null;
}
