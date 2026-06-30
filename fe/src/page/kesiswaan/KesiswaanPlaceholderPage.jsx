const KesiswaanPlaceholderPage = ({ title, description }) => {
    return (
        <div className="card shadow-sm border-0" style={{ borderRadius: "8px" }}>
            <div className="card-body text-start">
                <div className="d-flex align-items-center gap-3 mb-3">
                    <div className="d-flex align-items-center justify-content-center rounded bg-primary text-white" style={{ width: 42, height: 42 }}>
                        <i className="bi bi-people-fill"></i>
                    </div>
                    <div>
                        <h4 className="mb-1 fw-bold">{title}</h4>
                        <p className="mb-0 text-muted">{description}</p>
                    </div>
                </div>
                <div className="alert alert-info mb-0">
                    Kerangka halaman sudah terhubung ke route, menu, dan permission. Implementasi CRUD bisa dilanjutkan per fitur setelah API backend siap.
                </div>
            </div>
        </div>
    );
};

export default KesiswaanPlaceholderPage;
