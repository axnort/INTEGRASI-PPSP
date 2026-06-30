import Modal from "../ui/Modal.jsx";

export const formatNumber = (value) => new Intl.NumberFormat("id-ID").format(Number(value || 0));

export const formatDate = (value) => {
    if (!value) return "-";
    return new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    }).format(new Date(value));
};

export const statusBadgeClass = (status = "") => {
    const value = String(status).toUpperCase();
    if (value.includes("DITERIMA") && !value.includes("TIDAK")) return "text-bg-success";
    if (value.includes("TERVERIFIKASI") || value.includes("SELESAI") || value.includes("SUDAH")) return "text-bg-success";
    if (value.includes("DITOLAK") || value.includes("TIDAK") || value.includes("GAGAL")) return "text-bg-danger";
    if (value.includes("MENUNGGU") || value.includes("DRAFT") || value.includes("PROSES")) return "text-bg-warning";
    return "text-bg-secondary";
};

export const StatusBadge = ({ value }) => (
    <span className={`badge ${statusBadgeClass(value)}`}>
        {String(value || "-").replaceAll("_", " ")}
    </span>
);

export const DetailGrid = ({ items = [], columns = 3, templateColumns }) => (
    <div className="border rounded bg-light p-3">
        <style>{`
            .actor-detail-grid {
                display: grid;
                grid-template-columns: repeat(var(--actor-detail-columns, 3), minmax(0, 1fr));
                gap: 1rem 1.5rem;
            }

            @media (max-width: 767.98px) {
                .actor-detail-grid {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                }
            }

            @media (max-width: 575.98px) {
                .actor-detail-grid {
                    grid-template-columns: 1fr;
                }
            }
        `}</style>
        <div
            className="actor-detail-grid"
            style={{
                "--actor-detail-columns": columns,
                ...(templateColumns ? { gridTemplateColumns: templateColumns } : {}),
            }}
        >
            {items.map((item, index) => (
                <div className="min-w-0" key={`${item.label}-${index}`}>
                    <div className="small text-muted">{item.label}</div>
                    <div className="fw-semibold text-break">{item.value ?? "-"}</div>
                </div>
            ))}
        </div>
    </div>
);

export const DetailModal = ({ show, onClose, title, sections = [], footer }) => (
    <Modal
        show={show}
        onClose={onClose}
        title={title}
        size="xl"
        footer={footer || (
            <button type="button" className="btn btn-sm btn-warning text-white" onClick={onClose}>
                Tutup
            </button>
        )}
    >
        <div className="d-flex flex-column gap-3">
            {sections.map((section) => (
                <section key={section.title}>
                    <h6 className="fw-bold mb-2">{section.title}</h6>
                    <DetailGrid items={section.items} columns={section.columns} templateColumns={section.templateColumns} />
                </section>
            ))}
        </div>
    </Modal>
);

export const MetricCard = ({ label, value, helper, icon, tone = "primary" }) => {
    const colors = {
        primary: ["#265f9c", "#eef6ff"],
        success: ["#2e7d32", "#edf9f0"],
        warning: ["#d68b00", "#fff7e6"],
        danger: ["#c62828", "#fff0f0"],
        neutral: ["#334155", "#f1f5f9"],
    }[tone];
    const displayValue = typeof value === "string" ? value.replaceAll("_", " ") : value;

    return (
        <div className="card shadow-sm border-0 h-100" style={{ borderRadius: "8px" }}>
            <div className="card-body">
                <div className="d-flex justify-content-between gap-2">
                    <div className="min-w-0">
                        <div className="small text-muted fw-semibold">{label}</div>
                        <div
                            className="fw-bold mt-2 text-break"
                            style={{
                                fontSize: "clamp(18px, 1.4vw, 24px)",
                                lineHeight: 1.15,
                                color: colors[0],
                            }}
                        >
                            {displayValue}
                        </div>
                    </div>
                    <div
                        className="d-flex align-items-center justify-content-center flex-shrink-0"
                        style={{ width: 38, height: 38, borderRadius: 8, color: colors[0], background: colors[1] }}
                    >
                        <i className={`bi ${icon}`} />
                    </div>
                </div>
                <div className="small text-muted mt-2 lh-sm">{helper}</div>
            </div>
        </div>
    );
};

export const ChartCard = ({ title, subtitle, children, contentStyle }) => (
    <div className="card shadow-sm border-0 h-100" style={{ borderRadius: "8px" }}>
        <div className="card-body">
            <h5 className="fw-bold mb-1">{title}</h5>
            <p className="small text-muted mb-3">{subtitle}</p>
            <div style={{ height: 280, ...contentStyle }}>{children}</div>
        </div>
    </div>
);

export const EmptyChart = ({ loading }) => (
    <div className="h-100 d-flex align-items-center justify-content-center bg-light rounded text-muted">
        {loading ? "Memuat data..." : "Tidak ada data"}
    </div>
);

export const actorMenuNames = (user) => (
    Array.isArray(user?.menus) ? user.menus.map((menu) => menu.nama_menu) : []
);
