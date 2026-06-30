export const getStatusBadgeStyle = (status) => {
    switch (status) {
        case "Menunggu":
            return { backgroundColor: "#FFF3E0", color: "var(--brand-secondary-600)" };
        case "Sudah Divalidasi":
            return { backgroundColor: "#E3F2FD", color: "var(--brand-primary-500)" };
        case "Sudah Ditandatangani":
            return { backgroundColor: "#E8F5E9", color: "var(--success)" };
        case "Ditolak":
            return { backgroundColor: "#FFEBEE", color: "var(--error)" };
        default:
            return { backgroundColor: "#F5F5F5", color: "var(--text-secondary)" }; // default fallback
    }
};
